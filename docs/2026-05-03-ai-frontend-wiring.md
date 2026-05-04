# 2026-05-03 — AI lookup wired into the UI

Third entry for today. The previous two entries built the basic tracker (`2026-05-03-initial-build.md`) and added the backend AI routes (`2026-05-03-ai-nutrition-lookup.md`). This one connects those AI routes to the frontend so the app now has three ways to add food.

## What was added

- **`components/AiAdd.tsx`** — client component with two tabs (Describe / Photo), image preview, loading spinner, error banner, and a confirm list that both tabs share.
- **`POST /api/log/bulk`** — atomic multi-item add. Accepts the full `AiNutritionItem` shape, upserts each into `foods` (by name), and inserts a matching `log_entries` row — all in one SQLite transaction.
- **`lib/db.ts`** gained `bulkAddFoodsAndLog` + `AdHocFoodEntry` type for the route above.
- **`app/page.tsx`** got a new "Add with AI" section placed above Search/Quick add.
- **`revalidatePath("/")`** added to every mutation route (`/api/log`, `/api/log/[id]`, `/api/log/bulk`). `router.refresh()` alone wasn't reliably invalidating the RSC payload cache — combining both fixes it.
- **`next.config.ts`** — added a webpack `watchOptions.ignored` rule for `data/**` so SQLite WAL file writes don't trigger dev-server recompile loops.
- **Gemini error prettifier** — upstream errors like `{"error":{"code":503,"message":"..."}}` now get unwrapped before hitting the UI, so the error banner shows "This model is currently experiencing high demand…" instead of raw JSON.

## UX flow

1. **Describe** tab: user types text → `POST /api/ai/text` → result comes back with N items → all items pre-checked in a confirm list → user can uncheck any → click "Add N to log" → `POST /api/log/bulk` → UI refreshes.
2. **Photo** tab: user picks an image (or captures from camera on mobile via `capture="environment"`) → image preview renders immediately via `URL.createObjectURL` → "Analyze photo" button → `POST /api/ai/image` (multipart) → same confirm list → same bulk save path.
3. **Loading state**: spinner ("Asking Gemini…") shows while the Gemini request is in flight; buttons disabled.
4. **Error state**: a red alert banner replaces the spinner on failure. Covers: empty input, Gemini upstream errors, network errors, bulk-save failure, no items identified.

## Key decisions

### One confirmation surface shared by both AI paths
The brief calls out confirmation for photos specifically, but even a text description like "chicken with rice and salad" returns 3 items — asking for confirmation is the right behavior for text too. One component, one code path, one mental model for the user.

### Bulk endpoint, not N single inserts
AI-identified foods don't exist in the `foods` table. Two options: (a) client loops and calls `POST /api/log` per item (after ensuring each food exists), or (b) one atomic bulk endpoint. Went with (b) because:
- N HTTP round-trips for a single logical action is wasteful.
- Partial failure leaves the user in an ambiguous "did 2 of 3 items save?" state.
- `bulkAddFoodsAndLog` wraps everything in a `better-sqlite3` transaction — all or nothing.

### AI foods get written into the `foods` table
Two reasons: the existing `log_entries.food_id` FK has to point somewhere, and side-effect-free "learned foods" means common AI-identified items show up in Quick Add on the next load. (Noted as a growth-over-time concern in CLAUDE.md's "what's coming next" — eventually users will want a cleanup UI.)

### Name-based upsert rather than fuzzy matching
If a user describes "Apple" via AI and the catalog already has "Apple", we reuse the existing row. If it says "apple (small)" we create a new one. A smarter matcher (case-insensitive, Levenshtein, embedding-based) would collapse duplicates but also collapse legitimately different items (1 medium vs. 1 small apple have different macros). Exact-match keeps behavior predictable; dedup is a later UI problem.

### `revalidatePath("/")` + `router.refresh()` together
Not redundant — they complement each other. Without `revalidatePath`, Next keeps the RSC payload cached and the client refresh just replays stale data. Without `router.refresh`, the client never re-requests the RSC. In prod, the combination gives a smooth in-place update on add/delete/bulk without a full page reload.

### `data/**` ignored by the webpack watcher
Discovered mid-build: in dev, every write to `data/tracker.db-wal` was triggering a full Next recompile (thousands of them in a session). The RSC cache was getting stomped so hard that `router.refresh()` appeared broken. Ignoring `data/**` in `watchOptions.ignored` fixed it. Production (`next start`) was never affected — this was a dev-only pathology, but worth fixing so the dev experience matches what users see.

### Error UX: plain banner, no toast library
One error at a time, right next to the form — no library needed, no dismissal UI, auto-clears when the user retries. Also handles the "no items identified" case by promoting Gemini's `notes` field into the banner, which is much more useful than a generic "no results" message.

### Client-side file-type check on the file input + server-side re-check
`<input accept="...">` filters the OS file picker but doesn't enforce anything (users can bypass). The route handler still validates MIME + size. Defense in depth, and the server check was already there from entry #2.

## Files touched

```
app/page.tsx                              +AiAdd, rearranged sections
app/api/log/route.ts                      +revalidatePath
app/api/log/[id]/route.ts                 +revalidatePath
app/api/log/bulk/route.ts                 new — atomic bulk add
components/AiAdd.tsx                      new — three-tab AI entry point
lib/db.ts                                 +bulkAddFoodsAndLog, +AdHocFoodEntry
lib/gemini.ts                             +friendlyGeminiError unwrapping
next.config.ts                            +watchOptions.ignored for data/
CLAUDE.md                                 updated "what it does", folder tree, data flow, what's next
docs/2026-05-03-ai-frontend-wiring.md     this file
```

## Verification

- **Production build:** `npm run build && npm run start`. Quick-add of "Apple" → summary live-updates to 95 kcal without a page reload. RSC revalidation confirmed working.
- **Text AI path:** Earlier session (before Gemini rate-limited) — "two scrambled eggs with a slice of toast and butter" → 3 items → unchecked butter → "Add 2 to log" → DB ended up with exactly `scrambled eggs` + `toast` inserted as new food rows and two new log entries. Bulk transaction verified.
- **Image AI path:** Earlier session — 1×1 PNG → `items: []` + `notes: "image is blank"` → UI shows the notes text as the error message (correct degradation).
- **Error UX:** Gemini 503 response → banner shows plain text "This model is currently experiencing high demand…" not raw JSON.

## Known limitations / out of scope

- **No optimistic UI** — user waits for the server round-trip to see the summary update. Fast enough for local use; worth revisiting if this ever ships to a slow connection.
- **Catalog grows forever** — every unique AI-generated food name becomes a new `foods` row. Fine short-term; needs a cleanup UI eventually (merge, rename, hide).
- **No retry / backoff on Gemini 503** — user has to click again. A tiny backoff would be user-friendly but adds code; deliberately deferred.
- **Confirm list doesn't expose per-serving editing** — the user can include/exclude items but can't say "1.5 × the servings". Same limitation as Quick Add. Unified quantity editor is on the roadmap.
