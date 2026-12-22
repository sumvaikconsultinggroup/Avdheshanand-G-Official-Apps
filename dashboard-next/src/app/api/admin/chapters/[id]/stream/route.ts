import { NextRequest } from 'next/server';
import { fail, isId, readActor } from '@/lib/chapterAccess';
import { openChapterStream } from '@/lib/chapterStream';

export const dynamic = 'force-dynamic';
export const maxDuration = 60;

export async function GET(req: NextRequest, context: { params: Promise<{ id: string }> }) {
  if (!readActor(req)?.adminId) return fail(401, 'Admin sign-in required.');
  const { id } = await context.params;
  if (!isId(id)) return fail(400, 'Unknown chapter.');
  return openChapterStream(id, req.signal);
}
