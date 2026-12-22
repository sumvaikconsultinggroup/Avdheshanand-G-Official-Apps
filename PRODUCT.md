# Product

<!-- impeccable:product-schema 1 -->

> Facts marked *(assumed)* were inferred from the repository and the website design guide after the interview round went unanswered (Dec 2026). Confirm or correct them before they harden into decisions.

## Platform

android

The devotee app (`mobile/user-app`) is Expo / React Native with one shared visual language. Android is the primary target *(assumed: most devotees use Android phones)*; the same build ships to iPhone and still owes iOS its OS guarantees (safe areas, edge-swipe back, Reduce Motion). The website (`website/`) is a separate Next.js surface and is `web`.

## Users

- Devotees of Swami Avdheshanand Giri Ji Maharaj (Acharya Mahamandaleshwar, Juna Akhara) who open the app as part of a daily practice: read the day's vichar, check the Panchang, see where Swami ji is speaking next. *(assumed: primary user)*
- Seekers and first-time visitors who want to learn who Swami ji is, his lineage, and the mission. Source: `website/design_guidelines.md` primary audience.
- Donors and volunteers acting on a specific campaign or seva opportunity.

Many users are older, read in Hindi or another Indian language first, and use mid-range Android phones. *(assumed)*

## Product Purpose

The official app for Swami ji's teachings and mission: daily vichar, Hindu Panchang with muhurta timings and festivals, events and schedule with registration, articles, videos, books, podcasts, gallery, live satsang, Mantra Diksha requests, donations, volunteering, and writing to Swami ji. Guest-first: everything browsable without login; login only for registrations, donation history, and profile.

Success: devotees return daily for the vichar and Panchang, and reach events, Diksha, donation, and media without hunting.

## Positioning

The only app carrying Swami ji's own daily vichar, his schedule, and his ashram's Panchang (computed for Haridwar by default) in one place. Generic Panchang or devotional apps cannot offer his words or his calendar.

## Operating Context

- Morning ritual use around Brahma Muhurta and sunrise; push notifications for daily Panchang and festivals.
- Content and campaigns are managed by the ashram team in `dashboard-next` (admin + API, MongoDB). The app renders whatever the API returns, including empty states.
- 12 languages via i18next (en, hi, bn, ta, te, mr, gu, kn, ml, pa, or, as). Hindi and English daily vichar text come from the API.
- Light and dark themes; the app follows the system setting.

## Capabilities and Constraints

- Home data sources: `/daily-vichar/today`, `/panchang/today`, `/events`, `/articles`, `/donate` (campaigns with goal and achieved amounts).
- Navigation: bottom tabs Home, Explore, Schedule, Donate, Profile, plus a side drawer and stack screens (About Swami, Mission, Mantra Diksha, Contact, Gallery, Volunteer, Panchang, Live).
- No custom fonts are loaded yet (system faces).
- `expo-linear-gradient` and `expo-image` are available; `expo-blur` was removed.
- Undecided: whether Core Teachings and Mission Initiatives stay on Home or move to the Mission screen. *(open)*

## Brand Commitments

- Official brand red `#9D1F1C` (RGB 157, 31, 28); maroon and gold support it. Brand red stays the same in dark mode.
- Logo: gold Sri Yantra in a sun, lotus, and offering hands (`mobile/user-app/assets/icon.png`).
- Voice: respectful and warm; Swami ji is referred to as "Swami Ji"; greetings such as "Hari Om".
- Glassmorphism and Apple-style blur treatments were tried on this app and rejected by the owner (Dec 2026).

## Evidence on Hand

- One official portrait of Swami ji: `mobile/user-app/assets/images/swamiji-onboarding.jpg`. No other bundled photography.
- Event, article, and campaign images come from the API via Cloudinary; many records may have none.
- Never generate or alter Swami ji's likeness. Use the real portrait or API photos only.
- The current Home hero quote ("The mind is everything. What you think, you become.") is not Swami ji's words. Do not present it as his teaching.

## Product Principles

1. His words first: the day's vichar is the reason to open the app, and nothing should outrank it.
2. Today, then everything else: the date, tithi, and next event matter more than catalog browsing.
3. Guest-first and calm: no login walls, no pressure tactics in donation asks.
4. Legible for everyone: large readable type, strong contrast in both themes, Hindi as a first-class script.

## Accessibility & Inclusion

- WCAG AA contrast in light and dark themes (the current maroon-on-dark headings fail).
- Devanagari and other Indic scripts must fit without truncation; layouts cannot depend on English string length.
- Respect reduced motion. *(assumed)*
