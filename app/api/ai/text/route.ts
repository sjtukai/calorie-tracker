import { NextResponse } from "next/server";
import { analyzeText } from "@/lib/gemini";

export const dynamic = "force-dynamic";
export const maxDuration = 30;

export async function POST(req: Request) {
  const body = await req.json().catch(() => null);
  const description = typeof body?.description === "string" ? body.description.trim() : "";

  if (!description) {
    return NextResponse.json({ error: "description is required" }, { status: 400 });
  }
  if (description.length > 2000) {
    return NextResponse.json({ error: "description too long (max 2000 chars)" }, { status: 400 });
  }

  try {
    const result = await analyzeText(description);
    return NextResponse.json(result);
  } catch (err) {
    const message = err instanceof Error ? err.message : "Gemini request failed";
    const status = message.includes("GEMINI_API_KEY") ? 500 : 502;
    return NextResponse.json({ error: message }, { status });
  }
}
