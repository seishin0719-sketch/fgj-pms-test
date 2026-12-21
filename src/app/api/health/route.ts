import { NextResponse } from "next/server";
import { getDb } from "@/lib/db";

export const runtime = "nodejs";

export async function GET() {
  const db = getDb();
  const rooms = db.prepare("SELECT COUNT(*) AS c FROM rooms").get() as { c: number };
  return NextResponse.json({ ok: true, rooms: rooms.c });
}
