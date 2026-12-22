import { NextRequest } from 'next/server';
import { connectDB } from '@/lib/mongodb';
import ChapterMessage from '@/models/ChapterMessage';
import {
  MAX_VOICE_MS,
  fail,
  membershipOf,
  ok,
  readActor,
  requireActiveChapter,
  senderName,
  uploadChapterFile,
} from '@/lib/chapterAccess';

export async function GET(req: NextRequest, context: { params: Promise<{ id: string }> }) {
  const actor = readActor(req);
  if (!actor?.userId) return fail(401, 'Sign in to read this chapter.');
  const { id } = await context.params;

  await connectDB();
  const chapter = await requireActiveChapter(id);
  if (!chapter) return fail(404, 'This chapter is not open.');
  const member = await membershipOf(id, actor.userId);
  if (member?.status !== 'active') return fail(403, 'Join this chapter to read it.');

  const before = req.nextUrl.searchParams.get('before');
  const query: Record<string, unknown> = { chapterId: id, isDeleted: { $ne: true } };
  if (before) {
    const cursor = new Date(before);
    if (!Number.isNaN(cursor.getTime())) query.createdAt = { $lt: cursor };
  }
  const messages = await ChapterMessage.find(query).sort({ createdAt: -1 }).limit(40).lean();
  return ok(messages.reverse());
}

export async function POST(req: NextRequest, context: { params: Promise<{ id: string }> }) {
  const actor = readActor(req);
  if (!actor?.userId) return fail(401, 'Sign in to speak in this chapter.');
  const { id } = await context.params;

  await connectDB();
  const chapter = await requireActiveChapter(id);
  if (!chapter) return fail(404, 'This chapter is not open.');
  const member = await membershipOf(id, actor.userId);
  if (member?.status !== 'active') return fail(403, 'Join this chapter before sending.');

  const form = await req.formData();
  const type = String(form.get('type') || 'text');
  const text = String(form.get('text') || '').trim();
  const file = form.get('file');
  const durationMs = Number(form.get('durationMs') || 0);
  const name = await senderName(actor.userId);

  if (type === 'text') {
    if (!text) return fail(400, 'Write a message first.');
    const message = await ChapterMessage.create({
      chapterId: chapter._id,
      senderId: actor.userId,
      senderName: name,
      type: 'text',
      text,
    });
    return ok(message, 'Sent');
  }

  if (!(file instanceof File) || file.size === 0) return fail(400, 'Attach a file.');

  if (type === 'voice' && durationMs > MAX_VOICE_MS) {
    return fail(400, 'Voice notes can be up to 60 seconds.');
  }
  if (type !== 'image' && type !== 'voice') return fail(400, 'Unsupported message.');

  try {
    const mediaUrl = await uploadChapterFile(file, type);
    const message = await ChapterMessage.create({
      chapterId: chapter._id,
      senderId: actor.userId,
      senderName: name,
      type,
      text: text || undefined,
      mediaUrl,
      durationMs: type === 'voice' ? durationMs : undefined,
    });
    return ok(message, 'Sent');
  } catch (error) {
    const message = error instanceof Error ? error.message : 'Upload failed';
    return fail(400, message);
  }
}
