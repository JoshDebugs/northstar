import { NextRequest, NextResponse } from "next/server";
import { deleteEntity, getEntity, updateEntity } from "@/lib/db";

export const runtime = "nodejs";

export async function PATCH(req: NextRequest, ctx: { params: Promise<{ id: string }> }) {
  const { id } = await ctx.params;
  const patch = await req.json().catch(() => ({}));
  const ent = updateEntity(id, patch);
  if (!ent) return NextResponse.json({ error: "not found" }, { status: 404 });
  return NextResponse.json({ ok: true, entity: ent });
}

export async function DELETE(_req: NextRequest, ctx: { params: Promise<{ id: string }> }) {
  const { id } = await ctx.params;
  if (!getEntity(id)) return NextResponse.json({ error: "not found" }, { status: 404 });
  deleteEntity(id);
  return NextResponse.json({ ok: true });
}
