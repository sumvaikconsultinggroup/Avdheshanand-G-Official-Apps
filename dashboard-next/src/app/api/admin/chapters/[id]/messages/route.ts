import { NextRequest } from 'next/server';
import { connectDB } from '@/lib/mongodb';
import ChapterMessage from '@/models/ChapterMessage';
import {
  MAX_VOICE_MS,
  fail,
  isId,
  ok,
  readActor,
  requireActiveChapter,
  uploadChapterFile,
} from '@/lib/chapterAccess';

export async function GET(req: NextRequest, context: { params: Promise<{ id: string }> }) {
  if (!readActor(req)?.adminId) return fail(401, 'Admin sign-in required.');
  const { id } = await context.params;
  if (!isId(id)) return fail(400, 'Unknown chapter.');
  const before = req.nextUrl.searchParams.get('before');
  const query: Record<string, unknown> = { chapterId: id, isDeleted: { $ne: true } };
  if (before) {
    const cursor = new Date(before);
    if (!Number.isNaN(cursor.getTime())) query.createdAt = { $lt: cursor };
  }
  await connectDB();
  const messages = await ChapterMessage.find(query).sort({ createdAt: -1 }).limit(40).lean();
  return ok(messages.reverse());
}

export async function POST(req: NextRequest, context: { params: Promise<{ id: string }> }) {
  const actor = readActor(req);
  if (!actor?.adminId) return fail(401, 'Admin sign-in required.');
  const { id } = await context.params;
  if (!isId(id)) return fail(400, 'Unknown chapter.');

  await connectDB();
  const chapter = await requireActiveChapter(id);
  if (!chapter) return fail(404, 'This chapter is not open.');

  const form = await req.formData();
  const type = String(form.get('type') || 'text');
  const text = String(form.get('text') || '').trim();
  const file = form.get('file');
  const durationMs = Number(form.get('durationMs') || 0);

  if (type === 'text') {
    if (!text) return fail(400, 'Write a message first.');
    const message = await ChapterMessage.create({
      chapterId: chapter._id,
      senderId: actor.adminId,
      senderName: 'Ashram',
      type: 'text',
      text,
    });
    return ok(message, 'Sent');
  }

  if (!(file instanceof File) || file.size === 0) return fail(400, 'Attach a file.');
  if (type === 'voice' && durationMs > MAX_VOICE_MS) return fail(400, 'Voice notes can be up to 60 seconds.');
  if (type !== 'image' && type !== 'voice') return fail(400, 'Unsupported message.');

  try {
    const mediaUrl = await uploadChapterFile(file, type);
    const message = await ChapterMessage.create({
      chapterId: chapter._id,
      senderId: actor.adminId,
      senderName: 'Ashram',
      type,
      text: text || undefined,
      mediaUrl,
      durationMs: type === 'voice' ? durationMs : undefined,
    });
    return ok(message, 'Sent');
  } catch (error) {
    return fail(400, error instanceof Error ? error.message : 'Upload failed');
  }
}
