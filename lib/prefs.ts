"use client";

import { useEffect, useState } from "react";

export interface Goals {
  calories: number;
  protein_g: number;
  carbs_g: number;
  fat_g: number;
}

export const DEFAULT_GOALS: Goals = {
  calories: 2000,
  protein_g: 150,
  carbs_g: 225,
  fat_g: 65,
};

const STORAGE_KEY = "calorie-tracker:goals:v1";

function parseGoals(raw: string | null): Goals {
  if (!raw) return DEFAULT_GOALS;
  try {
    const parsed = JSON.parse(raw) as Partial<Goals>;
    return {
      calories: numberOr(parsed.calories, DEFAULT_GOALS.calories),
      protein_g: numberOr(parsed.protein_g, DEFAULT_GOALS.protein_g),
      carbs_g: numberOr(parsed.carbs_g, DEFAULT_GOALS.carbs_g),
      fat_g: numberOr(parsed.fat_g, DEFAULT_GOALS.fat_g),
    };
  } catch {
    return DEFAULT_GOALS;
  }
}

function numberOr(n: unknown, fallback: number): number {
  return typeof n === "number" && Number.isFinite(n) && n > 0 ? n : fallback;
}

export function useGoals(): [Goals, (next: Goals) => void, boolean] {
  const [goals, setGoalsState] = useState<Goals>(DEFAULT_GOALS);
  const [ready, setReady] = useState(false);

  useEffect(() => {
    setGoalsState(parseGoals(localStorage.getItem(STORAGE_KEY)));
    setReady(true);
  }, []);

  const setGoals = (next: Goals) => {
    setGoalsState(next);
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(next));
    } catch {
      // ignore storage errors
    }
  };

  return [goals, setGoals, ready];
}
