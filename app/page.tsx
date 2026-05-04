import CalorieSummary from "@/components/CalorieSummary";
import Header from "@/components/Header";
import AddPanel from "@/components/AddPanel";
import FoodLog from "@/components/FoodLog";
import { getAllFoods, getTodayLog, getDailyTotals } from "@/lib/db";

export default function Page() {
  const foods = getAllFoods();
  const log = getTodayLog();
  const totals = getDailyTotals(log);

  return (
    <main className="mx-auto max-w-5xl px-4 py-5 sm:px-6 sm:py-8">
      <Header />

      <CalorieSummary totals={totals} />

      <div className="mt-8 grid gap-6 lg:grid-cols-5">
        <div className="lg:col-span-3 space-y-6">
          <section aria-label="Add food">
            <div className="mb-3 flex items-baseline justify-between">
              <h2 className="text-base font-semibold tracking-tight text-white">
                Add food
              </h2>
              <p className="text-xs text-neutral-500">
                AI, search, or one-tap favorites
              </p>
            </div>
            <AddPanel foods={foods} />
          </section>
        </div>

        <div className="lg:col-span-2">
          <section aria-label="Today's log">
            <div className="mb-3 flex items-baseline justify-between">
              <h2 className="text-base font-semibold tracking-tight text-white">
                Today&apos;s log
              </h2>
              <p className="text-xs tabular-nums text-neutral-500">
                {log.length} {log.length === 1 ? "entry" : "entries"}
              </p>
            </div>
            <FoodLog entries={log} />
          </section>
        </div>
      </div>

      <footer className="mt-12 border-t border-white/5 pt-6 text-center text-xs text-neutral-500">
        Data stays on this device · No account required
      </footer>
    </main>
  );
}
