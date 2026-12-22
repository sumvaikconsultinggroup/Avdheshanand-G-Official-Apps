// dashboard-next/src/app/api/panchang/festivals/route.ts
import { NextRequest, NextResponse } from 'next/server';
import { getUpcomingFestivals, resolveTimezone } from '@/lib/panchang/panchangService';

export async function GET(req: NextRequest) {
  try {
    const { searchParams } = new URL(req.url);
    const requested = parseInt(searchParams.get('count') || searchParams.get('limit') || '20');
    const count = Math.min(Math.max(requested || 20, 1), 100);
    const lat = parseFloat(searchParams.get('lat') || '29.9457'); // Default: Haridwar
    const lng = parseFloat(searchParams.get('lng') || '78.1642');
    const timezone = resolveTimezone(
      searchParams.get('city') || 'Haridwar',
      searchParams.get('timezone') || searchParams.get('tz')
    );

    if (!Number.isFinite(lat) || !Number.isFinite(lng) || lat < -90 || lat > 90 || lng < -180 || lng > 180) {
      return NextResponse.json(
        { success: false, message: 'Invalid coordinates. Latitude must be -90..90 and longitude -180..180.' },
        { status: 400 }
      );
    }

    return NextResponse.json({
      success: true,
      data: getUpcomingFestivals(new Date(), { lat, lng, timezone }, count),
    });
  } catch (error) {
    console.error('Festivals API Error:', error);
    return NextResponse.json(
      { success: false, message: 'Failed to fetch festivals' },
      { status: 500 }
    );
  }
}
