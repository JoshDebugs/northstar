import { NextResponse } from "next/server";
import { snapshot } from "@/lib/db";

export const runtime = "nodejs";

/** Full data export — you own everything, no lock-in. */
export async function GET() {
  const data = snapshot();
  return new NextResponse(JSON.stringify(data, null, 2), {
    headers: {
      "Content-Type": "application/json",
      "Content-Disposition": `attachment; filename="northstar-export-${new Date().toISOString().slice(0, 10)}.json"`,
    },
  });
}
