import mongoose from 'mongoose';
import { connectDB } from '@/lib/mongodb';
import ChapterMessage from '@/models/ChapterMessage';
import ChapterMember from '@/models/ChapterMember';

type Watcher = { close: () => Promise<void>; on: (event: string, listener: (change: unknown) => void) => void };

function asWatcher(stream: unknown): Watcher {
  return stream as Watcher;
}

function messagePayload(doc: Record<string, unknown>) {
  return {
    _id: String(doc._id),
    chapterId: String(doc.chapterId),
    senderId: doc.senderId,
    senderName: doc.senderName,
    type: doc.type,
    text: doc.text,
    mediaUrl: doc.mediaUrl,
    durationMs: doc.durationMs,
    createdAt: doc.createdAt,
  };
}

export function openChapterStream(chapterId: string, signal: AbortSignal, userId?: string) {
  const encoder = new TextEncoder();
  const chapterObjectId = new mongoose.Types.ObjectId(chapterId);
  let closed = false;

  const stream = new ReadableStream({
    async start(controller) {
      const send = (event: unknown) => {
        if (closed) return;
        controller.enqueue(encoder.encode(`data: ${JSON.stringify(event)}\n\n`));
      };
      const beat = setInterval(() => {
        if (closed) return;
        try {
          controller.enqueue(encoder.encode(`: ping\n\n`));
        } catch {
          closed = true;
        }
      }, 15000);

      let messages: Watcher | null = null;
      let members: Watcher | null = null;

      const finish = async () => {
        if (closed) return;
        closed = true;
        clearInterval(beat);
        await messages?.close().catch(() => undefined);
        await members?.close().catch(() => undefined);
        try {
          controller.close();
        } catch {
          /* already closed */
        }
      };

      signal.addEventListener('abort', () => {
        void finish();
      });

      try {
        await connectDB();
        messages = asWatcher(
          ChapterMessage.watch(
            [
              {
                $match: {
                  operationType: { $in: ['insert', 'update', 'replace'] },
                  'fullDocument.chapterId': chapterObjectId,
                },
              },
            ],
            { fullDocument: 'updateLookup' }
          )
        );
        messages.on('change', (change) => {
          const doc = (change as { fullDocument?: Record<string, unknown> }).fullDocument;
          if (!doc) return;
          if (doc.isDeleted) {
            send({ type: 'removed', id: String(doc._id) });
            return;
          }
          send({ type: 'message', message: messagePayload(doc) });
        });
        messages.on('error', () => {
          void finish();
        });

        members = asWatcher(
          ChapterMember.watch(
            [
              {
                $match: {
                  operationType: { $in: ['insert', 'update', 'replace'] },
                  'fullDocument.chapterId': chapterObjectId,
                },
              },
            ],
            { fullDocument: 'updateLookup' }
          )
        );
        members.on('change', (change) => {
          const doc = (change as { fullDocument?: { userId?: unknown; status?: string } }).fullDocument;
          if (!doc) return;
          if (userId && String(doc.userId) === userId && doc.status !== 'active') {
            send({ type: 'closed' });
            void finish();
            return;
          }
          send({ type: 'members' });
        });
        members.on('error', () => {
          void finish();
        });
        send({ type: 'ready' });
      } catch {
        send({ type: 'fallback' });
        await finish();
      }
    },
  });

  return new Response(stream, {
    headers: {
      'Content-Type': 'text/event-stream; charset=utf-8',
      'Cache-Control': 'no-cache, no-transform',
      Connection: 'keep-alive',
      'X-Accel-Buffering': 'no',
    },
  });
}
