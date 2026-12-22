import { NextRequest } from 'next/server';
import { connectDB } from '@/lib/mongodb';
import { fail, membershipOf, ok, readActor } from '@/lib/chapterAccess';

export async function POST(req: NextRequest, context: { params: Promise<{ id: string }> }) {
  const actor = readActor(req);
  if (!actor?.userId) return fail(401, 'Sign in to leave a chapter.');
  const { id } = await context.params;

  await connectDB();
  const existing = await membershipOf(id, actor.userId);
  if (!existing || existing.status !== 'active') return fail(404, 'You are not in this chapter.');
  existing.status = 'left';
  await existing.save();
  return ok(existing, 'Left chapter');
}
