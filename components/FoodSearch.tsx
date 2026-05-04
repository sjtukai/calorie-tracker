"use client";

import { useRouter } from "next/navigation";
import { useMemo, useState, useTransition } from "react";
import type { Food, MealType } from "@/lib/types";
import MealPicker, { inferMealFromClock } from "./MealPicker";

export default function FoodSearch({ foods }: { foods: Food[] }) {
  const router = useRouter();
  const [query, setQuery] = useState("");
  const [pending, startTransition] = useTransition();
  const [meal, setMeal] = useState<MealType>(inferMealFromClock);
  const [justAddedId, setJustAddedId] = useState<number | null>(null);

  const results = useMemo(() => {
    const q = query.trim().toLowerCase();
    if (!q) return [];
    return foods.filter((f) => f.name.toLowerCase().includes(q)).slice(0, 10);
  }, [foods, query]);

  async function add(food: Food) {
    await fetch("/api/log", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ food_id: food.id, servings: 1, meal_type: meal }),
    });
    setJustAddedId(food.id);
    setTimeout(() => setJustAddedId((cur) => (cur === food.id ? null : cur)), 900);
    startTransition(() => router.refresh());
  }

  return (
    <div className="space-y-3">
      <MealPicker value={meal} onChange={setMeal} label="Add to" />
      <div className="relative">
        <span className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-neutral-500">
          <svg viewBox="0 0 24 24" className="h-4 w-4" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
            <circle cx="11" cy="11" r="7" />
            <path d="m20 20-3.5-3.5" />
          </svg>
        </span>
        <input
          type="text"
          value={query}
          onChange={(e) => setQuery(e.target.value)}
          placeholder="Search your catalog…"
          aria-label="Search foods"
          className="w-full rounded-xl border border-white/10 bg-black/20 py-3 pl-10 pr-10 text-sm text-white outline-none placeholder:text-neutral-500 focus:border-indigo-500"
        />
        {query && (
          <button
            onClick={() => setQuery("")}
            aria-label="Clear search"
            className="absolute right-3 top-1/2 -translate-y-1/2 rounded-full p-1 text-neutral-500 hover:bg-white/10 hover:text-neutral-200"
          >
            <svg viewBox="0 0 24 24" className="h-3.5 w-3.5" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round">
              <path d="M18 6 6 18" />
              <path d="m6 6 12 12" />
            </svg>
          </button>
        )}
      </div>

      {results.length > 0 && (
        <ul className="animate-fade-in divide-y divide-white/5 overflow-hidden rounded-xl border border-white/10 bg-[color:var(--color-surface-raised)]/70 backdrop-blur">
          {results.map((food) => {
            const justAdded = justAddedId === food.id;
            return (
              <li key={food.id} className="flex items-center justify-between gap-4 p-3">
                <div className="min-w-0">
                  <div className="truncate text-sm font-medium text-white">{food.name}</div>
                  <div className="text-xs tabular-nums text-neutral-400">
                    {Math.round(food.calories)} kcal ·{" "}
                    <span className="text-emerald-400/80">P{Math.round(food.protein_g)}</span>{" "}
                    <span className="text-sky-400/80">C{Math.round(food.carbs_g)}</span>{" "}
                    <span className="text-amber-400/80">F{Math.round(food.fat_g)}</span>{" "}
                    · {food.serving_size}
                  </div>
                </div>
                <button
                  onClick={() => add(food)}
                  disabled={pending}
                  className={`rounded-lg px-3 py-1.5 text-xs font-semibold transition ${
                    justAdded
                      ? "bg-emerald-500 text-white"
                      : "bg-indigo-500 text-white hover:bg-indigo-400"
                  } disabled:opacity-50`}
                >
                  {justAdded ? "Added ✓" : "Add"}
                </button>
              </li>
            );
          })}
        </ul>
      )}

      {query.trim() !== "" && results.length === 0 && (
        <p className="rounded-xl border border-dashed border-white/10 bg-white/[0.02] p-4 text-center text-sm text-neutral-500">
          No matches for &ldquo;{query.trim()}&rdquo;. Try the AI assistant above.
        </p>
      )}
    </div>
  );
}
