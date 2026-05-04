"use client";

import { useRouter } from "next/navigation";
import { useEffect, useMemo, useState, useTransition } from "react";
import type { LogEntryWithFood, MealType } from "@/lib/types";
import { MEAL_LABELS, MEAL_TYPES } from "@/lib/types";

const MEAL_ICON: Record<MealType, string> = {
  breakfast: "☀️",
  lunch: "🥗",
  dinner: "🍽️",
  snack: "🍎",
};

const MEAL_ACCENT: Record<MealType, { grad: string; text: string }> = {
  breakfast: {
    grad: "from-amber-500/40 via-amber-500/10 to-transparent",
    text: "text-amber-200",
  },
  lunch: {
    grad: "from-emerald-500/40 via-emerald-500/10 to-transparent",
    text: "text-emerald-200",
  },
  dinner: {
    grad: "from-indigo-500/40 via-indigo-500/10 to-transparent",
    text: "text-indigo-200",
  },
  snack: {
    grad: "from-pink-500/40 via-pink-500/10 to-transparent",
    text: "text-pink-200",
  },
};

function round(n: number): number {
  return Math.round(n);
}

export default function FoodLog({ entries }: { entries: LogEntryWithFood[] }) {
  const router = useRouter();
  const [pending, startTransition] = useTransition();
  const [busyId, setBusyId] = useState<number | null>(null);
  const [mounted, setMounted] = useState(false);

  useEffect(() => setMounted(true), []);

  const grouped = useMemo(() => {
    const out: Record<MealType, LogEntryWithFood[]> = {
      breakfast: [],
      lunch: [],
      dinner: [],
      snack: [],
    };
    for (const e of entries) {
      const meal: MealType = MEAL_TYPES.includes(e.meal_type)
        ? e.meal_type
        : "snack";
      out[meal].push(e);
    }
    return out;
  }, [entries]);

  async function remove(id: number) {
    setBusyId(id);
    try {
      await fetch(`/api/log/${id}`, { method: "DELETE" });
      startTransition(() => router.refresh());
    } finally {
      setBusyId(null);
    }
  }

  if (entries.length === 0) {
    return (
      <div className="rounded-2xl border border-dashed border-white/10 bg-white/[0.02] p-10 text-center">
        <div className="mx-auto mb-3 flex h-12 w-12 items-center justify-center rounded-full bg-white/5 text-neutral-400">
          <svg viewBox="0 0 24 24" className="h-6 w-6" fill="none" stroke="currentColor" strokeWidth="1.75" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
            <path d="M3 2v7c0 1.1.9 2 2 2h4a2 2 0 0 0 2-2V2" />
            <path d="M7 2v20" />
            <path d="M21 15V2a5 5 0 0 0-5 5v6c0 1.1.9 2 2 2h3Zm0 0v7" />
          </svg>
        </div>
        <p className="text-sm font-medium text-neutral-200">Nothing logged yet today</p>
        <p className="mt-1 text-sm text-neutral-500">
          Use AI, search, or Quick Add above to log your first meal.
        </p>
      </div>
    );
  }

  return (
    <div className="space-y-3.5">
      {MEAL_TYPES.map((meal) => {
        const items = grouped[meal];
        if (items.length === 0) return null;
        const kcal = items.reduce(
          (acc, e) => acc + e.calories * e.servings,
          0,
        );
        const accent = MEAL_ACCENT[meal];
        return (
          <section
            key={meal}
            aria-label={MEAL_LABELS[meal]}
            className="animate-fade-in overflow-hidden rounded-2xl border border-white/10 bg-[color:var(--color-surface-raised)]/80"
          >
            <header
              className={`relative flex items-center justify-between bg-gradient-to-r ${accent.grad} px-5 py-3`}
            >
              <div className="flex items-center gap-2.5">
                <span aria-hidden="true" className="text-lg leading-none">
                  {MEAL_ICON[meal]}
                </span>
                <h3 className={`text-sm font-semibold tracking-tight ${accent.text}`}>
                  {MEAL_LABELS[meal]}
                </h3>
                <span className="rounded-full bg-white/10 px-2 py-0.5 text-[11px] font-medium text-neutral-100">
                  {items.length}
                </span>
              </div>
              <div className="text-sm font-semibold tabular-nums text-white">
                {round(kcal)}
                <span className="ml-1 text-[11px] font-normal text-neutral-300">
                  kcal
                </span>
              </div>
            </header>
            <ul className="divide-y divide-white/5">
              {items.map((e) => {
                const entryKcal = round(e.calories * e.servings);
                const timeStr = mounted
                  ? new Date(
                      e.eaten_at.endsWith("Z") ? e.eaten_at : e.eaten_at + "Z",
                    ).toLocaleTimeString([], {
                      hour: "numeric",
                      minute: "2-digit",
                    })
                  : "";
                const isBusy = busyId === e.id || pending;
                return (
                  <li
                    key={e.id}
                    className="group flex items-center justify-between gap-3 px-5 py-3"
                  >
                    <div className="min-w-0 flex-1">
                      <div className="flex items-baseline justify-between gap-3">
                        <div className="truncate text-sm font-medium text-white">
                          {e.name}
                        </div>
                        <div className="shrink-0 text-sm font-semibold tabular-nums text-neutral-100">
                          {entryKcal}
                          <span className="ml-0.5 text-[10px] font-normal text-neutral-500">
                            kcal
                          </span>
                        </div>
                      </div>
                      <div className="mt-1 flex flex-wrap items-center gap-x-2 gap-y-0.5 text-[11px] text-neutral-400">
                        <span className="tabular-nums text-emerald-400/85">
                          P {round(e.protein_g * e.servings)}g
                        </span>
                        <span className="text-neutral-700">·</span>
                        <span className="tabular-nums text-sky-400/85">
                          C {round(e.carbs_g * e.servings)}g
                        </span>
                        <span className="text-neutral-700">·</span>
                        <span className="tabular-nums text-amber-400/85">
                          F {round(e.fat_g * e.servings)}g
                        </span>
                        <span className="text-neutral-700">·</span>
                        <span className="text-neutral-500">
                          {e.servings !== 1 ? `${e.servings}× ` : ""}
                          {e.serving_size}
                        </span>
                        {timeStr && (
                          <>
                            <span className="text-neutral-700">·</span>
                            <span className="text-neutral-500">{timeStr}</span>
                          </>
                        )}
                      </div>
                    </div>
                    <button
                      onClick={() => remove(e.id)}
                      disabled={isBusy}
                      aria-label={`Delete ${e.name}`}
                      className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full border border-transparent text-neutral-500 opacity-0 transition hover:border-red-500/40 hover:bg-red-500/10 hover:text-red-400 focus-visible:opacity-100 group-hover:opacity-100 disabled:opacity-40"
                    >
                      <svg
                        viewBox="0 0 24 24"
                        className="h-4 w-4"
                        fill="none"
                        stroke="currentColor"
                        strokeWidth="2"
                        strokeLinecap="round"
                        strokeLinejoin="round"
                        aria-hidden="true"
                      >
                        <path d="M3 6h18" />
                        <path d="M8 6V4a2 2 0 0 1 2-2h4a2 2 0 0 1 2 2v2" />
                        <path d="M19 6l-1 14a2 2 0 0 1-2 2H8a2 2 0 0 1-2-2L5 6" />
                        <path d="M10 11v6" />
                        <path d="M14 11v6" />
                      </svg>
                    </button>
                  </li>
                );
              })}
            </ul>
          </section>
        );
      })}
    </div>
  );
}
