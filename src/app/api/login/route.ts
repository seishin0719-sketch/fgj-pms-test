import { NextRequest, NextResponse } from "next/server";
import { getDb } from "@/lib/db";

export const runtime = "nodejs";

export async function POST(req: NextRequest) {
  const body = (await req.json()) as { kind: "owner" | "tenant"; code: string };
  const db = getDb();
  const code = (body.code || "").trim();
  if (body.kind === "owner") {
    const row = db.prepare("SELECT id, name FROM shareholders WHERE viewing_code = ?").get(code) as
      | { id: string; name: string }
      | undefined;
    if (!row) return NextResponse.json({ ok: false, error: "閱覽碼不正確" }, { status: 401 });
    return NextResponse.json({ ok: true, shareholderId: row.id, name: row.name });
  }
  const row = db.prepare("SELECT id, name, language FROM tenants WHERE access_code = ?").get(code) as
    | { id: string; name: string; language: string }
    | undefined;
  if (!row) return NextResponse.json({ ok: false, error: "專屬登入碼不正確" }, { status: 401 });
  return NextResponse.json({ ok: true, tenantId: row.id, name: row.name, language: row.language });
}
