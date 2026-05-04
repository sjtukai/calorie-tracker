import { NextResponse } from "next/server";
import { revalidatePath } from "next/cache";
import { addLogEntry, getTodayLog } from "@/lib/db";
import { MEAL_TYPES, type MealType } from "@/lib/types";

export const dynamic = "force-dynamic";

export function GET() {
  return NextResponse.json(getTodayLog());
}

export async function POST(req: Request) {
  const body = await req.json().catch(() => null);
  const food_id = Number(body?.food_id);
  const servings = body?.servings == null ? 1 : Number(body.servings);
  const mealRaw = typeof body?.meal_type === "string" ? body.meal_type : undefined;
  const meal_type = MEAL_TYPES.includes(mealRaw as MealType)
    ? (mealRaw as MealType)
    : undefined;

  if (!Number.isFinite(food_id) || food_id <= 0) {
    return NextResponse.json({ error: "food_id required" }, { status: 400 });
  }
  if (!Number.isFinite(servings) || servings <= 0) {
    return NextResponse.json({ error: "servings must be > 0" }, { status: 400 });
  }

  addLogEntry(food_id, servings, meal_type);
  revalidatePath("/");
  return NextResponse.json({ ok: true }, { status: 201 });
}
