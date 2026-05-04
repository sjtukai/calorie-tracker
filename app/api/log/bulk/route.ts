import { NextResponse } from "next/server";
import { revalidatePath } from "next/cache";
import { bulkAddFoodsAndLog, type AdHocFoodEntry } from "@/lib/db";
import { MEAL_TYPES, type MealType } from "@/lib/types";

export const dynamic = "force-dynamic";

function isNonNegNumber(v: unknown): v is number {
  return typeof v === "number" && Number.isFinite(v) && v >= 0;
}

function parseItem(raw: unknown, sharedMeal?: MealType): AdHocFoodEntry | null {
  if (!raw || typeof raw !== "object") return null;
  const r = raw as Record<string, unknown>;
  const name = typeof r.name === "string" ? r.name.trim() : "";
  const serving_size = typeof r.serving_size === "string" ? r.serving_size.trim() : "";
  if (!name || !serving_size) return null;
  if (
    !isNonNegNumber(r.calories) ||
    !isNonNegNumber(r.protein_g) ||
    !isNonNegNumber(r.carbs_g) ||
    !isNonNegNumber(r.fat_g)
  ) {
    return null;
  }
  const servings = r.servings == null ? 1 : Number(r.servings);
  if (!Number.isFinite(servings) || servings <= 0) return null;
  const mealRaw = typeof r.meal_type === "string" ? r.meal_type : undefined;
  const meal_type = MEAL_TYPES.includes(mealRaw as MealType)
    ? (mealRaw as MealType)
    : sharedMeal;
  return {
    name,
    serving_size,
    calories: r.calories,
    protein_g: r.protein_g,
    carbs_g: r.carbs_g,
    fat_g: r.fat_g,
    servings,
    meal_type,
  };
}

export async function POST(req: Request) {
  const body = await req.json().catch(() => null);
  const raw = Array.isArray(body?.items) ? body.items : null;
  if (!raw) {
    return NextResponse.json({ error: "items[] required" }, { status: 400 });
  }
  if (raw.length === 0) {
    return NextResponse.json({ error: "items must not be empty" }, { status: 400 });
  }
  if (raw.length > 20) {
    return NextResponse.json({ error: "too many items (max 20)" }, { status: 400 });
  }

  const sharedRaw = typeof body?.meal_type === "string" ? body.meal_type : undefined;
  const sharedMeal = MEAL_TYPES.includes(sharedRaw as MealType)
    ? (sharedRaw as MealType)
    : undefined;

  const parsed: AdHocFoodEntry[] = [];
  for (const r of raw) {
    const item = parseItem(r, sharedMeal);
    if (!item) {
      return NextResponse.json({ error: "invalid item shape" }, { status: 400 });
    }
    parsed.push(item);
  }

  const added = bulkAddFoodsAndLog(parsed);
  revalidatePath("/");
  return NextResponse.json({ added }, { status: 201 });
}
