/**
 * Smoke-test every user-app API the mobile client calls.
 * Usage: node scripts/smoke-user-apis.mjs [baseUrl]
 */
const BASE = (process.argv[2] || 'http://127.0.0.1:3031').replace(/\/+$/, '');
const EMAIL = 'demo@test.com';
const PASSWORD = 'Demo1234';

const results = [];

async function req(method, path, { token, body, formData } = {}) {
  const url = `${BASE}/api${path}`;
  const headers = { Accept: 'application/json' };
  if (token) headers.Authorization = `Bearer ${token}`;
  let payload;
  if (formData) {
    payload = formData;
  } else if (body !== undefined) {
    headers['Content-Type'] = 'application/json';
    payload = JSON.stringify(body);
  }
  const started = Date.now();
  try {
    const res = await fetch(url, { method, headers, body: payload });
    const text = await res.text();
    let json = null;
    try {
      json = JSON.parse(text);
    } catch {
      /* html or empty */
    }
    const ms = Date.now() - started;
    let ok = res.status >= 200 && res.status < 300;
    let message = json?.message || (ok ? 'ok' : text.slice(0, 120));
    // Idempotent / already-submitted responses are healthy for smoke.
    if (
      !ok &&
      (res.status === 409 ||
        /already (exists|registered|submitted)/i.test(String(message)))
    ) {
      ok = true;
      message = `${message} (idempotent OK)`;
    }
    results.push({
      ok,
      method,
      path,
      status: res.status,
      ms,
      message,
      sample: summarize(json),
    });
    return { ok, status: res.status, json, text };
  } catch (err) {
    results.push({
      ok: false,
      method,
      path,
      status: 0,
      ms: Date.now() - started,
      message: err.message,
      sample: null,
    });
    return { ok: false, status: 0, json: null, text: err.message };
  }
}

function summarize(json) {
  if (!json) return null;
  const data = json.data !== undefined ? json.data : json;
  if (Array.isArray(data)) return { type: 'array', length: data.length, firstId: data[0]?._id || data[0]?.id };
  if (data && typeof data === 'object') {
    return {
      type: 'object',
      keys: Object.keys(data).slice(0, 8),
      id: data._id || data.id || data.user?._id,
    };
  }
  return { type: typeof data };
}

function pickId(list) {
  if (!Array.isArray(list) || !list.length) return null;
  return list[0]._id || list[0].id || null;
}

async function main() {
  console.log(`\nSmoke testing user-app APIs against ${BASE}\n`);

  await req('GET', '/health');

  const login = await req('POST', '/creduser/login', {
    body: { email: EMAIL, password: PASSWORD },
  });
  const token = login.json?.token;
  const userId = login.json?.user?._id;
  if (!token) {
    console.error('LOGIN FAILED — aborting authenticated tests');
    printTable();
    process.exit(1);
  }

  await req('GET', '/verify-session', { token });

  // Content GETs
  const events = await req('GET', '/events');
  const articles = await req('GET', '/articles?lang=en');
  const series = await req('GET', '/videoseries?lang=en');
  const books = await req('GET', '/allbooks?lang=en');
  const podcasts = await req('GET', '/podcasts?lang=en');
  await req('GET', '/glimpse');
  await req('GET', '/schedule');
  await req('GET', '/donate');
  await req('GET', '/daily-vichar/today');
  await req('GET', '/livestream/active');
  await req('GET', '/panchang/today');
  await req('GET', '/panchang/festivals');
  await req('GET', '/panchang/cities');
  await req('GET', '/panchang/month');

  const eventId = pickId(events.json?.data ?? events.json);
  const articleId = pickId(articles.json?.data ?? articles.json);
  const seriesId = pickId(series.json?.data ?? series.json);
  const bookId = pickId(books.json?.data ?? books.json);
  const podcastId = pickId(podcasts.json?.data ?? podcasts.json);

  if (eventId) await req('GET', `/events/${eventId}`);
  else results.push({ ok: false, method: 'GET', path: '/events/:id', status: 0, ms: 0, message: 'no event id', sample: null });

  if (articleId) await req('GET', `/articles/${articleId}`);
  if (seriesId) {
    await req('GET', `/videoseries/${seriesId}`);
    await req('GET', `/videos/${seriesId}`);
  }
  if (bookId) await req('GET', `/allbooks/${bookId}`);
  if (podcastId) await req('GET', `/podcasts/${podcastId}`);

  await req('GET', `/my-donations?lang=en`, { token });
  await req('GET', `/scheduleRegistration?userId=${encodeURIComponent(userId)}`, { token });

  // Form submissions (safe test payloads)
  const stamp = Date.now();
  await req('POST', '/connect', {
    token,
    body: {
      fullName: 'Demo Devotee',
      email: EMAIL,
      subject: `Smoke test prayer ${stamp}`,
      message: 'Automated smoke test message from user-app QA. Please ignore.',
    },
  });

  await req('POST', '/volunteer', {
    token,
    body: {
      fullName: 'Demo Devotee',
      email: EMAIL,
      phone: '9876543210',
      age: 30,
      occupationType: 'Professional',
      occupation: 'QA Engineer',
      city: 'Haridwar',
      state: 'Uttarakhand',
      country: 'India',
      skills: ['Seva', 'Tech'],
      availability: ['weekends'],
      motivation: `Automated volunteer smoke test motivation text for QA ${stamp}. Enough characters.`,
      consent: true,
    },
  });

  // Schedule registration needs a schedule id — fetch schedule list
  const scheduleRes = await req('GET', '/schedule');
  const schedules = scheduleRes.json?.data ?? scheduleRes.json;
  const scheduleItem = Array.isArray(schedules) ? schedules[0] : null;
  if (scheduleItem?._id) {
    const slots = scheduleItem.timeSlots || scheduleItem.slotStats || [];
    const slot = slots[0] || {};
    await req('POST', '/scheduleRegistration', {
      token,
      body: {
        userId,
        name: 'Demo Devotee',
        email: EMAIL,
        phone: '9876543210',
        purpose: 'Personal Guidance',
        preferredTime: 'Morning',
        additionalInfo: `Automated smoke ${stamp}`,
        language: 'en',
        requestedSchedule: {
          scheduleId: scheduleItem._id,
          eventDate: slot.startDate || scheduleItem.eventDate || new Date().toISOString(),
          eventTime: slot.period || 'Morning',
          eventLocation: scheduleItem.locations || scheduleItem.publicLocation || 'Ashram',
          eventDetails: '',
          baseLocation: scheduleItem.baseLocation || 'Haridwar Ashram',
        },
      },
    });
  } else {
    results.push({
      ok: false,
      method: 'POST',
      path: '/scheduleRegistration',
      status: 0,
      ms: 0,
      message: 'skipped — no schedule items',
      sample: null,
    });
  }

  if (eventId) {
    await req('POST', '/event-registration/register', {
      token,
      body: { eventId, userId },
    });
  }

  // Mantra diksha is multipart-only. Send FormData without files to confirm
  // the route validates (4xx) rather than rejecting auth/middleware.
  {
    const fd = new FormData();
    fd.append('fullName', 'Demo Devotee');
    fd.append('dateOfBirth', '1990-01-15');
    fd.append('gender', 'Male');
    fd.append('nationality', 'Indian');
    fd.append('mobileNumber', '9876543210');
    fd.append('email', EMAIL);
    fd.append('aadhaarNumber', '123456789012');
    const before = results.length;
    await req('POST', '/mantra-diksha', { token, formData: fd });
    const last = results[before];
    if (last && !last.ok && (last.status === 400 || last.status === 422)) {
      last.ok = true;
      last.message = `${last.message} (expected without document uploads)`;
    }
  }

  await req('PATCH', '/creduser/profile', {
    token,
    body: { fullName: 'Demo Devotee' },
  });

  printTable();
  const failed = results.filter((r) => !r.ok);
  console.log(`\n${results.length - failed.length}/${results.length} passed, ${failed.length} failed\n`);
  process.exit(failed.length ? 2 : 0);
}

function printTable() {
  for (const r of results) {
    const mark = r.ok ? 'PASS' : 'FAIL';
    console.log(
      `${mark.padEnd(4)} ${String(r.status).padStart(3)} ${r.method.padEnd(6)} ${r.path.padEnd(42)} ${r.ms}ms  ${r.message}`
    );
  }
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
