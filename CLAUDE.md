# CLAUDE.md

Official platform for Swami Avdheshanand Giri Ji Maharaj. Four apps share one API:
`dashboard-next/` (Next.js admin + API), `mobile/user-app/` (Expo, devotees),
`mobile/admin-app/` (Expo, staff), `website/` (Next.js). Product facts and principles
live in `PRODUCT.md`; per-app architecture lives in `.cursor/rules/*.mdc`. Read the rule
for the app you are changing.

## UI work

This applies only when the task is about UI, layout, visual design, motion, or a mock.
Skip it for backend, API, and database work.

Project skills live in `.claude/skills/`. Pick by task:

| Task | Skill |
|---|---|
| Design, redesign, critique, audit, or polish any screen or page | `impeccable` (reads `PRODUCT.md`; uses `DESIGN.md` once one exists) |
| Palettes, type pairings, UX rules, stack guidance | `ui-ux-pro-max`: run `python -I scripts/search.py` from its folder. Use `--design-system` for a new screen, `--domain` for one component, and `--stack react-native` for mobile code |
| New UI that needs a clear aesthetic direction | `frontend-design` |
| Theme tokens, hardcoded colors or spacing in the Expo apps | `expo-design-system` |
| Animation, gestures, haptics, or press feedback in the Expo apps | `expo-animation` |
| React Native performance and lists | `vercel-react-native-skills` |
| Press states, timing, small interaction details | `emil-design-eng` |
| Review existing motion code | `review-animations` (invoke it by name) |
| Stress-test with long Hindi strings, empty or huge data | `break-ui` |
| Review web UI (website, dashboard) | `web-design-guidelines` |
| Static posters or broadcast images | `canvas-design` |

Tool suggestions never override the brand. If a skill proposes a palette, font, or style
that conflicts with the rules below, keep the brand and use only its structural advice.

## Brand rules

- Brand red is `#9D1F1C`, with maroon and gold in support. It stays the same in dark mode. Use gold sparingly.
- Luxury minimal and devotional. No glassmorphism, frosted blur, or Apple-style translucency: the owner rejected these.
- Never generate, alter, or invent Swami ji's likeness. Use `assets/images/swamiji-onboarding.jpg` or API photos.
- Use real copy and real API content. Never present generated text as Swami ji's own words.
- Name is always "Swami Avdheshanand G", never "Mission".
- Android first, mid-range phones, many older readers. Meet WCAG AA in both themes, make Devanagari a first-class script, and respect reduced motion.
- Do not add a paid design service.

Show visual changes in the running app.
