import { NextRequest } from 'next/server';
import { connectDB } from '@/lib/mongodb';
import Chapter from '@/models/Chapter';
import ChapterMember from '@/models/ChapterMember';
import { fail, ok, readActor } from '@/lib/chapterAccess';

export async function GET(req: NextRequest) {
  if (!readActor(req)?.adminId) return fail(401, 'Admin sign-in required.');
  await connectDB();
  const chapters = await Chapter.find({ isDeleted: { $ne: true } }).sort({ createdAt: -1 }).lean();
  const counts = await ChapterMember.aggregate([
    { $match: { status: 'active' } },
    { $group: { _id: '$chapterId', count: { $sum: 1 } } },
  ]);
  const countMap = new Map(counts.map((item) => [String(item._id), item.count as number]));
  return ok(chapters.map((chapter) => ({ ...chapter, memberCount: countMap.get(String(chapter._id)) || 0 })));
}

export async function POST(req: NextRequest) {
  const actor = readActor(req);
  if (!actor?.adminId) return fail(401, 'Admin sign-in required.');
  const body = await req.json();
  const title = String(body.title || '').trim();
  if (!title) return fail(400, 'A chapter needs a title.');

  await connectDB();
  const chapter = await Chapter.create({
    title,
    description: String(body.description || '').trim(),
    coverImage: body.coverImage || undefined,
    joinMode: 'approval',
    status: 'active',
    createdBy: actor.adminId,
  });
  return ok(chapter, 'Chapter created');
}
