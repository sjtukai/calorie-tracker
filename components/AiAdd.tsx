"use client";

import { useRouter } from "next/navigation";
import { useEffect, useRef, useState, useTransition } from "react";
import type { AiNutritionItem, AiNutritionResult, MealType } from "@/lib/types";
import MealPicker, { inferMealFromClock } from "./MealPicker";

type Mode = "text" | "photo";

export default function AiAdd() {
  const router = useRouter();
  const [mode, setMode] = useState<Mode>("text");
  const [description, setDescription] = useState("");
  const [file, setFile] = useState<File | null>(null);
  const [previewUrl, setPreviewUrl] = useState<string | null>(null);
  const [result, setResult] = useState<AiNutritionResult | null>(null);
  const [selected, setSelected] = useState<Set<number>>(new Set());
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [dragActive, setDragActive] = useState(false);
  const [meal, setMeal] = useState<MealType>(inferMealFromClock);
  const [pending, startTransition] = useTransition();
  const fileInputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    if (!file) {
      setPreviewUrl(null);
      return;
    }
    const url = URL.createObjectURL(file);
    setPreviewUrl(url);
    return () => URL.revokeObjectURL(url);
  }, [file]);

  function reset() {
    setResult(null);
    setSelected(new Set());
    setError(null);
  }

  function switchMode(next: Mode) {
    setMode(next);
    reset();
    if (next === "text") {
      setFile(null);
      if (fileInputRef.current) fileInputRef.current.value = "";
    } else {
      setDescription("");
    }
  }

  async function handleLookup() {
    reset();
    setLoading(true);
    try {
      let response: Response;
      if (mode === "text") {
        const desc = description.trim();
        if (!desc) {
          setError("Describe what you ate first.");
          return;
        }
        response = await fetch("/api/ai/text", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ description: desc }),
        });
      } else {
        if (!file) {
          setError("Choose or drop an image first.");
          return;
        }
        const form = new FormData();
        form.append("image", file);
        response = await fetch("/api/ai/image", { method: "POST", body: form });
      }

      if (!response.ok) {
        const body = (await response.json().catch(() => null)) as { error?: string } | null;
        setError(body?.error ?? `Lookup failed (HTTP ${response.status}).`);
        return;
      }

      const data = (await response.json()) as AiNutritionResult;
      if (!data.items || data.items.length === 0) {
        setError(data.notes || "No foods identified. Try a clearer description or photo.");
        return;
      }
      setResult(data);
      setSelected(new Set(data.items.map((_, i) => i)));
    } catch {
      setError("Network error. Check your connection and try again.");
    } finally {
      setLoading(false);
    }
  }

  async function handleConfirm() {
    if (!result) return;
    const items = result.items.filter((_, i) => selected.has(i));
    if (items.length === 0) {
      setError("Select at least one item to log.");
      return;
    }

    setError(null);
    setLoading(true);
    try {
      const response = await fetch("/api/log/bulk", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ items, meal_type: meal }),
      });
      if (!response.ok) {
        const body = (await response.json().catch(() => null)) as { error?: string } | null;
        setError(body?.error ?? `Save failed (HTTP ${response.status}).`);
        return;
      }

      setResult(null);
      setSelected(new Set());
      setDescription("");
      setFile(null);
      if (fileInputRef.current) fileInputRef.current.value = "";
      startTransition(() => router.refresh());
    } catch {
      setError("Network error while saving.");
    } finally {
      setLoading(false);
    }
  }

  function toggle(index: number) {
    setSelected((prev) => {
      const next = new Set(prev);
      if (next.has(index)) next.delete(index);
      else next.add(index);
      return next;
    });
  }

  function handleDrop(e: React.DragEvent<HTMLLabelElement>) {
    e.preventDefault();
    setDragActive(false);
    const f = e.dataTransfer.files?.[0] ?? null;
    if (f) {
      setFile(f);
      reset();
    }
  }

  const busy = loading || pending;

  return (
    <div className="rounded-2xl border border-white/10 bg-[color:var(--color-surface-raised)]/70 p-5 backdrop-blur-sm">
      <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-2">
          <TabButton active={mode === "text"} onClick={() => switchMode("text")}>
            <span aria-hidden="true">✨</span> Describe
          </TabButton>
          <TabButton active={mode === "photo"} onClick={() => switchMode("photo")}>
            <span aria-hidden="true">📷</span> Photo
          </TabButton>
        </div>
        <MealPicker value={meal} onChange={setMeal} label="Meal" />
      </div>

      {mode === "text" ? (
        <div className="space-y-3">
          <textarea
            value={description}
            onChange={(e) => setDescription(e.target.value)}
            placeholder="e.g. two scrambled eggs, toast with butter, and a banana"
            rows={3}
            disabled={busy}
            className="w-full resize-none rounded-xl border border-white/10 bg-black/20 px-4 py-3 text-sm text-white outline-none placeholder:text-neutral-500 focus:border-indigo-500 disabled:opacity-50"
          />
          <div className="flex items-center justify-between gap-3">
            <p className="text-xs text-neutral-500">
              Powered by Gemini · portions are estimated.
            </p>
            <button
              onClick={handleLookup}
              disabled={busy || !description.trim()}
              className="inline-flex items-center gap-2 rounded-lg bg-indigo-500 px-4 py-2 text-sm font-semibold text-white shadow-lg shadow-indigo-900/30 hover:bg-indigo-400 disabled:cursor-not-allowed disabled:opacity-50"
            >
              {loading ? (
                <>
                  <InlineSpinner /> Analyzing…
                </>
              ) : (
                <>Look up nutrition</>
              )}
            </button>
          </div>
        </div>
      ) : (
        <div className="space-y-3">
          <label
            onDragOver={(e) => {
              e.preventDefault();
              setDragActive(true);
            }}
            onDragLeave={() => setDragActive(false)}
            onDrop={handleDrop}
            className={`flex cursor-pointer flex-col items-center justify-center rounded-xl border-2 border-dashed px-6 py-8 text-center transition ${
              dragActive
                ? "border-indigo-400 bg-indigo-500/10"
                : "border-white/10 bg-black/20 hover:border-white/20 hover:bg-white/[0.04]"
            }`}
          >
            <input
              ref={fileInputRef}
              type="file"
              accept="image/jpeg,image/png,image/webp,image/heic,image/heif"
              capture="environment"
              onChange={(e) => {
                const f = e.target.files?.[0] ?? null;
                setFile(f);
                reset();
              }}
              disabled={busy}
              className="sr-only"
            />
            {previewUrl ? (
              <>
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img
                  src={previewUrl}
                  alt="Meal preview"
                  className="max-h-56 rounded-lg object-contain ring-1 ring-white/10"
                />
                <p className="mt-3 text-xs text-neutral-400">
                  {file?.name} · Click to change
                </p>
              </>
            ) : (
              <>
                <div className="mb-2 flex h-10 w-10 items-center justify-center rounded-full bg-white/5 text-lg">
                  📷
                </div>
                <p className="text-sm font-medium text-neutral-200">
                  Drop a photo or tap to choose
                </p>
                <p className="mt-1 text-xs text-neutral-500">
                  JPEG, PNG, WebP, or HEIC · up to 8 MB
                </p>
              </>
            )}
          </label>
          <div className="flex items-center justify-between gap-3">
            <p className="text-xs text-neutral-500">On mobile, opens your camera.</p>
            <button
              onClick={handleLookup}
              disabled={busy || !file}
              className="inline-flex items-center gap-2 rounded-lg bg-indigo-500 px-4 py-2 text-sm font-semibold text-white shadow-lg shadow-indigo-900/30 hover:bg-indigo-400 disabled:cursor-not-allowed disabled:opacity-50"
            >
              {loading && !result ? (
                <>
                  <InlineSpinner /> Analyzing…
                </>
              ) : (
                "Analyze photo"
              )}
            </button>
          </div>
        </div>
      )}

      {busy && !result && <Spinner />}

      {error && (
        <div
          role="alert"
          className="mt-3 flex items-start gap-2 rounded-xl border border-red-500/30 bg-red-500/10 px-4 py-3 text-sm text-red-200"
        >
          <svg viewBox="0 0 24 24" className="mt-0.5 h-4 w-4 shrink-0" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
            <circle cx="12" cy="12" r="10" />
            <path d="M12 8v4" />
            <path d="M12 16h.01" />
          </svg>
          <span>{error}</span>
        </div>
      )}

      {result && (
        <ConfirmList
          items={result.items}
          notes={result.notes}
          selected={selected}
          onToggle={toggle}
          onConfirm={handleConfirm}
          onCancel={reset}
          busy={busy}
          meal={meal}
        />
      )}
    </div>
  );
}

function TabButton({
  active,
  onClick,
  children,
}: {
  active: boolean;
  onClick: () => void;
  children: React.ReactNode;
}) {
  return (
    <button
      onClick={onClick}
      type="button"
      className={`inline-flex items-center gap-1.5 rounded-lg px-3 py-1.5 text-xs font-medium transition ${
        active
          ? "bg-white/10 text-white shadow-sm"
          : "text-neutral-400 hover:bg-white/5 hover:text-neutral-200"
      }`}
    >
      {children}
    </button>
  );
}

function InlineSpinner() {
  return (
    <span className="inline-block h-3.5 w-3.5 animate-spin rounded-full border-2 border-white/40 border-t-white" />
  );
}

function Spinner() {
  return (
    <div className="mt-3 flex animate-fade-in items-center gap-2 text-sm text-neutral-400">
      <InlineSpinner />
      Asking Gemini…
    </div>
  );
}

function ConfirmList({
  items,
  notes,
  selected,
  onToggle,
  onConfirm,
  onCancel,
  busy,
  meal,
}: {
  items: AiNutritionItem[];
  notes?: string;
  selected: Set<number>;
  onToggle: (i: number) => void;
  onConfirm: () => void;
  onCancel: () => void;
  busy: boolean;
  meal: MealType;
}) {
  const selectedCount = selected.size;
  const selectedTotals = items.reduce(
    (acc, item, i) =>
      selected.has(i)
        ? {
            kcal: acc.kcal + item.calories,
            p: acc.p + item.protein_g,
            c: acc.c + item.carbs_g,
            f: acc.f + item.fat_g,
          }
        : acc,
    { kcal: 0, p: 0, c: 0, f: 0 },
  );

  return (
    <div className="mt-4 animate-fade-in space-y-3 border-t border-white/10 pt-4">
      <div className="flex items-center justify-between gap-2">
        <div className="text-sm font-medium text-neutral-200">
          Found {items.length} item{items.length === 1 ? "" : "s"}
        </div>
        <div className="text-xs tabular-nums text-neutral-400">
          Selected: <span className="font-semibold text-white">{Math.round(selectedTotals.kcal)}</span> kcal
        </div>
      </div>
      <ul className="divide-y divide-white/5 overflow-hidden rounded-xl border border-white/10 bg-black/20">
        {items.map((item, i) => {
          const isChecked = selected.has(i);
          return (
            <li
              key={i}
              className={`flex items-start gap-3 p-3 transition ${
                isChecked ? "bg-white/[0.03]" : ""
              }`}
            >
              <button
                type="button"
                onClick={() => onToggle(i)}
                aria-checked={isChecked}
                role="checkbox"
                aria-label={`Include ${item.name}`}
                className={`mt-0.5 flex h-5 w-5 shrink-0 items-center justify-center rounded-md border transition ${
                  isChecked
                    ? "border-indigo-400 bg-indigo-500"
                    : "border-white/20 bg-transparent hover:border-white/40"
                }`}
                disabled={busy}
              >
                {isChecked && (
                  <svg viewBox="0 0 24 24" className="h-3 w-3 text-white" fill="none" stroke="currentColor" strokeWidth="3" strokeLinecap="round" strokeLinejoin="round">
                    <path d="M5 13l4 4L19 7" />
                  </svg>
                )}
              </button>
              <div className="min-w-0 flex-1">
                <div className="truncate text-sm font-medium text-white">{item.name}</div>
                <div className="text-xs tabular-nums text-neutral-400">
                  {Math.round(item.calories)} kcal ·{" "}
                  <span className="text-emerald-400/80">P{Math.round(item.protein_g)}</span>{" "}
                  <span className="text-sky-400/80">C{Math.round(item.carbs_g)}</span>{" "}
                  <span className="text-amber-400/80">F{Math.round(item.fat_g)}</span>{" "}
                  · {item.serving_size}
                </div>
              </div>
            </li>
          );
        })}
      </ul>
      {notes && (
        <p className="rounded-lg border border-white/10 bg-white/[0.02] px-3 py-2 text-xs italic text-neutral-400">
          Note: {notes}
        </p>
      )}
      <div className="flex flex-wrap items-center gap-2">
        <button
          onClick={onConfirm}
          disabled={busy || selectedCount === 0}
          className="inline-flex items-center gap-2 rounded-lg bg-emerald-500 px-4 py-2 text-sm font-semibold text-white shadow-lg shadow-emerald-900/30 hover:bg-emerald-400 disabled:cursor-not-allowed disabled:opacity-50"
        >
          {busy ? (
            <>
              <InlineSpinner /> Saving…
            </>
          ) : (
            <>
              Add {selectedCount} to {meal}
            </>
          )}
        </button>
        <button
          onClick={onCancel}
          disabled={busy}
          className="rounded-lg border border-white/10 px-4 py-2 text-sm font-medium text-neutral-300 hover:bg-white/5 disabled:opacity-50"
        >
          Cancel
        </button>
      </div>
    </div>
  );
}
