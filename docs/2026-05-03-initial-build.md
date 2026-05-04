# 2026-05-03 — Initial Build

## What was built

A working single-page calorie tracker at `localhost:3000`:

- Sticky top banner with today's total kcal and P/C/F grams.
- Search bar with substring filter over 25 seeded foods.
- Quick-add grid of all seeded foods (1 click = 1 serving logged).
- Today's log with per-entry delete.
- SQLite persistence in `data/tracker.db` (survives refresh + dev-server restart).
- `CLAUDE.md` and this decision log under `docs/`.

Verified end-to-end in a real browser:

- Fresh page load: 25 foods in the grid, empty log, "0 kcal today".
- Click a quick-add chip → entry appears, totals update.
- Type a search query → filtered results appear with per-row Add.
- Full reload → log entries persist (the key requirement).
- Zero console errors after hydration fix (see below).

## Technical choices

### Next.js 15 App Router + TypeScript + Tailwind v4
The brief called for Next.js, TypeScript, and Tailwind. Went with the current App Router + Tailwind v4 combo because that's the current default for new projects. Tailwind v4 setup is much lighter than v3 — no `tailwind.config.ts` needed for defaults, just `@import "tailwindcss"` in `app/globals.css` and the `@tailwindcss/postcss` plugin in `postcss.config.mjs`.

### `better-sqlite3` instead of Prisma / Drizzle / LowDB
The brief said "local database so it persists across refreshes." For a single-user, single-process app:

- Prisma / Drizzle add a migration/codegen step that pays off with multi-developer teams, not here.
- LowDB or raw JSON files work but get messy once you want joins (log ↔ foods) and date filtering.
- `better-sqlite3` is synchronous (no `await` noise for a single-request-at-a-time app), file-backed, and Next.js auto-externalizes it from server bundles so `next.config.ts` stays empty.

### Server components read the DB directly; mutations go through route handlers
`app/page.tsx` imports `lib/db.ts` and calls query functions directly — same process, zero network hop on initial render. Adds and deletes go through `app/api/log/*` route handlers because client components can't import native modules. After a mutation, the client calls `router.refresh()` and the server component re-renders with fresh data. No duplicate client state, no hand-rolled cache invalidation.

### No client-side form for quantity yet
The brief specified "20+ common foods I can quickly add (chicken, rice, eggs, banana, etc.)" — the fastest interaction is one click = one serving. A quantity editor would slow that down. `log_entries.servings` is already in the schema (default 1), so a future per-row quantity input is a UI change only.

### Seed data — 25 foods, covering the user's examples
Chicken, rice (×2), eggs, banana, etc. Calories and macros are rough USDA-style per-serving figures. Good enough for tracking; not worth sourcing a full nutrition API for v1.

### `GEMINI_API_KEY` already in `.env`, currently unused
Left it in place. The natural next feature is free-form text entry ("two eggs and a banana") parsed by Gemini into structured log entries. Flagged in `CLAUDE.md` under "what's coming next" so future work has context.

## One thing I had to fix mid-build

**Hydration mismatch** in `FoodLog`: server rendered the entry timestamp using Node's locale (`20:37`, 24-hour) and the browser rendered it as `8:37 PM`. Fixed by gating `toLocaleTimeString` behind a `useEffect`-set `mounted` flag — server emits no time, client fills it in after mount. The alternative (passing a pre-formatted string from the server) would hardcode a locale; this way each user sees their own browser's format.

## File inventory

```
app/api/foods/route.ts        GET  /api/foods
app/api/log/route.ts          GET, POST /api/log
app/api/log/[id]/route.ts     DELETE /api/log/:id
app/layout.tsx                Root layout
app/page.tsx                  Server component — reads DB, composes UI
app/globals.css               Tailwind import + theme vars
app/favicon.ico
components/CalorieSummary.tsx
components/FoodLog.tsx
components/FoodSearch.tsx
components/QuickAddGrid.tsx
lib/db.ts                     SQLite singleton + schema + seed + queries
lib/types.ts
package.json, tsconfig.json, next.config.ts, postcss.config.mjs
CLAUDE.md
docs/2026-05-03-initial-build.md
```

## Out of scope (deliberate cuts)

- No authentication or multi-user support.
- No historical days — log is always "today" per local time.
- No custom food entry.
- No AI-assisted parsing (API key reserved for it).
- No automated tests — the app is small and manually verified; a Playwright pass would be the next logical addition if the feature set grows.
