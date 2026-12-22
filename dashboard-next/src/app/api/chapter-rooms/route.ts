import { NextRequest } from 'next/server';
import { connectDB } from '@/lib/mongodb';
import Chapter from '@/models/Chapter';
import ChapterMember from '@/models/ChapterMember';
import { fail, ok, readActor } from '@/lib/chapterAccess';

export async function GET(req: NextRequest) {
  const actor = readActor(req);
  if (!actor?.userId) return fail(401, 'Sign in to see chapters.');

  await connectDB();
  const chapters = await Chapter.find({ isDeleted: { $ne: true }, status: 'active' })
    .sort({ createdAt: -1 })
    .lean();
  const memberships = await ChapterMember.find({ userId: actor.userId }).lean();
  const byChapter = new Map(memberships.map((item) => [String(item.chapterId), item.status]));

  return ok(
    chapters.map((chapter) => ({
      ...chapter,
      membership: byChapter.get(String(chapter._id)) || 'none',
    }))
  );
}
