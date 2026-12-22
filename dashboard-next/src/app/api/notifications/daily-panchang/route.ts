/**
 * Daily Panchang Push Notification Cron Endpoint
 * 
 * Called daily at Brahma Muhurta time (~4:30 AM IST) via external cron service
 * or internal scheduler. Sends daily Panchang summary + festival alerts to
 * all subscribed devotees in their chosen language.
 * 
 * Endpoint: POST /api/notifications/daily-panchang
 * Auth: Authorization Bearer CRON_SECRET (Vercel cron) or X-Cron-Secret
 */

import { NextRequest, NextResponse } from 'next/server';
import { connectDB } from '@/lib/mongodb';
import NotificationPreference from '@/models/NotificationPreference';
import { buildObservationDate, buildPanchangData, formatDateKey, resolveTimezone } from '@/lib/panchang/panchangService';
import { namedFestivals } from '@/lib/panchang/festivals';
import { sendToDeviceTokens } from '@/lib/pushDelivery';

const NotificationPreferenceModel = NotificationPreference as any;

function isCronAuthorized(req: NextRequest) {
  const expectedSecret = process.env.CRON_SECRET;
  if (!expectedSecret) return true;
  const bearer = req.headers.get('authorization');
  if (bearer === `Bearer ${expectedSecret}`) return true;
  return req.headers.get('x-cron-secret') === expectedSecret;
}

// Languages written in Devanagari get the festival's Hindi name.
const HINDI_NAME_LANGUAGES = ['hi', 'mr', 'sa'];

// i18n notification templates
const NOTIFICATION_TEMPLATES: Record<string, { title: string; bodyTemplate: string; festivalPrefix: string }> = {
  hi: {
    title: 'आज का पंचांग',
    bodyTemplate: 'तिथि: {tithi} ({paksha})\nनक्षत्र: {nakshatra}\nसूर्योदय: {sunrise}\nराहुकाल: {rahuKaal}',
    festivalPrefix: 'आज का त्योहार',
  },
  en: {
    title: "Today's Panchang",
    bodyTemplate: 'Tithi: {tithi} ({paksha})\nNakshatra: {nakshatra}\nSunrise: {sunrise}\nRahu Kaal: {rahuKaal}',
    festivalPrefix: "Today's Festival",
  },
  sa: {
    title: 'अद्य पञ्चाङ्गम्',
    bodyTemplate: 'तिथिः: {tithi} ({paksha})\nनक्षत्रम्: {nakshatra}\nसूर्योदयः: {sunrise}',
    festivalPrefix: 'अद्य उत्सवः',
  },
  gu: {
    title: 'આજનું પંચાંગ',
    bodyTemplate: 'તિથિ: {tithi} ({paksha})\nનક્ષત્ર: {nakshatra}\nસૂર્યોદય: {sunrise}\nરાહુ કાળ: {rahuKaal}',
    festivalPrefix: 'આજનો તહેવાર',
  },
  mr: {
    title: 'आजचे पंचांग',
    bodyTemplate: 'तिथी: {tithi} ({paksha})\nनक्षत्र: {nakshatra}\nसूर्योदय: {sunrise}\nराहुकाळ: {rahuKaal}',
    festivalPrefix: 'आजचा सण',
  },
  bn: {
    title: 'আজকের পঞ্চাঙ্গ',
    bodyTemplate: 'তিথি: {tithi} ({paksha})\nনক্ষত্র: {nakshatra}\nসূর্যোদয়: {sunrise}\nরাহুকাল: {rahuKaal}',
    festivalPrefix: 'আজকের উৎসব',
  },
  ta: {
    title: 'இன்றைய பஞ்சாங்கம்',
    bodyTemplate: 'திதி: {tithi} ({paksha})\nநட்சத்திரம்: {nakshatra}\nசூரிய உதயம்: {sunrise}\nராகு காலம்: {rahuKaal}',
    festivalPrefix: 'இன்றைய திருவிழா',
  },
  te: {
    title: 'నేటి పంచాంగం',
    bodyTemplate: 'తిథి: {tithi} ({paksha})\nనక్షత్రం: {nakshatra}\nసూర్యోదయం: {sunrise}\nరాహు కాలం: {rahuKaal}',
    festivalPrefix: 'నేటి పండుగ',
  },
  kn: {
    title: 'ಇಂದಿನ ಪಂಚಾಂಗ',
    bodyTemplate: 'ತಿಥಿ: {tithi} ({paksha})\nನಕ್ಷತ್ರ: {nakshatra}\nಸೂರ್ಯೋದಯ: {sunrise}\nರಾಹು ಕಾಲ: {rahuKaal}',
    festivalPrefix: 'ಇಂದಿನ ಹಬ್ಬ',
  },
  ml: {
    title: 'ഇന്നത്തെ പഞ്ചാംഗം',
    bodyTemplate: 'തിഥി: {tithi} ({paksha})\nനക്ഷത്രം: {nakshatra}\nസൂര്യോദയം: {sunrise}\nരാഹുകാലം: {rahuKaal}',
    festivalPrefix: 'ഇന്നത്തെ ഉത്സവം',
  },
  pa: {
    title: 'ਅੱਜ ਦਾ ਪੰਚਾਂਗ',
    bodyTemplate: 'ਤਿਥੀ: {tithi} ({paksha})\nਨਕਸ਼ਤਰ: {nakshatra}\nਸੂਰਜ ਚੜ੍ਹਨਾ: {sunrise}\nਰਾਹੁ ਕਾਲ: {rahuKaal}',
    festivalPrefix: 'ਅੱਜ ਦਾ ਤਿਉਹਾਰ',
  },
  or: {
    title: 'ଆଜିର ପଞ୍ଚାଙ୍ଗ',
    bodyTemplate: 'ତିଥି: {tithi} ({paksha})\nନକ୍ଷତ୍ର: {nakshatra}\nସୂର୍ଯ୍ୟୋଦୟ: {sunrise}\nରାହୁ କାଳ: {rahuKaal}',
    festivalPrefix: 'ଆଜିର ପର୍ବ',
  },
};

function buildNotificationBody(template: string, data: Record<string, string>): string {
  let body = template;
  for (const [key, value] of Object.entries(data)) {
    body = body.replace(`{${key}}`, value || '--');
  }
  return body;
}

export async function POST(req: NextRequest) {
  try {
    // Security: verify cron secret
    if (!isCronAuthorized(req)) {
      return NextResponse.json({ success: false, message: 'Unauthorized' }, { status: 401 });
    }

    await connectDB();

    // The job runs at 4:30 AM in India, when the UTC date is still the day before.
    const today = formatDateKey(new Date(), 'Asia/Kolkata');

    // Get all active subscribers who haven't been notified today
    const subscribers = await NotificationPreferenceModel.find({
      isActive: true,
      dailyPanchang: true,
      $or: [
        { lastNotifiedDate: { $ne: today } },
        { lastNotifiedDate: { $exists: false } },
      ],
    }).lean();

    if (subscribers.length === 0) {
      return NextResponse.json({ success: true, message: 'No subscribers to notify', count: 0 });
    }

    let totalSent = 0;
    let totalFailed = 0;
    const errors: string[] = [];
    const announced = new Set<string>();

    // Group subscribers by location for efficient Panchang calculation
    const locationGroups = new Map<string, { lat: number; lng: number; cityName: string; timezone: string; subscribers: typeof subscribers }>();
    
    for (const sub of subscribers) {
      if (typeof sub.lat !== 'number' || typeof sub.lng !== 'number') {
        errors.push('subscriber missing location');
        continue;
      }
      const key = `${sub.lat.toFixed(2)}_${sub.lng.toFixed(2)}`;
      if (!locationGroups.has(key)) {
        locationGroups.set(key, { lat: sub.lat, lng: sub.lng, cityName: sub.cityName, timezone: sub.timezone, subscribers: [] });
      }
      locationGroups.get(key)!.subscribers.push(sub);
    }

    for (const [, group] of locationGroups) {
      // Calculate Panchang for this location
      const timezone = resolveTimezone(group.cityName, group.timezone);
      const date = buildObservationDate(null, timezone);
      
      let panchangData;
      try {
        panchangData = buildPanchangData({ date, lat: group.lat, lng: group.lng, cityName: group.cityName, timezone });
      } catch (e) {
        errors.push(`Panchang calc failed for ${group.cityName}: ${e instanceof Error ? e.message : 'Unknown'}`);
        continue;
      }

      // The place's own day, which can differ from India's.
      const localFestival = namedFestivals(panchangData.festivals)[0];

      for (const sub of group.subscribers) {
        const lang = sub.language || 'hi';
        const template = NOTIFICATION_TEMPLATES[lang] || NOTIFICATION_TEMPLATES['hi'];

        const notifBody = buildNotificationBody(template.bodyTemplate, {
          tithi: panchangData.tithi?.name || '--',
          paksha: panchangData.tithi?.paksha || '--',
          nakshatra: panchangData.nakshatra?.name || '--',
          sunrise: panchangData.sunrise || '--',
          rahuKaal: panchangData.rahuKaal ? `${panchangData.rahuKaal.start} - ${panchangData.rahuKaal.end}` : '--',
        });

        let title = template.title;
        const festival = sub.festivalAlerts === false ? null : localFestival;
        if (festival) {
          announced.add(festival.name);
          title = `${template.festivalPrefix}: ${HINDI_NAME_LANGUAGES.includes(lang) ? festival.nameHindi : festival.name}`;
        }

        const delivery = await sendToDeviceTokens([sub.pushToken], {
          title,
          body: notifBody,
          channelId: 'panchang_daily',
          data: {
            type: 'daily_panchang',
            date: panchangData.date,
            tithi: panchangData.tithi?.name || '',
            nakshatra: panchangData.nakshatra?.name || '',
            hasFestival: festival ? 'true' : 'false',
            festivalName: festival?.name || '',
          },
        });
        if (delivery.sent > 0) {
          totalSent += delivery.sent;
          await NotificationPreferenceModel.updateOne(
            { pushToken: sub.pushToken },
            { $set: { lastNotifiedDate: today } },
          );
        } else {
          totalFailed += 1;
          errors.push(...delivery.errors);
        }
        if (delivery.invalidTokens.length) {
          await NotificationPreferenceModel.updateOne(
            { pushToken: sub.pushToken },
            { $set: { isActive: false } },
          );
        }
      }
    }

    return NextResponse.json({
      success: true,
      data: {
        date: today,
        totalSubscribers: subscribers.length,
        locationGroups: locationGroups.size,
        sent: totalSent,
        failed: totalFailed,
        hasFestival: announced.size > 0,
        festivalName: [...announced].join(', ') || null,
        errors: errors.length > 0 ? errors.slice(0, 8) : undefined,
      },
    });
  } catch (error) {
    console.error('Daily Panchang notification error:', error);
    return NextResponse.json(
      { success: false, message: error instanceof Error ? error.message : 'Internal error' },
      { status: 500 }
    );
  }
}
