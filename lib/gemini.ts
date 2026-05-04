import { GoogleGenAI, Type } from "@google/genai";
import type { AiNutritionResult } from "./types";

const MODEL = "gemini-2.5-flash-lite";

let clientInstance: GoogleGenAI | null = null;

function getClient(): GoogleGenAI {
  if (clientInstance) return clientInstance;
  const apiKey = process.env.GEMINI_API_KEY;
  if (!apiKey) {
    throw new Error("GEMINI_API_KEY is not set");
  }
  clientInstance = new GoogleGenAI({ apiKey });
  return clientInstance;
}

const NUTRITION_SCHEMA = {
  type: Type.OBJECT,
  properties: {
    items: {
      type: Type.ARRAY,
      description: "Each distinct food or dish identified.",
      items: {
        type: Type.OBJECT,
        properties: {
          name: { type: Type.STRING, description: "Short food or dish name." },
          serving_size: {
            type: Type.STRING,
            description: 'Human-readable portion, e.g. "100g", "1 cup", "1 medium".',
          },
          calories: { type: Type.NUMBER },
          protein_g: { type: Type.NUMBER },
          carbs_g: { type: Type.NUMBER },
          fat_g: { type: Type.NUMBER },
        },
        required: ["name", "serving_size", "calories", "protein_g", "carbs_g", "fat_g"],
        propertyOrdering: ["name", "serving_size", "calories", "protein_g", "carbs_g", "fat_g"],
      },
    },
    totals: {
      type: Type.OBJECT,
      description: "Summed totals across all items.",
      properties: {
        calories: { type: Type.NUMBER },
        protein_g: { type: Type.NUMBER },
        carbs_g: { type: Type.NUMBER },
        fat_g: { type: Type.NUMBER },
      },
      required: ["calories", "protein_g", "carbs_g", "fat_g"],
      propertyOrdering: ["calories", "protein_g", "carbs_g", "fat_g"],
    },
    notes: {
      type: Type.STRING,
      description:
        "Short caveat on confidence, assumptions made about portion size, or ingredients you could not identify. Empty string if none.",
    },
  },
  required: ["items", "totals", "notes"],
  propertyOrdering: ["items", "totals", "notes"],
};

const SYSTEM_INSTRUCTION =
  "You are a nutrition estimator. Given a description or photo of food, identify each distinct item, estimate a reasonable serving size, and estimate calories and macros (protein, carbs, fat) in grams. Use standard USDA-style values. If portion is ambiguous, assume a typical single serving and note the assumption in `notes`. Numbers must be non-negative. `totals` must be the sum of the per-item values. Respond only with JSON matching the schema.";

export async function analyzeText(description: string): Promise<AiNutritionResult> {
  const ai = getClient();
  try {
    const response = await ai.models.generateContent({
      model: MODEL,
      contents: `Food description: ${description}`,
      config: {
        systemInstruction: SYSTEM_INSTRUCTION,
        responseMimeType: "application/json",
        responseSchema: NUTRITION_SCHEMA,
        temperature: 0.2,
      },
    });
    return parseResponse(response.text);
  } catch (err) {
    throw new Error(friendlyGeminiError(err));
  }
}

export async function analyzeImage(
  base64Data: string,
  mimeType: string,
): Promise<AiNutritionResult> {
  const ai = getClient();
  try {
    const response = await ai.models.generateContent({
      model: MODEL,
      contents: [
        {
          role: "user",
          parts: [
            { inlineData: { data: base64Data, mimeType } },
            {
              text: "Identify every food in this photo and estimate calories and macros per item.",
            },
          ],
        },
      ],
      config: {
        systemInstruction: SYSTEM_INSTRUCTION,
        responseMimeType: "application/json",
        responseSchema: NUTRITION_SCHEMA,
        temperature: 0.2,
      },
    });
    return parseResponse(response.text);
  } catch (err) {
    throw new Error(friendlyGeminiError(err));
  }
}

function friendlyGeminiError(err: unknown): string {
  const raw = err instanceof Error ? err.message : String(err);
  try {
    const parsed = JSON.parse(raw);
    const inner = parsed?.error?.message;
    if (typeof inner === "string" && inner.length > 0) return inner;
  } catch {
    // not JSON, fall through
  }
  return raw || "Gemini request failed";
}

function parseResponse(text: string | undefined): AiNutritionResult {
  if (!text) {
    throw new Error("Gemini returned an empty response");
  }
  let parsed: unknown;
  try {
    parsed = JSON.parse(text);
  } catch {
    throw new Error("Gemini did not return valid JSON");
  }
  return parsed as AiNutritionResult;
}
