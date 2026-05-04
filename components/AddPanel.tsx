"use client";

import { useState } from "react";
import type { Food } from "@/lib/types";
import AiAdd from "./AiAdd";
import FoodSearch from "./FoodSearch";
import QuickAddGrid from "./QuickAddGrid";

type Tab = "ai" | "search" | "quick";

const TABS: { id: Tab; label: string; icon: string; sub: string }[] = [
  { id: "ai", label: "AI Assist", icon: "✨", sub: "Describe or snap a photo" },
  { id: "search", label: "Search", icon: "🔎", sub: "Find foods in your catalog" },
  { id: "quick", label: "Quick Add", icon: "⚡", sub: "One-tap favorites" },
];

export default function AddPanel({ foods }: { foods: Food[] }) {
  const [tab, setTab] = useState<Tab>("ai");

  return (
    <div>
      <div
        role="tablist"
        aria-label="Add food method"
        className="flex gap-1 rounded-xl border border-white/10 bg-black/20 p-1"
      >
        {TABS.map((t) => {
          const active = tab === t.id;
          return (
            <button
              key={t.id}
              role="tab"
              aria-selected={active}
              aria-controls={`panel-${t.id}`}
              id={`tab-${t.id}`}
              onClick={() => setTab(t.id)}
              className={`flex-1 rounded-lg px-3 py-2 text-center text-sm font-medium transition ${
                active
                  ? "bg-white/10 text-white shadow-sm"
                  : "text-neutral-400 hover:bg-white/5 hover:text-neutral-200"
              }`}
            >
              <span className="mr-1.5" aria-hidden="true">
                {t.icon}
              </span>
              {t.label}
            </button>
          );
        })}
      </div>

      <p className="mt-2 text-xs text-neutral-500">
        {TABS.find((t) => t.id === tab)?.sub}
      </p>

      <div className="mt-4 animate-fade-in" key={tab}>
        <div
          role="tabpanel"
          id={`panel-${tab}`}
          aria-labelledby={`tab-${tab}`}
          hidden={tab !== "ai"}
        >
          {tab === "ai" && <AiAdd />}
        </div>
        <div
          role="tabpanel"
          id={`panel-search`}
          aria-labelledby={`tab-search`}
          hidden={tab !== "search"}
        >
          {tab === "search" && <FoodSearch foods={foods} />}
        </div>
        <div
          role="tabpanel"
          id={`panel-quick`}
          aria-labelledby={`tab-quick`}
          hidden={tab !== "quick"}
        >
          {tab === "quick" && <QuickAddGrid foods={foods} />}
        </div>
      </div>
    </div>
  );
}
