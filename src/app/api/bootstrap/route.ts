import { NextRequest, NextResponse } from "next/server";
import { getDb } from "@/lib/db";
import { scopedPayload } from "@/lib/store";
import type { Role, Session } from "@/lib/types";

export const runtime = "nodejs";

export async function GET(req: NextRequest) {
  getDb();
  const sp = req.nextUrl.searchParams;
  const role = (sp.get("role") || "admin") as Role;
  const session: Session = {
    role,
    partnerId: sp.get("partnerId") || undefined,
    shareholderId: sp.get("shareholderId") || undefined,
    tenantId: sp.get("tenantId") || undefined,
  };
  return NextResponse.json(scopedPayload(session));
}
