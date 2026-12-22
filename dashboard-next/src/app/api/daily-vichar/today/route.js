import { NextResponse } from "next/server";
import { connectDB } from "@/lib/mongodb";
import DailyVichar from "@/models/DailyVichar";
import { generateDailyVichar } from "@/lib/dailyVicharGenerator";
import { FALLBACK_VICHARS } from "@/lib/fallbackVichars";
import {
  buildPanchangData,
  resolveTimezone,
  zonedDayRange,
} from "@/lib/panchang/panchangService";

export const dynamic = "force-dynamic";

const HARIDWAR = { cityName: "Haridwar", lat: 29.9457, lng: 78.1642 };

let indexesSynced = false;

async function ensureVicharIndexes() {
  // syncIndexes drops indexes, so never run it from a dev machine pointed at the shared database.
  if (indexesSynced || process.env.NODE_ENV !== "production") return;
  try {
    await DailyVichar.syncIndexes();
  } catch (error) {
    console.warn(
      "Daily vichar index sync failed:",
      error instanceof Error ? error.message : error
    );
  } finally {
    indexesSynced = true;
  }
}

function readPlace(req) {
  const cityName = String(req.nextUrl.searchParams.get("city") || HARIDWAR.cityName).trim() || HARIDWAR.cityName;
  const latParam = Number(req.nextUrl.searchParams.get("lat"));
  const lngParam = Number(req.nextUrl.searchParams.get("lng"));
  const timezone = resolveTimezone(cityName, req.nextUrl.searchParams.get("timezone"));
  return {
    cityName,
    lat: Number.isFinite(latParam) ? latParam : HARIDWAR.lat,
    lng: Number.isFinite(lngParam) ? lngParam : HARIDWAR.lng,
    timezone,
  };
}

function panchangFacts(place, now) {
  const panchang = buildPanchangData({
    date: now,
    lat: place.lat,
    lng: place.lng,
    cityName: place.cityName,
    timezone: place.timezone,
  });
  const suitable = Array.isArray(panchang.auspiciousActivities)
    ? panchang.auspiciousActivities
        .filter((item) => item.suitable && item.activity)
        .map((item) => item.activity)
    : [];

  return {
    cityName: place.cityName,
    dateLabel: now.toLocaleDateString("en-IN", {
      weekday: "long",
      day: "numeric",
      month: "long",
      year: "numeric",
      timeZone: place.timezone,
    }),
    weekday: panchang.dayName || "",
    tithi: panchang.tithi?.name || "",
    paksha: panchang.paksha || panchang.tithi?.paksha || "",
    nakshatra: panchang.nakshatra?.name || "",
    yoga: panchang.yoga?.name || "",
    dayQuality: panchang.dayQuality?.label || "",
    festival: panchang.festival || null,
    suitable,
  };
}

export async function GET(req) {
  try {
    await connectDB();
    await ensureVicharIndexes();

    const place = readPlace(req);
    const now = new Date();
    const { start, end } = zonedDayRange(now, place.timezone);

    let vichar = await DailyVichar.findOne({
      date: { $gte: start, $lt: end },
      cityName: place.cityName,
      isPublished: true,
      isDeleted: false,
    }).lean();

    const facts = panchangFacts(place, now);

    if (!vichar) {
      const generated = await generateDailyVichar(facts);
      if (generated) {
        try {
          const created = await DailyVichar.create({
            ...generated,
            date: start,
            cityName: place.cityName,
            isPublished: true,
            isDeleted: false,
          });
          vichar = created.toObject();
        } catch (saveError) {
          console.warn(
            "Daily vichar save failed, re-reading:",
            saveError instanceof Error ? saveError.message : saveError
          );
          vichar = await DailyVichar.findOne({
            date: { $gte: start, $lt: end },
            cityName: place.cityName,
            isPublished: true,
            isDeleted: false,
          }).lean();
        }
      }
    }

    if (!vichar) {
      const dayIndex = Math.floor(start.getTime() / 86400000);
      const chosen = FALLBACK_VICHARS[dayIndex % FALLBACK_VICHARS.length];
      try {
        const created = await DailyVichar.create({
          ...chosen,
          date: start,
          cityName: place.cityName,
          isPublished: true,
          isDeleted: false,
        });
        vichar = created.toObject();
      } catch {
        vichar =
          (await DailyVichar.findOne({
            date: { $gte: start, $lt: end },
            cityName: place.cityName,
            isPublished: true,
            isDeleted: false,
          }).lean()) || { ...chosen, date: start, cityName: place.cityName };
      }
    }

    if (!vichar) {
      return NextResponse.json(
        { success: false, message: "No vichar available" },
        { status: 404 }
      );
    }

    return NextResponse.json({ success: true, data: vichar });
  } catch (error) {
    const message = error instanceof Error ? error.message : "Internal Server Error";
    return NextResponse.json(
      { success: false, message },
      { status: 500 }
    );
  }
}
