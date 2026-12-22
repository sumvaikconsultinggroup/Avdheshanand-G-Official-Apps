import { NextRequest } from 'next/server';
import { connectDB } from '@/lib/mongodb';
import ChapterMember from '@/models/ChapterMember';
import { fail, membershipOf, ok, readActor, requireActiveChapter } from '@/lib/chapterAccess';

export async function POST(req: NextRequest, context: { params: Promise<{ id: string }> }) {
  const actor = readActor(req);
  if (!actor?.userId) return fail(401, 'Sign in to join a chapter.');
  const { id } = await context.params;

  await connectDB();
  const chapter = await requireActiveChapter(id);
  if (!chapter) return fail(404, 'This chapter is not open.');

  const existing = await membershipOf(id, actor.userId);
  if (existing?.status === 'kicked') {
    return fail(403, 'You cannot rejoin this chapter until a sevak restores you.');
  }
  if (existing?.status === 'active') return ok(existing, 'Already joined');
  if (existing?.status === 'pending') return ok(existing, 'Waiting for approval');

  const member = existing
    ? await ChapterMember.findByIdAndUpdate(
        existing._id,
        { status: 'pending', kickedAt: null, kickedBy: null },
        { new: true }
      )
    : await ChapterMember.create({
        chapterId: chapter._id,
        userId: actor.userId,
        status: 'pending',
      });

  return ok(member, 'Request sent');
}
