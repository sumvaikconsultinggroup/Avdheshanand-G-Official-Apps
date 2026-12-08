import { NextResponse } from 'next/server';
import { connectDB } from '@/lib/mongodb';
import OfflineDiksha from '@/models/OfflineDiksha';

export async function GET() {
  try {
    await connectDB();
    const records = await OfflineDiksha.find({ isDeleted: { $ne: true } })
      .sort({ createdAt: -1 })
      .lean();

    return NextResponse.json({
      success: true,
      message: 'Offline diksha records retrieved',
      data: records,
    });
  } catch {
    console.error('GET /api/offline-diksha failed');
    return NextResponse.json(
      { success: false, message: 'Unable to load offline diksha records' },
      { status: 500 }
    );
  }
}
