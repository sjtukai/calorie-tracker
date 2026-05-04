"use client";

import { useEffect, useState } from "react";

export default function Header() {
  const [dateStr, setDateStr] = useState("");

  useEffect(() => {
    setDateStr(
      new Date().toLocaleDateString(undefined, {
        weekday: "long",
        month: "long",
        day: "numeric",
      }),
    );
  }, []);

  return (
    <header className="mb-6 flex items-center justify-between gap-4">
      <div className="flex items-center gap-3">
        <Logo />
        <div>
          <h1 className="text-xl font-semibold tracking-tight text-white sm:text-2xl">
            Nourish
          </h1>
          <p className="text-xs text-neutral-400 sm:text-sm" suppressHydrationWarning>
            {dateStr || " "}
          </p>
        </div>
      </div>
      <a
        href="https://github.com"
        aria-label="Source"
        className="hidden sm:inline-flex items-center rounded-full border border-white/10 bg-white/5 px-3 py-1.5 text-xs font-medium text-neutral-300 hover:border-white/20 hover:text-white"
      >
        Local · Private
      </a>
    </header>
  );
}

function Logo() {
  return (
    <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-gradient-to-br from-indigo-500 to-violet-600 shadow-lg shadow-indigo-900/40 ring-1 ring-white/10">
      <svg viewBox="0 0 24 24" className="h-5 w-5 text-white" fill="none" stroke="currentColor" strokeWidth="2.25" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
        <path d="M12 2c2.5 3 4 5.5 4 8a4 4 0 1 1-8 0c0-2.5 1.5-5 4-8Z" />
        <path d="M5 14c-1 2-1 4 0 6" />
        <path d="M19 14c1 2 1 4 0 6" />
      </svg>
    </div>
  );
}
