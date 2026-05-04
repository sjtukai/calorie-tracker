# PLAN.md

## What We Built

A working single-page calorie and macro tracker. Local-first, no account required.

**Stack.** Next.js 15 App Router + React 19, Tailwind CSS 4, `better-sqlite3` for file-backed storage, Gemini `gemini-2.5-flash-lite` for food recognition from text or photo.

**What it does.**
- Sticky summary at the top shows today's kcal (progress ring) and P/C/F (colored bars) against user-settable goals.
- Three ways to log food: AI (describe a meal or upload a photo), search the catalog, or one-tap Quick Add from a grid of seeded + AI-learned foods.
- Today's log is grouped by meal (breakfast/lunch/dinner/snack), with per-entry macros and a time stamp.
- Data persists across refreshes and dev-server restarts. Delete `data/` to reset.

**Key data decisions.**
- Each log entry has a `meal_type` column; the existing rows were backfilled using timestamp heuristics.
- AI-confirmed items get upserted into the `foods` catalog inside a transaction before the log entries are inserted, so they become first-class rows for future Quick Add.
- Goals are stored in localStorage (not SQLite) — they're per-device preferences, not historical data.

## What We Improved

Three rounds of Ralph Loop polish, with the `frontend-design` skill auditing between each round. Detail in `docs/2026-05-03-ralph-loop-polish.md`.

**Round 1 — feature parity + visual foundation.** Added meal grouping, macro visualization (ring + bars), user goals, header, palette, fade-in animations, and a two-column desktop layout. This round took the app from "functional prototype" to "cohesive product."

**Round 2 — fixing visual redundancy and polish gaps.** Design-skill review flagged a redundant progress bar, muddy meal card borders, emoji empty state, duplicated metadata lines, and awkward Quick Add wrapping. Fixed all of them. Ring enlarged, status label elevated, one metadata line per entry, SVG empty state, hover lift on Quick Add tiles.

**Round 3 — this round.** Mobile verification (390×844) confirmed the layout stacks cleanly. Documentation.

**What shipped:**
- Sticky calorie summary with ring + macro bars + goals editor.
- Meal-grouped log with colored accent headers (amber/emerald/indigo/pink).
- Three-tab add panel (AI / Search / Quick Add) with consistent meal picker.
- AI confirm list with color-coded macros and select-all.
- Empty-state SVG illustration.
- Responsive layout that works desktop and mobile.

## Future Roadmap

Ordered roughly by user value.

**Near-term (next session).**
1. **Historical days.** Date picker in the header; view and edit yesterday's log. The DB already has `eaten_at` timestamps, so this is mostly UI work + a new query function in `lib/db.ts`.
2. **Per-entry quantity editor.** Today each Quick Add tap = 1 serving. Add a small stepper on log entries to change servings without delete-and-re-add.
3. **Food history chart.** 7- or 30-day view of kcal and macro trends. Needs a new `/api/history` endpoint.

**Medium-term.**
4. **Custom foods editor.** AI-learned foods accumulate in the catalog. Let the user rename, merge duplicates, or hide foods from Quick Add. Add a `/catalog` route.
5. **Barcode scanning.** Use the browser's camera + a JS barcode library (`@zxing/browser`) to scan packaged food. Hit Open Food Facts API for nutrition data, fall back to AI if not found.
6. **CSV export.** Simple button on the log section — downloads today or a date range.

**Deploy.**
7. **Vercel deployment.** `better-sqlite3` is not compatible with Vercel's serverless runtime (it's file-backed, the filesystem is read-only). For deploy, either:
   - Swap to Turso (SQLite-as-a-service) — minimal schema changes, keeps the SQL.
   - Or use Vercel Postgres / Neon — more migration work but scales better.
   The current architecture is fine for local use; deploy is a separate branch of work.

**Stretch.**
8. **User preferences beyond goals.** Dark/light toggle, timezone override, meal window customization (e.g., "dinner starts at 18:00 for me"), unit system (imperial vs metric).
9. **Multi-device sync.** If we go with Turso/Postgres in step 7, add a lightweight auth layer (passkey or magic link) so the same log is accessible from phone and laptop.
10. **Notifications.** Optional browser push reminder at configurable times to log meals.

Nothing here is urgent — the app is useful as-is for single-user local tracking. The roadmap reflects features that would turn it into something you could actually ship.
