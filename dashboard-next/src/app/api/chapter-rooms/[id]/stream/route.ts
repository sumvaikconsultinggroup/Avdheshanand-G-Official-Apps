import { NextRequest } from 'next/server';
import { connectDB } from '@/lib/mongodb';
import { fail, membershipOf, readActor, requireActiveChapter } from '@/lib/chapterAccess';
import { openChapterStream } from '@/lib/chapterStream';

export const dynamic = 'force-dynamic';
export const maxDuration = 60;

export async function GET(req: NextRequest, context: { params: Promise<{ id: string }> }) {
  const actor = readActor(req);
  if (!actor?.userId) return fail(401, 'Sign in to follow this chapter.');
  const { id } = await context.params;

  await connectDB();
  const chapter = await requireActiveChapter(id);
  if (!chapter) return fail(404, 'This chapter is not open.');
  const member = await membershipOf(id, actor.userId);
  if (member?.status !== 'active') return fail(403, 'Join this chapter to follow it.');

  return openChapterStream(id, req.signal, actor.userId);
}
