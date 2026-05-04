"use client";

import { useRouter } from "next/navigation";
import { useState, useTransition } from "react";
import type { Food, MealType } from "@/lib/types";
import MealPicker, { inferMealFromClock } from "./MealPicker";

export default function QuickAddGrid({ foods }: { foods: Food[] }) {
  const router = useRouter();
  const [pending, startTransition] = useTransition();
  const [busyId, setBusyId] = useState<number | null>(null);
  const [justAddedId, setJustAddedId] = useState<number | null>(null);
  const [meal, setMeal] = useState<MealType>(inferMealFromClock);

  async function add(food: Food) {
    setBusyId(food.id);
    try {
      await fetch("/api/log", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ food_id: food.id, servings: 1, meal_type: meal }),
      });
      setJustAddedId(food.id);
      setTimeout(() => setJustAddedId((cur) => (cur === food.id ? null : cur)), 900);
      startTransition(() => router.refresh());
    } finally {
      setBusyId(null);
    }
  }

  if (foods.length === 0) {
    return (
      <p className="rounded-xl border border-dashed border-white/10 bg-white/[0.02] p-6 text-center text-sm text-neutral-500">
        Your catalog is empty.
      </p>
    );
  }

  return (
    <div className="space-y-4">
      <MealPicker value={meal} onChange={setMeal} label="Add to" />
      <div className="grid grid-cols-2 gap-2.5 sm:grid-cols-3 md:grid-cols-4">
        {foods.map((food) => {
          const isBusy = busyId === food.id || pending;
          const justAdded = justAddedId === food.id;
          return (
            <button
              key={food.id}
              onClick={() => add(food)}
              disabled={isBusy}
              aria-label={`Add ${food.name} to ${meal}`}
              className={`group relative flex min-h-[80px] flex-col items-start justify-between rounded-xl border bg-white/[0.03] p-3 pr-8 text-left transition hover:-translate-y-px hover:border-white/20 hover:bg-white/[0.06] active:translate-y-0 disabled:opacity-60 ${
                justAdded
                  ? "border-emerald-500/60 bg-emerald-500/10"
                  : "border-white/10"
              }`}
            >
              <span className="line-clamp-2 text-[13px] font-medium leading-snug text-white">
                {food.name}
              </span>
              <span className="mt-1.5 text-[11px] tabular-nums text-neutral-400">
                {Math.round(food.calories)} kcal · {food.serving_size}
              </span>
              <span
                aria-hidden="true"
                className={`pointer-events-none absolute right-2 top-2 flex h-5 w-5 items-center justify-center rounded-full transition ${
                  justAdded
                    ? "bg-emerald-500 text-white opacity-100 scale-100"
                    : "bg-white/10 text-white opacity-0 scale-75 group-hover:opacity-100 group-hover:scale-100"
                }`}
              >
                {justAdded ? (
                  <svg viewBox="0 0 24 24" className="h-3 w-3" fill="none" stroke="currentColor" strokeWidth="3" strokeLinecap="round" strokeLinejoin="round">
                    <path d="M5 13l4 4L19 7" />
                  </svg>
                ) : (
                  <svg viewBox="0 0 24 24" className="h-3 w-3" fill="none" stroke="currentColor" strokeWidth="3" strokeLinecap="round" strokeLinejoin="round">
                    <path d="M12 5v14" />
                    <path d="M5 12h14" />
                  </svg>
                )}
              </span>
            </button>
          );
        })}
      </div>
    </div>
  );
}
