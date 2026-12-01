import { NextRequest, NextResponse } from "next/server";
import { addEntity, listEntities } from "@/lib/db";
import type { EntityKind } from "@/lib/types";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

export async function GET(req: NextRequest) {
  const kind = (req.nextUrl.searchParams.get("kind") as EntityKind) || undefined;
  return NextResponse.json({ entities: listEntities(kind) });
}

export async function POST(req: NextRequest) {
  const b = await req.json().catch(() => ({}));
  if (!b.kind || !b.name?.trim())
    return NextResponse.json({ error: "kind and name required" }, { status: 400 });
  const ent = addEntity(b.kind as EntityKind, b.name, b.attributes ?? {});
  return NextResponse.json({ ok: true, entity: ent });
}
