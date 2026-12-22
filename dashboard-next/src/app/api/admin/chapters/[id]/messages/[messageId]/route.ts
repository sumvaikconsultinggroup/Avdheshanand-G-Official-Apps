import { NextRequest } from 'next/server';
import { connectDB } from '@/lib/mongodb';
import ChapterMessage from '@/models/ChapterMessage';
import { fail, isId, ok, readActor } from '@/lib/chapterAccess';

export async function DELETE(
  req: NextRequest,
  context: { params: Promise<{ id: string; messageId: string }> }
) {
  if (!readActor(req)?.adminId) return fail(401, 'Admin sign-in required.');
  const { id, messageId } = await context.params;
  if (!isId(id) || !isId(messageId)) return fail(400, 'Unknown message.');
  await connectDB();
  const message = await ChapterMessage.findOneAndUpdate(
    { _id: messageId, chapterId: id },
    { isDeleted: true },
    { new: true }
  );
  if (!message) return fail(404, 'Message not found.');
  return ok({ _id: message._id }, 'Message removed');
}
