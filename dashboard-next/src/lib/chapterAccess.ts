import jwt from 'jsonwebtoken';
import { NextRequest, NextResponse } from 'next/server';
import mongoose from 'mongoose';
import getCloudinary from '@/utils/cloudinary';
import User from '@/models/User';
import Chapter from '@/models/Chapter';
import ChapterMember from '@/models/ChapterMember';

export const MAX_IMAGE_BYTES = 5 * 1024 * 1024;
export const MAX_VOICE_BYTES = 8 * 1024 * 1024;
export const MAX_VOICE_MS = 60_000;

export type Actor = { userId?: string; adminId?: string };

export function readActor(req: NextRequest): Actor | null {
  const header = req.headers.get('authorization');
  const token = header?.startsWith('Bearer ') ? header.slice(7).trim() : undefined;
  if (!token) return null;
  try {
    const payload = jwt.verify(token, process.env.JWT_SECRET as string) as {
      userId?: unknown;
      adminId?: unknown;
    };
    const userId = payload.userId != null ? String(payload.userId) : undefined;
    const adminId = payload.adminId != null ? String(payload.adminId) : undefined;
    if (!userId && !adminId) return null;
    return { userId, adminId };
  } catch {
    return null;
  }
}

export function fail(status: number, message: string) {
  return NextResponse.json({ success: false, message }, { status });
}

export function ok(data: unknown, message = 'OK') {
  return NextResponse.json({ success: true, message, data });
}

export function isId(value: string) {
  return mongoose.isValidObjectId(value);
}

export async function senderName(userId: string) {
  const user = await User.findById(userId).select('username name email profile.fullName').lean();
  const record = user as { username?: string; name?: string; email?: string; profile?: { fullName?: string } } | null;
  return record?.profile?.fullName || record?.name || record?.username || record?.email || 'Devotee';
}

export async function requireActiveChapter(chapterId: string) {
  if (!isId(chapterId)) return null;
  return Chapter.findOne({ _id: chapterId, isDeleted: { $ne: true }, status: 'active' });
}

export async function membershipOf(chapterId: string, userId: string) {
  return ChapterMember.findOne({ chapterId, userId });
}

export async function uploadChapterFile(file: File, kind: 'image' | 'voice') {
  const limit = kind === 'image' ? MAX_IMAGE_BYTES : MAX_VOICE_BYTES;
  if (file.size > limit) {
    throw new Error(kind === 'image' ? 'Image must be 5 MB or smaller.' : 'Voice note is too large.');
  }
  const buffer = Buffer.from(await file.arrayBuffer());
  const cloudinary = getCloudinary();
  const uploaded = await new Promise<{ secure_url?: string }>((resolve, reject) => {
    const stream = cloudinary.uploader.upload_stream(
      { resource_type: 'auto', folder: `chapters/${kind}` },
      (error, result) => {
        if (error || !result) reject(error || new Error('Upload failed'));
        else resolve(result);
      }
    );
    stream.end(buffer);
  });
  if (!uploaded.secure_url) throw new Error('Upload failed');
  return uploaded.secure_url;
}
