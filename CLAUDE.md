# Calorie Tracker

Single-page calorie and macro tracker. Local-first — a SQLite file on disk remembers what you ate. No accounts, no cloud.

## What it does

- **Sticky summary** at the top: progress ring for today's kcal, three colored bars for protein/carbs/fat. All against goals you can edit inline (stored in localStorage).
- **Three ways to log food:**
  - **AI Assist** — describe a meal in plain English or upload a photo; Gemini returns items and macros, you confirm before saving.
  - **Search** catalog by substring.
  - **Quick Add** one-tap grid of seeded + AI-learned foods.
- **Meal-grouped log** — breakfast / lunch / dinner / snack with colored accent headers. Each entry shows macros + time. Meal is auto-picked from the clock (overridable).
- Data persists across refreshes and dev-server restarts.

## Running it

```bash
npm install
npm run dev
```

Open [http://localhost:3000](http://localhost:3000). Needs `GEMINI_API_KEY` in `.env` for AI features. On first run creates `data/tracker.db` and seeds 25 foods. Delete `data/` to reset.

## Tech stack

| Layer       | Choice                                  |
| ----------- | --------------------------------------- |
| Framework   | Next.js 15 (App Router) + React 19      |
| Language    | TypeScript                              |
| Styling     | Tailwind CSS 4 + custom palette         |
| Persistence | `better-sqlite3` (file-backed)          |
| API         | Next.js Route Handlers (`app/api/*`)    |
| AI          | `@google/genai` → `gemini-2.5-flash-lite` |

`better-sqlite3` is synchronous and file-based — perfect for a single-user local app. Next.js auto-externalizes it for server builds. This is incompatible with Vercel's serverless runtime; for deploy, swap to Turso or Postgres (see PLAN.md).

## Folder structure

```
calorie-tracker/
├── app/
│   ├── layout.tsx          # Root shell + Inter font
│   ├── page.tsx            # Server component, reads DB directly
│   ├── globals.css         # Tailwind 4 @theme + CSS vars
│   └── api/
│       ├── foods/          # GET  /api/foods   — full catalog
│       ├── log/            # GET  /api/log     — today's entries
│       │                   # POST /api/log     — add entry (with meal_type)
│       │                   # DELETE /api/log/:id
│       │                   # POST /api/log/bulk — AI-confirmed multi-item add
│       └── ai/
│           ├── text/       # POST /api/ai/text  — description → nutrition
│           └── image/      # POST /api/ai/image — photo → nutrition
├── components/
│   ├── Header.tsx          # Logo + date
│   ├── CalorieSummary.tsx  # Sticky summary: ring + macro bars + goals editor
│   ├── AddPanel.tsx        # Tab switcher (AI / Search / Quick)
│   ├── AiAdd.tsx           # Describe/Photo + confirm list
│   ├── FoodSearch.tsx      # Catalog substring search
│   ├── QuickAddGrid.tsx    # 1-tap logging grid
│   ├── MealPicker.tsx      # Segmented breakfast/lunch/dinner/snack control
│   └── FoodLog.tsx         # Today's log, grouped by meal
├── lib/
│   ├── db.ts               # SQLite singleton, schema + migration, queries
│   ├── gemini.ts           # Gemini client + nutrition schema
│   ├── prefs.ts            # useGoals() — localStorage-backed user preferences
│   └── types.ts            # Food, LogEntry, MealType, DailyTotals, AiNutritionResult
├── data/                   # SQLite file (gitignored)
├── docs/                   # Dated round summaries
├── CLAUDE.md               # This file
└── PLAN.md                 # What we built / improved / roadmap
```

## Data model

**`foods`** — seeded catalog (25 rows on first run) + items learned from AI confirms:
`id`, `name`, `calories`, `protein_g`, `carbs_g`, `fat_g`, `serving_size`

**`log_entries`** — what the user ate:
`id`, `food_id` (FK), `servings`, `eaten_at` (ISO timestamp), `meal_type` (`breakfast`/`lunch`/`dinner`/`snack`)

The `meal_type` column was added after initial launch; existing rows get backfilled using time-of-day heuristics in `lib/db.ts`.

"Today" = `date(eaten_at, 'localtime') = date('now', 'localtime')`.

## AI endpoints

Both routes call Gemini (`gemini-2.5-flash-lite`) and return the same shape:

```ts
type AiNutritionResult = {
  items: { name; serving_size; calories; protein_g; carbs_g; fat_g }[];
  totals: { calories; protein_g; carbs_g; fat_g };
  notes: string;
};
```

- `POST /api/ai/text` — body `{ "description": "grilled chicken with rice" }`
- `POST /api/ai/image` — `multipart/form-data` with `image` field. JPEG / PNG / WebP / HEIC / HEIF up to 8 MB.

Both use Gemini's structured-output mode (`responseSchema`) so the shape is enforced server-side. `GEMINI_API_KEY` must be set in `.env`.

## Data flow

- `app/page.tsx` is a server component — calls `lib/db.ts` directly (same process) to read foods + today's log, passes as props.
- Mutations go through Route Handlers. Each mutation calls `revalidatePath("/")` and the client calls `router.refresh()` so the server component re-runs.
- **AI-confirmed foods become first-class catalog rows.** `/api/log/bulk` upserts each item into `foods` (by name) inside a transaction before inserting log entries, so future sessions see them in Quick Add.
- **Goals live in localStorage**, not SQLite — they're per-device preferences, not historical data.

## Next Steps

Full roadmap in `PLAN.md`. Highlights:

- **Vercel deploy** — `better-sqlite3` doesn't work in Vercel's serverless runtime (read-only FS). Swap to Turso (drop-in) or Postgres.
- **Food history charts** — 7/30-day kcal and macro trends. Needs a `/api/history` endpoint; DB already has timestamps.
- **User preferences beyond goals** — dark/light toggle, timezone, meal-window customization.
- **Barcode scanning** — `@zxing/browser` + Open Food Facts API, fall back to AI if not found.
