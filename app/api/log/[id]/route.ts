import { NextResponse } from "next/server";
import { revalidatePath } from "next/cache";
import { deleteLogEntry } from "@/lib/db";

export const dynamic = "force-dynamic";

export async function DELETE(_req: Request, { params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const numId = Number(id);
  if (!Number.isFinite(numId) || numId <= 0) {
    return NextResponse.json({ error: "invalid id" }, { status: 400 });
  }
  deleteLogEntry(numId);
  revalidatePath("/");
  return NextResponse.json({ ok: true });
}
