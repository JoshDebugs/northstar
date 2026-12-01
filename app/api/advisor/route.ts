import { NextRequest, NextResponse } from "next/server";
import { addMessage, clearMessages, listMessages } from "@/lib/db";
import { askAdvisor } from "@/lib/brain";
import type { ChatTurn } from "@/lib/brain/claude";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

export async function GET() {
  return NextResponse.json({ messages: listMessages() });
}

export async function POST(req: NextRequest) {
  const b = await req.json().catch(() => ({}));
  const question = (b.question ?? "").toString().trim();
  if (!question) return NextResponse.json({ error: "question required" }, { status: 400 });

  addMessage({ role: "user", content: question });
  const history: ChatTurn[] = listMessages(16)
    .slice(0, -1)
    .map((m) => ({ role: m.role, content: m.content }));

  const reply = await askAdvisor(question, history);
  const saved = addMessage({
    role: "assistant",
    content: reply.content,
    citations: reply.citations,
  });
  return NextResponse.json({ ok: true, message: saved, engine: reply.engine });
}

export async function DELETE() {
  clearMessages();
  return NextResponse.json({ ok: true });
}
