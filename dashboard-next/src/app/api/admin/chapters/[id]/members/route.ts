import { NextRequest } from 'next/server';
import { connectDB } from '@/lib/mongodb';
import ChapterMember from '@/models/ChapterMember';
import User from '@/models/User';
import { fail, isId, ok, readActor } from '@/lib/chapterAccess';

export async function GET(req: NextRequest, context: { params: Promise<{ id: string }> }) {
  if (!readActor(req)?.adminId) return fail(401, 'Admin sign-in required.');
  const { id } = await context.params;
  if (!isId(id)) return fail(400, 'Unknown chapter.');

  await connectDB();
  const members = await ChapterMember.find({ chapterId: id }).sort({ updatedAt: -1 }).lean();
  const users = await User.find({ _id: { $in: members.map((item) => item.userId) } })
    .select('username name email profile.fullName')
    .lean();
  const names = new Map(
    users.map((user) => {
      const record = user as { _id: unknown; username?: string; name?: string; email?: string; profile?: { fullName?: string } };
      return [String(record._id), record.profile?.fullName || record.name || record.username || record.email || 'Devotee'];
    })
  );
  return ok(members.map((member) => ({ ...member, name: names.get(String(member.userId)) || 'Devotee' })));
}
