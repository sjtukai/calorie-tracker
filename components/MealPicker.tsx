"use client";

import type { MealType } from "@/lib/types";
import { MEAL_LABELS, MEAL_TYPES } from "@/lib/types";

export default function MealPicker({
  value,
  onChange,
  label = "Meal",
}: {
  value: MealType;
  onChange: (m: MealType) => void;
  label?: string;
}) {
  return (
    <div>
      <div className="mb-1.5 text-[11px] font-medium uppercase tracking-wider text-neutral-400">
        {label}
      </div>
      <div
        role="radiogroup"
        aria-label={label}
        className="inline-flex rounded-lg border border-white/10 bg-black/20 p-0.5"
      >
        {MEAL_TYPES.map((m) => {
          const active = value === m;
          return (
            <button
              key={m}
              role="radio"
              aria-checked={active}
              onClick={() => onChange(m)}
              className={`rounded-md px-3 py-1.5 text-xs font-medium transition ${
                active
                  ? "bg-white/10 text-white shadow-sm"
                  : "text-neutral-400 hover:text-neutral-200"
              }`}
              type="button"
            >
              {MEAL_LABELS[m]}
            </button>
          );
        })}
      </div>
    </div>
  );
}

export function inferMealFromClock(): MealType {
  const h = new Date().getHours();
  if (h >= 4 && h <= 10) return "breakfast";
  if (h >= 11 && h <= 14) return "lunch";
  if (h >= 17 && h <= 21) return "dinner";
  return "snack";
}
