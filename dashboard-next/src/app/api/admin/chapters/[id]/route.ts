import { NextRequest } from 'next/server';
import { connectDB } from '@/lib/mongodb';
import Chapter from '@/models/Chapter';
import { fail, isId, ok, readActor } from '@/lib/chapterAccess';

export async function PUT(req: NextRequest, context: { params: Promise<{ id: string }> }) {
  if (!readActor(req)?.adminId) return fail(401, 'Admin sign-in required.');
  const { id } = await context.params;
  if (!isId(id)) return fail(400, 'Unknown chapter.');
  const body = await req.json();

  await connectDB();
  const chapter = await Chapter.findOneAndUpdate(
    { _id: id, isDeleted: { $ne: true } },
    {
      ...(body.title ? { title: String(body.title).trim() } : {}),
      ...(body.description !== undefined ? { description: String(body.description).trim() } : {}),
      ...(body.joinMode === 'open' || body.joinMode === 'approval' ? { joinMode: body.joinMode } : {}),
      ...(body.status === 'active' || body.status === 'archived' ? { status: body.status } : {}),
    },
    { new: true }
  );
  if (!chapter) return fail(404, 'Chapter not found.');
  return ok(chapter, 'Chapter updated');
}

export async function DELETE(req: NextRequest, context: { params: Promise<{ id: string }> }) {
  if (!readActor(req)?.adminId) return fail(401, 'Admin sign-in required.');
  const { id } = await context.params;
  if (!isId(id)) return fail(400, 'Unknown chapter.');
  await connectDB();
  const chapter = await Chapter.findOneAndUpdate(
    { _id: id, isDeleted: { $ne: true } },
    { status: 'archived', isDeleted: true },
    { new: true }
  );
  if (!chapter) return fail(404, 'Chapter not found.');
  return ok(chapter, 'Chapter archived');
}
