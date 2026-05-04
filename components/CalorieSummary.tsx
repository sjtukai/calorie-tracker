"use client";

import { useState } from "react";
import type { DailyTotals } from "@/lib/types";
import { useGoals, DEFAULT_GOALS, type Goals } from "@/lib/prefs";

function round(n: number): number {
  return Math.round(n);
}

export default function CalorieSummary({ totals }: { totals: DailyTotals }) {
  const [goals, setGoals, ready] = useGoals();
  const [editing, setEditing] = useState(false);

  const calRatio = goals.calories > 0 ? totals.calories / goals.calories : 0;
  const remaining = Math.max(0, goals.calories - totals.calories);
  const over = totals.calories > goals.calories;

  const ringTone =
    calRatio < 0.75
      ? "stroke-emerald-400"
      : calRatio <= 1
        ? "stroke-amber-400"
        : "stroke-red-400";

  const statusLabel = over
    ? `${round(totals.calories - goals.calories)} over`
    : `${round(remaining)} left`;
  const statusTone = over ? "text-red-400" : "text-emerald-400";

  return (
    <section
      aria-label="Today's totals"
      className="sticky top-3 z-20 rounded-2xl border border-white/10 bg-[color:var(--color-surface-raised)]/85 p-5 shadow-xl shadow-black/40 backdrop-blur-xl sm:p-6"
    >
      <div className="flex items-center justify-between gap-4">
        <div>
          <h2 className="text-[11px] font-medium uppercase tracking-[0.14em] text-neutral-400">
            Today
          </h2>
          <p className={`mt-0.5 text-xs font-semibold tabular-nums ${statusTone}`}>
            {ready ? statusLabel : " "}
          </p>
        </div>
        <button
          type="button"
          onClick={() => setEditing((v) => !v)}
          aria-expanded={editing}
          className="rounded-full border border-white/10 bg-white/5 px-3 py-1 text-xs font-medium text-neutral-300 transition hover:border-white/25 hover:bg-white/10 hover:text-white"
        >
          {editing ? "Done" : "Edit goals"}
        </button>
      </div>

      <div className="mt-5 flex items-center gap-5 sm:gap-7">
        <Ring
          percent={Math.min(1, calRatio)}
          ringClass={ringTone}
          label={round(totals.calories)}
          sub={`/ ${goals.calories}`}
        />
        <div className="min-w-0 flex-1">
          <div className="grid grid-cols-3 gap-3 sm:gap-5">
            <MacroBar
              label="Protein"
              value={totals.protein_g}
              goal={goals.protein_g}
              color="bg-emerald-400"
              text="text-emerald-300"
            />
            <MacroBar
              label="Carbs"
              value={totals.carbs_g}
              goal={goals.carbs_g}
              color="bg-sky-400"
              text="text-sky-300"
            />
            <MacroBar
              label="Fat"
              value={totals.fat_g}
              goal={goals.fat_g}
              color="bg-amber-400"
              text="text-amber-300"
            />
          </div>
        </div>
      </div>

      {editing && (
        <GoalsEditor
          goals={goals}
          onChange={setGoals}
          onReset={() => setGoals(DEFAULT_GOALS)}
        />
      )}
    </section>
  );
}

function Ring({
  percent,
  ringClass,
  label,
  sub,
}: {
  percent: number;
  ringClass: string;
  label: number;
  sub: string;
}) {
  const size = 104;
  const stroke = 9;
  const r = (size - stroke) / 2;
  const c = 2 * Math.PI * r;
  const dash = c * percent;
  return (
    <div
      className="relative flex shrink-0 items-center justify-center"
      style={{ width: size, height: size }}
      aria-hidden="true"
    >
      <svg width={size} height={size} className="-rotate-90">
        <circle
          cx={size / 2}
          cy={size / 2}
          r={r}
          fill="none"
          strokeWidth={stroke}
          className="stroke-white/8"
        />
        <circle
          cx={size / 2}
          cy={size / 2}
          r={r}
          fill="none"
          strokeWidth={stroke}
          strokeLinecap="round"
          className={`${ringClass} transition-all duration-500 ease-out`}
          strokeDasharray={`${dash} ${c}`}
        />
      </svg>
      <div className="absolute inset-0 flex flex-col items-center justify-center">
        <div className="text-2xl font-semibold tabular-nums leading-none text-white">
          {label}
        </div>
        <div className="mt-1 text-[10px] uppercase tracking-[0.12em] text-neutral-400 tabular-nums">
          {sub} kcal
        </div>
      </div>
    </div>
  );
}

function MacroBar({
  label,
  value,
  goal,
  color,
  text,
}: {
  label: string;
  value: number;
  goal: number;
  color: string;
  text: string;
}) {
  const pct = goal > 0 ? Math.min(1, value / goal) : 0;
  return (
    <div>
      <div className="flex items-baseline justify-between gap-1">
        <span className="text-[10px] font-medium uppercase tracking-[0.12em] text-neutral-400">
          {label}
        </span>
        <span className={`text-xs font-semibold tabular-nums ${text}`}>
          {round(value)}
          <span className="text-neutral-500 font-normal">/{round(goal)}g</span>
        </span>
      </div>
      <div className="mt-1.5 h-1.5 w-full overflow-hidden rounded-full bg-white/5">
        <div
          className={`h-full rounded-full ${color} transition-[width] duration-500 ease-out`}
          style={{ width: `${pct * 100}%` }}
        />
      </div>
    </div>
  );
}

function GoalsEditor({
  goals,
  onChange,
  onReset,
}: {
  goals: Goals;
  onChange: (g: Goals) => void;
  onReset: () => void;
}) {
  function update<K extends keyof Goals>(key: K, raw: string) {
    const n = Number(raw);
    if (!Number.isFinite(n) || n < 0) return;
    onChange({ ...goals, [key]: n });
  }
  return (
    <div className="mt-5 grid animate-fade-in grid-cols-2 gap-3 border-t border-white/10 pt-4 sm:grid-cols-4">
      <GoalField label="Calories" unit="kcal" value={goals.calories} onChange={(v) => update("calories", v)} />
      <GoalField label="Protein" unit="g" value={goals.protein_g} onChange={(v) => update("protein_g", v)} />
      <GoalField label="Carbs" unit="g" value={goals.carbs_g} onChange={(v) => update("carbs_g", v)} />
      <GoalField label="Fat" unit="g" value={goals.fat_g} onChange={(v) => update("fat_g", v)} />
      <div className="col-span-2 flex items-center justify-start sm:col-span-4">
        <button
          type="button"
          onClick={onReset}
          className="text-xs font-medium text-neutral-400 transition hover:text-white"
        >
          Reset to defaults
        </button>
      </div>
    </div>
  );
}

function GoalField({
  label,
  unit,
  value,
  onChange,
}: {
  label: string;
  unit: string;
  value: number;
  onChange: (v: string) => void;
}) {
  return (
    <label className="block">
      <span className="mb-1 block text-[10px] font-medium uppercase tracking-[0.12em] text-neutral-400">
        {label}
      </span>
      <div className="flex items-stretch rounded-lg border border-white/10 bg-black/30 transition focus-within:border-indigo-500 focus-within:bg-black/40">
        <input
          type="number"
          min={0}
          step={1}
          inputMode="numeric"
          value={value}
          onChange={(e) => onChange(e.target.value)}
          className="w-full bg-transparent px-3 py-2 text-sm tabular-nums text-white outline-none"
        />
        <span className="flex items-center pr-2.5 text-[11px] font-medium text-neutral-500">{unit}</span>
      </div>
    </label>
  );
}
