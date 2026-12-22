import { NextRequest } from 'next/server';
import { connectDB } from '@/lib/mongodb';
import ChapterMember from '@/models/ChapterMember';
import { fail, isId, ok, readActor } from '@/lib/chapterAccess';

export async function PUT(
  req: NextRequest,
  context: { params: Promise<{ id: string; userId: string }> }
) {
  const actor = readActor(req);
  if (!actor?.adminId) return fail(401, 'Admin sign-in required.');
  const { id, userId } = await context.params;
  if (!isId(id) || !isId(userId)) return fail(400, 'Unknown member.');
  const body = await req.json();
  const status = body.status === 'active' ? 'active' : body.status === 'kicked' ? 'kicked' : '';
  if (!status) return fail(400, 'Choose kick or restore.');

  await connectDB();
  const member = await ChapterMember.findOneAndUpdate(
    { chapterId: id, userId },
    status === 'kicked'
      ? { status: 'kicked', kickedBy: actor.adminId, kickedAt: new Date() }
      : { status: 'active', joinedAt: new Date(), kickedBy: null, kickedAt: null },
    { new: true }
  );
  if (!member) return fail(404, 'Member not found.');
  return ok(member, status === 'kicked' ? 'Removed from chapter' : 'Restored');
}
