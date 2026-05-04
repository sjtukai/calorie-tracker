# Ralph Loop Design Polish — 2026-05-03

Goal: Take the calorie tracker from working-but-scrappy to "looks like a real product." Ran the Ralph Loop plugin across 2+1 rounds, using the `frontend-design` skill to audit between iterations.

## Round 1 — Baseline audit + foundational redesign

### Starting state
- Working single-page app. SQLite + Next 15 + React 19 + Tailwind 4 + Gemini.
- Three-tab add panel (AI / Search / Quick Add), flat food log, simple kcal counter at top.
- Functional but visually basic: solid backgrounds, no visual hierarchy in the log, no macros breakdown, no meal grouping, no goal setting.

### What I found
- Entries stacked with no grouping — no sense of "breakfast vs dinner."
- Progress indicator was a plain horizontal bar; users couldn't see how close they were to targets.
- No protein/carbs/fat visualization despite the data being in the DB.
- Quick Add tiles were plain text buttons with no feedback on tap.
- AiAdd confirm list had no macro colors, no select-all, felt like a prototype.
- No user preferences — everyone uses the same default goals.

### What I changed
Added in this round:
- **Meal grouping** (`meal_type` column + migration that backfills from timestamp). `MealPicker` segmented control that auto-selects based on current clock.
- **Macros** surfaced everywhere: progress ring (kcal) + three colored bars (P/C/F) in the summary; per-entry macros in the log; color-coded totals in AiAdd confirm list.
- **User preferences** — `useGoals` hook with localStorage persistence, inline editor on the summary card.
- **Header component** with gradient logo + date.
- **Custom palette** (Tailwind @theme) + Inter font + subtle indigo radial glow + fade-in animations.
- **Two-column desktop layout** (add panel left, log right).

Also modernized: search has inline icon + clear button; Quick Add shows a ✓ checkmark on successful add; AiAdd drag-drop zone with proper state.

## Round 2 — Design-skill verification + polish

Dispatched the `frontend-design` skill against a Playwright screenshot of Round 1 with seeded data (7 entries across 3 meals).

### What the skill flagged

1. Progress ring + linear kcal bar = redundant. Two progress indicators for the same metric fight each other.
2. "1800 left" status label was buried below the ring. High-value info, low visual weight.
3. Meal cards used a `p-px` + gradient trick that rendered as a muddy 1px border. Looked dirty.
4. Empty state used a plate emoji that didn't match the app's vector aesthetic.
5. Log entries had two metadata lines that duplicated information (kcal shown twice).
6. Quick Add tiles wrapped awkwardly when food names were long (no line-clamp, no min-height).
7. The ring was visually small (80px) relative to the macro bars beside it.
8. AiAdd select-all checkbox was a bare `<input>` with no custom styling.
9. FoodSearch clear button was a plain "×" without a hover treatment.
10. No hover lift on Quick Add tiles — didn't feel tappable.

### Round 2 fixes
- Dropped the linear kcal bar. Ring is now the single kcal indicator.
- Moved "X left / X over" label next to the "Today" header — now the first thing you see.
- Enlarged ring to 104px. Matches the visual weight of the macro stack.
- Rewrote FoodLog: gradient applied to the header only (`bg-gradient-to-r ${accent.grad}`), no more 1px border trick. Separate header (meal name + count + kcal) and tight `<ul>` of entries.
- SVG spoon/fork icon for empty state.
- One consolidated metadata line per entry (P/C/F + serving + time), kcal moved to the right edge.
- Quick Add tiles: `min-h-[80px]`, `pr-8`, `line-clamp-2`, hover lift (`hover:-translate-y-px`).
- Custom checkbox style in AiAdd confirm list.

After these fixes the app went from "looks like dev tooling" to "looks like a consumer product."

## Round 3 — Final polish + documentation

This round. Verification screenshot at desktop (1280×900) and mobile (390×844) confirmed:
- Meal cards have clear visual hierarchy, macros are readable at a glance.
- Sticky summary card stays useful when scrolling a long log.
- Mobile layout stacks gracefully, no horizontal scroll.
- Empty state (no entries logged) has a clean illustration + clear CTA to the add panel.

Remaining known papercuts (intentionally out of scope for this polish pass, documented in PLAN.md):
- No historical day navigation (today only).
- AI-learned foods fill the Quick Add grid over time — no pruning or rename UI.
- No per-entry quantity editor (each click = 1 serving).

## Files touched
- `app/layout.tsx`, `app/page.tsx`, `app/globals.css`
- `app/api/log/route.ts`, `app/api/log/bulk/route.ts`
- `lib/db.ts`, `lib/types.ts`, `lib/prefs.ts` (new)
- `components/Header.tsx` (new), `components/CalorieSummary.tsx`, `components/MealPicker.tsx` (new)
- `components/AddPanel.tsx` (new), `components/AiAdd.tsx`, `components/FoodSearch.tsx`, `components/QuickAddGrid.tsx`, `components/FoodLog.tsx`

Screenshots: `round1-desktop-with-data.png`, `round1-mobile.png`, `round2-desktop.png`, `round2-mobile.png` at repo root.
