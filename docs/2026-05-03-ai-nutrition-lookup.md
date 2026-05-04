# 2026-05-03 — AI nutrition lookup (backend)

Second entry for today. The initial build (see `2026-05-03-initial-build.md`) shipped a working tracker over a hardcoded 25-food catalog. This entry adds the server-side pieces for looking up nutrition data via Gemini. Frontend is intentionally untouched — wiring it up is the next step.

## What was added

- **`lib/gemini.ts`** — `@google/genai` client singleton plus two helpers: `analyzeText(description)` and `analyzeImage(base64, mimeType)`. Both call `gemini-2.5-flash-lite` with the same structured-output schema.
- **`POST /api/ai/text`** — JSON body `{ description }`, returns the parsed `AiNutritionResult`.
- **`POST /api/ai/image`** — `multipart/form-data` with an `image` file, same result shape. 8 MB cap, JPEG/PNG/WebP/HEIC/HEIF only.
- **Shared types** in `lib/types.ts`: `AiNutritionItem`, `AiNutritionResult`. The frontend can import these once the UI is wired in.
- **Docs:** `CLAUDE.md` updated (folder tree, stack table, new "AI endpoints" section, revised "what's coming next").

Verified end-to-end against the live Gemini API:

- Text: "grilled chicken breast (150g) with 1 cup white rice and a small green salad with olive oil" → 4 items, totals 623 kcal / 51.3g P / 48g C / 23.8g F, plus a `notes` caveat that olive-oil quantity was assumed.
- Image: 1×1 PNG → empty `items[]`, zero totals, and a `notes` string explaining the image was blank. Proves the multipart → base64 → multimodal pipeline all the way through.
- Error paths: empty body → 400, missing `image` field → 400, wrong MIME → 415. All correct.

## Decisions

### Use `@google/genai`, not the older `@google/generative-ai`
The package name everyone used a year ago is now flagged **deprecated** on npm. The current SDK is `@google/genai`, which also has structured-output support and cleaner multimodal parts. No reason to start on the deprecated path.

### `gemini-2.5-flash-lite` (per the brief)
Cheapest/fastest model that supports both text and image inputs and structured output. Macro estimation from a short description doesn't benefit from a larger model — the numbers are all approximate anyway. If recognition quality on photos turns out to be thin, bumping to `gemini-2.5-flash` is a one-line change in `lib/gemini.ts`.

### Structured output via `responseSchema`, not prompt-engineered JSON
Both helpers set `responseMimeType: "application/json"` and pass a `responseSchema` describing `{ items, totals, notes }` with `required` fields. This lets Gemini enforce the shape server-side instead of us wrapping `JSON.parse` in hope-and-retry logic. The `notes` field gives the model a dedicated place to park caveats ("assumed 1 tbsp of olive oil") so they don't leak into the numbers.

### One shared schema for both routes
`analyzeText` and `analyzeImage` reuse the same `NUTRITION_SCHEMA` and `SYSTEM_INSTRUCTION`. The only real difference is how the user content is assembled (plain string vs. `[inlineData, text]` parts). Keeping the schema shared means the frontend has exactly one response shape to render.

### Image: `multipart/form-data` over JSON + base64
Multipart lets the browser stream a file without us bloating the request with a ~33%-larger base64 string on the wire. Server converts to base64 only once, right before handing to Gemini. 8 MB limit is conservative — enough for a typical phone JPEG, not enough to DoS the route.

### `multipart/form-data` parsed with `req.formData()`, no `multer`
Next.js 15's Route Handlers have native `FormData` support. `multer` is Express-era and doesn't fit the Web Request API. Less code, one less dep.

### Temperature 0.2, not 0
Food quantities are inherently approximate. A little temperature keeps estimates reasonable when the model needs to interpolate a serving size. Fully deterministic (`temperature: 0`) risks repeating stock USDA serving sizes even when the description says otherwise.

### `maxDuration` per route
- Text: 30s. Typical latency on `flash-lite` is well under that.
- Image: 60s. Vision can be slower and HEIC decoding in particular.

Setting these explicitly avoids surprise 10s timeouts if this ever gets deployed behind Vercel default limits.

### Errors mapped to useful status codes
- Bad client input → 400 / 413 / 415
- Missing API key → 500 (our config fault, not the user's)
- Anything else from Gemini → 502 (upstream failure)

Intentional so the frontend can branch on status without regex-scraping the message.

## What I didn't do

- **No retries or backoff** — a failed Gemini call bubbles up. Worth adding once we see real-world flake rates; guessing now is just YAGNI.
- **No caching** — identical descriptions will hit the API twice. Negligible at single-user scale; something like a content-hash cache table in SQLite would be a trivial add later.
- **No rate limiting** — single-user local app. Any deploy beyond localhost needs one.
- **No frontend changes** — explicitly out of scope per the brief. Shape of `AiNutritionResult` is stable so the UI work can proceed against these routes as-is.

## Files touched

```
package.json                      +@google/genai
lib/types.ts                      +AiNutritionItem, AiNutritionResult
lib/gemini.ts                     new — client, schema, analyzeText, analyzeImage
app/api/ai/text/route.ts          new — POST description
app/api/ai/image/route.ts         new — POST multipart image
CLAUDE.md                         stack + folder tree + AI endpoints section
docs/2026-05-03-ai-nutrition-lookup.md   this file
```

## Next step (for the UI pass)

The frontend will likely get a third "Add via AI" section with a text box and a file input. Both POST to the routes above, render `items` as a checklist preview, and on confirmation call the existing `POST /api/log` once per chosen item. No DB schema change needed — custom-food support would be the natural unlock after that.
