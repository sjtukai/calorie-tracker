import Database from "better-sqlite3";
import fs from "node:fs";
import path from "node:path";
import type { Food, LogEntryWithFood, DailyTotals, MealType } from "./types";

const DATA_DIR = path.join(process.cwd(), "data");
const DB_PATH = path.join(DATA_DIR, "tracker.db");

let dbInstance: Database.Database | null = null;

function getDb(): Database.Database {
  if (dbInstance) return dbInstance;

  if (!fs.existsSync(DATA_DIR)) {
    fs.mkdirSync(DATA_DIR, { recursive: true });
  }

  const db = new Database(DB_PATH);
  db.pragma("journal_mode = WAL");
  db.pragma("foreign_keys = ON");

  db.exec(`
    CREATE TABLE IF NOT EXISTS foods (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      name TEXT NOT NULL UNIQUE,
      calories REAL NOT NULL,
      protein_g REAL NOT NULL,
      carbs_g REAL NOT NULL,
      fat_g REAL NOT NULL,
      serving_size TEXT NOT NULL
    );

    CREATE TABLE IF NOT EXISTS log_entries (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      food_id INTEGER NOT NULL REFERENCES foods(id) ON DELETE CASCADE,
      servings REAL NOT NULL DEFAULT 1,
      eaten_at TEXT NOT NULL DEFAULT (datetime('now'))
    );

    CREATE INDEX IF NOT EXISTS idx_log_eaten_at ON log_entries(eaten_at);
  `);

  // Migration: add meal_type column if missing, backfill from time.
  const cols = db.prepare(`PRAGMA table_info(log_entries)`).all() as { name: string }[];
  if (!cols.some((c) => c.name === "meal_type")) {
    db.exec(`ALTER TABLE log_entries ADD COLUMN meal_type TEXT`);
    db.exec(`
      UPDATE log_entries
      SET meal_type = CASE
        WHEN CAST(strftime('%H', eaten_at, 'localtime') AS INTEGER) BETWEEN 4 AND 10 THEN 'breakfast'
        WHEN CAST(strftime('%H', eaten_at, 'localtime') AS INTEGER) BETWEEN 11 AND 14 THEN 'lunch'
        WHEN CAST(strftime('%H', eaten_at, 'localtime') AS INTEGER) BETWEEN 17 AND 21 THEN 'dinner'
        ELSE 'snack'
      END
      WHERE meal_type IS NULL
    `);
  }

  seedFoodsIfEmpty(db);

  dbInstance = db;
  return db;
}

const SEED_FOODS: Omit<Food, "id">[] = [
  { name: "Chicken breast", calories: 165, protein_g: 31, carbs_g: 0, fat_g: 3.6, serving_size: "100g" },
  { name: "Rice, white (cooked)", calories: 206, protein_g: 4.3, carbs_g: 45, fat_g: 0.4, serving_size: "1 cup" },
  { name: "Rice, brown (cooked)", calories: 216, protein_g: 5, carbs_g: 45, fat_g: 1.8, serving_size: "1 cup" },
  { name: "Egg (large)", calories: 72, protein_g: 6.3, carbs_g: 0.4, fat_g: 4.8, serving_size: "1 egg" },
  { name: "Banana", calories: 105, protein_g: 1.3, carbs_g: 27, fat_g: 0.4, serving_size: "1 medium" },
  { name: "Apple", calories: 95, protein_g: 0.5, carbs_g: 25, fat_g: 0.3, serving_size: "1 medium" },
  { name: "Oatmeal (cooked)", calories: 166, protein_g: 6, carbs_g: 28, fat_g: 3.6, serving_size: "1 cup" },
  { name: "Greek yogurt (plain)", calories: 100, protein_g: 17, carbs_g: 6, fat_g: 0.7, serving_size: "170g" },
  { name: "Almonds", calories: 164, protein_g: 6, carbs_g: 6, fat_g: 14, serving_size: "28g (23 nuts)" },
  { name: "Peanut butter", calories: 188, protein_g: 8, carbs_g: 7, fat_g: 16, serving_size: "2 tbsp" },
  { name: "Whole milk", calories: 149, protein_g: 8, carbs_g: 12, fat_g: 8, serving_size: "1 cup" },
  { name: "Bread, whole wheat", calories: 81, protein_g: 4, carbs_g: 14, fat_g: 1.1, serving_size: "1 slice" },
  { name: "Salmon (cooked)", calories: 206, protein_g: 22, carbs_g: 0, fat_g: 12, serving_size: "100g" },
  { name: "Ground beef (85/15)", calories: 250, protein_g: 26, carbs_g: 0, fat_g: 17, serving_size: "100g cooked" },
  { name: "Broccoli (cooked)", calories: 55, protein_g: 3.7, carbs_g: 11, fat_g: 0.6, serving_size: "1 cup" },
  { name: "Sweet potato (baked)", calories: 103, protein_g: 2.3, carbs_g: 24, fat_g: 0.2, serving_size: "1 medium" },
  { name: "Avocado", calories: 240, protein_g: 3, carbs_g: 13, fat_g: 22, serving_size: "1 medium" },
  { name: "Cheddar cheese", calories: 113, protein_g: 7, carbs_g: 0.4, fat_g: 9.3, serving_size: "28g" },
  { name: "Pasta (cooked)", calories: 220, protein_g: 8, carbs_g: 43, fat_g: 1.3, serving_size: "1 cup" },
  { name: "Olive oil", calories: 119, protein_g: 0, carbs_g: 0, fat_g: 13.5, serving_size: "1 tbsp" },
  { name: "Black beans (cooked)", calories: 227, protein_g: 15, carbs_g: 41, fat_g: 0.9, serving_size: "1 cup" },
  { name: "Tuna (canned in water)", calories: 99, protein_g: 22, carbs_g: 0, fat_g: 0.7, serving_size: "1 can (140g)" },
  { name: "Banana bread", calories: 196, protein_g: 2.6, carbs_g: 33, fat_g: 6.3, serving_size: "1 slice" },
  { name: "Protein bar", calories: 200, protein_g: 20, carbs_g: 22, fat_g: 7, serving_size: "1 bar" },
  { name: "Coffee with milk", calories: 30, protein_g: 1.5, carbs_g: 2.5, fat_g: 1.6, serving_size: "1 cup" },
];

function seedFoodsIfEmpty(db: Database.Database) {
  const count = (db.prepare("SELECT COUNT(*) AS c FROM foods").get() as { c: number }).c;
  if (count > 0) return;

  const insert = db.prepare(
    `INSERT INTO foods (name, calories, protein_g, carbs_g, fat_g, serving_size)
     VALUES (@name, @calories, @protein_g, @carbs_g, @fat_g, @serving_size)`,
  );
  const insertMany = db.transaction((rows: typeof SEED_FOODS) => {
    for (const row of rows) insert.run(row);
  });
  insertMany(SEED_FOODS);
}

export function getAllFoods(): Food[] {
  return getDb().prepare("SELECT * FROM foods ORDER BY name").all() as Food[];
}

export function getTodayLog(): LogEntryWithFood[] {
  return getDb()
    .prepare(
      `SELECT le.id, le.food_id, le.servings, le.eaten_at, le.meal_type,
              f.name, f.calories, f.protein_g, f.carbs_g, f.fat_g, f.serving_size
       FROM log_entries le
       JOIN foods f ON f.id = le.food_id
       WHERE date(le.eaten_at, 'localtime') = date('now', 'localtime')
       ORDER BY le.eaten_at DESC`,
    )
    .all() as LogEntryWithFood[];
}

function inferMealType(): MealType {
  const h = new Date().getHours();
  if (h >= 4 && h <= 10) return "breakfast";
  if (h >= 11 && h <= 14) return "lunch";
  if (h >= 17 && h <= 21) return "dinner";
  return "snack";
}

export function addLogEntry(food_id: number, servings = 1, meal_type?: MealType): void {
  const meal = meal_type ?? inferMealType();
  getDb()
    .prepare("INSERT INTO log_entries (food_id, servings, meal_type) VALUES (?, ?, ?)")
    .run(food_id, servings, meal);
}

export function deleteLogEntry(id: number): void {
  getDb().prepare("DELETE FROM log_entries WHERE id = ?").run(id);
}

export interface AdHocFoodEntry {
  name: string;
  serving_size: string;
  calories: number;
  protein_g: number;
  carbs_g: number;
  fat_g: number;
  servings?: number;
  meal_type?: MealType;
}

export function bulkAddFoodsAndLog(items: AdHocFoodEntry[]): number {
  if (items.length === 0) return 0;
  const db = getDb();
  const findFood = db.prepare("SELECT id FROM foods WHERE name = ?");
  const insertFood = db.prepare(
    `INSERT INTO foods (name, calories, protein_g, carbs_g, fat_g, serving_size)
     VALUES (@name, @calories, @protein_g, @carbs_g, @fat_g, @serving_size)`,
  );
  const insertLog = db.prepare(
    "INSERT INTO log_entries (food_id, servings, meal_type) VALUES (?, ?, ?)",
  );

  const run = db.transaction((rows: AdHocFoodEntry[]) => {
    let added = 0;
    const defaultMeal = inferMealType();
    for (const row of rows) {
      const existing = findFood.get(row.name) as { id: number } | undefined;
      const foodId = existing
        ? existing.id
        : Number(insertFood.run(row).lastInsertRowid);
      insertLog.run(foodId, row.servings ?? 1, row.meal_type ?? defaultMeal);
      added++;
    }
    return added;
  });
  return run(items);
}

export function getDailyTotals(entries: LogEntryWithFood[]): DailyTotals {
  return entries.reduce<DailyTotals>(
    (acc, e) => ({
      calories: acc.calories + e.calories * e.servings,
      protein_g: acc.protein_g + e.protein_g * e.servings,
      carbs_g: acc.carbs_g + e.carbs_g * e.servings,
      fat_g: acc.fat_g + e.fat_g * e.servings,
    }),
    { calories: 0, protein_g: 0, carbs_g: 0, fat_g: 0 },
  );
}
