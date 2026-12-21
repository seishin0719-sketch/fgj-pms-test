import { NextRequest, NextResponse } from "next/server";
import { getDb, resetDatabase } from "@/lib/db";
import { calcUtilityAmount, settlementRefund } from "@/lib/finance";
import { makeCode40, periodOf, todayISO, uid } from "@/lib/format";
import { loadSettings } from "@/lib/store";
import type { CostBearer, PaymentCycle, RoomStatus } from "@/lib/types";

export const runtime = "nodejs";

type Body = { action: string; payload?: Record<string, unknown> };

export async function POST(req: NextRequest) {
  const db = getDb();
  const { action, payload = {} } = (await req.json()) as Body;
  const now = new Date().toISOString();
  const today = todayISO();

  try {
    switch (action) {
      case "resetDemo": {
        resetDatabase();
        return NextResponse.json({ ok: true });
      }
      case "upsertRoom": {
        const id = String(payload.id || uid("r"));
        const ownership = (payload.ownership as { shareholderId: string; percent: number }[]) || [];
        if (ownership.length) {
          const sum = ownership.reduce((s, o) => s + Number(o.percent), 0);
          if (Math.abs(sum - 100) > 0.01) {
            return NextResponse.json({ ok: false, error: "股東持股總和必須為 100%" }, { status: 400 });
          }
        }
        const exists = db.prepare("SELECT id FROM rooms WHERE id = ?").get(id);
        if (exists) {
          db.prepare(
            `UPDATE rooms SET building_id=?, room_no=?, room_type=?, monthly_rent=?, payment_cycle=?, status=?, partner_id=? WHERE id=?`,
          ).run(
            payload.buildingId,
            payload.roomNo,
            payload.roomType,
            payload.monthlyRent,
            payload.paymentCycle,
            payload.status,
            payload.partnerId,
            id,
          );
        } else {
          db.prepare(
            `INSERT INTO rooms (id, building_id, room_no, room_type, monthly_rent, payment_cycle, status, partner_id) VALUES (?, ?, ?, ?, ?, ?, ?, ?)`,
          ).run(
            id,
            payload.buildingId,
            payload.roomNo,
            payload.roomType,
            payload.monthlyRent,
            payload.paymentCycle as PaymentCycle,
            payload.status as RoomStatus,
            payload.partnerId,
          );
        }
        if (ownership.length && payload.buildingId) {
          db.prepare("DELETE FROM ownership WHERE building_id = ?").run(payload.buildingId);
          const ins = db.prepare("INSERT INTO ownership (building_id, shareholder_id, percent) VALUES (?, ?, ?)");
          for (const o of ownership) ins.run(payload.buildingId, o.shareholderId, o.percent);
        }
        return NextResponse.json({ ok: true, id });
      }
      case "createLease": {
        const leaseId = uid("l");
        const tenantId = String(payload.tenantId || uid("t"));
        if (!payload.tenantId) {
          db.prepare(
            `INSERT INTO tenants (id, name, phone, email, nationality, language, access_code, file_code) VALUES (?, ?, ?, ?, ?, ?, ?, ?)`,
          ).run(
            tenantId,
            payload.tenantName,
            payload.tenantPhone || "",
            payload.tenantEmail || "",
            payload.nationality || "台灣",
            payload.language || "zh-TW",
            makeCode40(tenantId),
            `FILE-${tenantId.slice(-6).toUpperCase()}`,
          );
        }
        db.prepare(
          `INSERT INTO leases (id, room_id, tenant_id, start_date, end_date, monthly_rent, deposit, payment_cycle, due_day, status, electric_rate, water_mode, water_fixed, water_unit_price, notes)
           VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
        ).run(
          leaseId,
          payload.roomId,
          tenantId,
          payload.startDate,
          payload.endDate,
          payload.monthlyRent,
          payload.deposit,
          payload.paymentCycle || "月繳",
          payload.dueDay || 5,
          payload.status || "待確認",
          payload.electricRate || 2.6,
          payload.waterMode || "固定月費",
          payload.waterFixed || 150,
          payload.waterUnitPrice || 12,
          payload.notes || "",
        );
        db.prepare("UPDATE rooms SET status = ? WHERE id = ?").run("簽約中", payload.roomId);
        db.prepare(
          `INSERT INTO screenings (lease_id, occupation, company, emergency_name, emergency_phone, credit_score, notes) VALUES (?, ?, ?, ?, ?, ?, ?)`,
        ).run(
          leaseId,
          payload.occupation || "",
          payload.company || "",
          payload.emergencyName || "",
          payload.emergencyPhone || "",
          payload.creditScore || 70,
          payload.screeningNotes || "",
        );
        db.prepare("INSERT INTO deposits (id, lease_id, amount, status, received_at) VALUES (?, ?, ?, ?, ?)").run(
          uid("d"),
          leaseId,
          payload.deposit,
          "保管中",
          today,
        );
        return NextResponse.json({ ok: true, leaseId, tenantId });
      }
      case "updateLeaseStatus": {
        db.prepare("UPDATE leases SET status = ? WHERE id = ?").run(payload.status, payload.leaseId);
        if (payload.status === "有效") {
          const lease = db.prepare("SELECT room_id FROM leases WHERE id = ?").get(payload.leaseId) as { room_id: string };
          db.prepare("UPDATE rooms SET status = ? WHERE id = ?").run("已出租", lease.room_id);
        }
        if (payload.status === "已解約" || payload.status === "已封存") {
          const lease = db.prepare("SELECT room_id FROM leases WHERE id = ?").get(payload.leaseId) as { room_id: string };
          db.prepare("UPDATE rooms SET status = ? WHERE id = ?").run("空房", lease.room_id);
        }
        return NextResponse.json({ ok: true });
      }
      case "saveScreening": {
        db.prepare(
          `INSERT INTO screenings (lease_id, occupation, company, emergency_name, emergency_phone, credit_score, notes)
           VALUES (?, ?, ?, ?, ?, ?, ?)
           ON CONFLICT(lease_id) DO UPDATE SET occupation=excluded.occupation, company=excluded.company, emergency_name=excluded.emergency_name, emergency_phone=excluded.emergency_phone, credit_score=excluded.credit_score, notes=excluded.notes`,
        ).run(
          payload.leaseId,
          payload.occupation,
          payload.company,
          payload.emergencyName,
          payload.emergencyPhone,
          payload.creditScore,
          payload.notes,
        );
        return NextResponse.json({ ok: true });
      }
      case "saveInspection": {
        const id = String(payload.id || uid("insp"));
        const exists = db.prepare("SELECT id FROM inspections WHERE id = ?").get(id);
        const checklist = JSON.stringify(payload.checklist || []);
        const photos = JSON.stringify(payload.photos || []);
        if (exists) {
          db.prepare(
            `UPDATE inspections SET kind=?, date=?, electric_meter=?, water_meter=?, checklist=?, photos=? WHERE id=?`,
          ).run(payload.kind, payload.date, payload.electricMeter, payload.waterMeter, checklist, photos, id);
        } else {
          db.prepare(
            `INSERT INTO inspections (id, lease_id, kind, date, electric_meter, water_meter, checklist, photos) VALUES (?, ?, ?, ?, ?, ?, ?, ?)`,
          ).run(id, payload.leaseId, payload.kind, payload.date || today, payload.electricMeter, payload.waterMeter, checklist, photos);
        }
        return NextResponse.json({ ok: true, id });
      }
      case "generateCodes": {
        const tenantId = String(payload.tenantId);
        const access = makeCode40(`${tenantId}${Date.now()}`);
        const file = `FILE-${Math.random().toString(36).slice(2, 8).toUpperCase()}`;
        db.prepare("UPDATE tenants SET access_code = ?, file_code = ? WHERE id = ?").run(access, file, tenantId);
        return NextResponse.json({ ok: true, accessCode: access, fileCode: file });
      }
      case "saveTemplate": {
        db.prepare("UPDATE buildings SET contract_template = ? WHERE id = ?").run(payload.template, payload.buildingId);
        return NextResponse.json({ ok: true });
      }
      case "createContract": {
        if (!payload.reviewAck) {
          return NextResponse.json({ ok: false, error: "必須勾選已提供房客至少三日合約審閱期" }, { status: 400 });
        }
        const id = uid("c");
        db.prepare(
          `INSERT INTO contracts (id, lease_id, building_id, title, body, review_ack, compliance, tenant_signature, landlord_seal, signed_at, sealed_at, status)
           VALUES (?, ?, ?, ?, ?, ?, ?, '', 0, '', '', '待租客簽名')`,
        ).run(
          id,
          payload.leaseId,
          payload.buildingId,
          payload.title,
          payload.body,
          1,
          JSON.stringify(payload.compliance || []),
        );
        db.prepare("UPDATE leases SET status = ? WHERE id = ?").run("待租客簽名", payload.leaseId);
        return NextResponse.json({ ok: true, id });
      }
      case "signTenant": {
        db.prepare("UPDATE contracts SET tenant_signature = ?, signed_at = ?, status = ? WHERE id = ?").run(
          payload.signature,
          now,
          "待房東加章",
          payload.contractId,
        );
        const c = db.prepare("SELECT lease_id FROM contracts WHERE id = ?").get(payload.contractId) as { lease_id: string };
        db.prepare("UPDATE leases SET status = ? WHERE id = ?").run("待房東加章", c.lease_id);
        return NextResponse.json({ ok: true });
      }
      case "sealLandlord": {
        db.prepare("UPDATE contracts SET landlord_seal = 1, sealed_at = ?, status = ? WHERE id = ?").run(
          now,
          "已完成",
          payload.contractId,
        );
        const c = db.prepare("SELECT lease_id FROM contracts WHERE id = ?").get(payload.contractId) as { lease_id: string };
        db.prepare("UPDATE leases SET status = ? WHERE id = ?").run("有效", c.lease_id);
        const lease = db.prepare("SELECT room_id FROM leases WHERE id = ?").get(c.lease_id) as { room_id: string };
        db.prepare("UPDATE rooms SET status = ? WHERE id = ?").run("已出租", lease.room_id);
        return NextResponse.json({ ok: true });
      }
      case "generateMissingBills": {
        const period = String(payload.period || periodOf());
        const leases = db
          .prepare("SELECT id, room_id, monthly_rent, due_day, status FROM leases WHERE status IN ('有效','待房東加章')")
          .all() as { id: string; room_id: string; monthly_rent: number; due_day: number; status: string }[];
        let created = 0;
        for (const l of leases) {
          const exists = db.prepare("SELECT id FROM bills WHERE lease_id = ? AND period = ?").get(l.id, period);
          if (!exists) {
            const due = `${period}-${String(l.due_day).padStart(2, "0")}`;
            const status = due < today ? "逾期" : "待繳";
            db.prepare(
              "INSERT INTO bills (id, lease_id, room_id, period, amount, due_date, status, paid_at) VALUES (?, ?, ?, ?, ?, ?, ?, '')",
            ).run(uid("bill"), l.id, l.room_id, period, l.monthly_rent, due, status);
            created += 1;
          }
        }
        return NextResponse.json({ ok: true, created });
      }
      case "submitProof": {
        const id = uid("proof");
        db.prepare(
          `INSERT INTO payment_proofs (id, bill_id, last5, amount, receipt_data, note, status, submitted_at, confirmed_by, confirmed_at)
           VALUES (?, ?, ?, ?, ?, ?, '待審核', ?, '', '')`,
        ).run(id, payload.billId, payload.last5, payload.amount, payload.receiptData || "", payload.note || "", now);
        db.prepare("UPDATE bills SET status = ? WHERE id = ?").run("待審核", payload.billId);
        return NextResponse.json({ ok: true, id });
      }
      case "approveProof": {
        const settings = loadSettings();
        const confirmer = String(payload.confirmer || settings.confirmerName);
        db.prepare("UPDATE payment_proofs SET status = '已核對', confirmed_by = ?, confirmed_at = ? WHERE id = ?").run(
          confirmer,
          now,
          payload.proofId,
        );
        const proof = db.prepare("SELECT bill_id FROM payment_proofs WHERE id = ?").get(payload.proofId) as { bill_id: string };
        db.prepare("UPDATE bills SET status = '已入帳', paid_at = ? WHERE id = ?").run(today, proof.bill_id);
        db.prepare("INSERT INTO audit_logs (id, action, detail, created_at) VALUES (?, ?, ?, ?)").run(
          uid("log"),
          "approveProof",
          `${confirmer} 核對入帳 ${payload.proofId}`,
          now,
        );
        return NextResponse.json({ ok: true, confirmer, confirmedAt: now });
      }
      case "rejectProof": {
        db.prepare("UPDATE payment_proofs SET status = '退回' WHERE id = ?").run(payload.proofId);
        const proof = db.prepare("SELECT bill_id FROM payment_proofs WHERE id = ?").get(payload.proofId) as { bill_id: string };
        db.prepare("UPDATE bills SET status = '待繳' WHERE id = ?").run(proof.bill_id);
        return NextResponse.json({ ok: true });
      }
      case "createUtility": {
        const settings = loadSettings();
        const kind = String(payload.kind) as "電費" | "水費";
        const prev = Number(payload.prevReading || 0);
        const current = Number(payload.currentReading || 0);
        const usage = Math.max(0, current - prev);
        const unitPrice = Number(payload.unitPrice || 0);
        const lease = db.prepare("SELECT water_mode, water_fixed FROM leases WHERE id = ?").get(payload.leaseId) as
          | { water_mode: string; water_fixed: number }
          | undefined;
        const amount = calcUtilityAmount(
          kind,
          usage,
          unitPrice,
          Number(payload.fixedAmount ?? lease?.water_fixed ?? 0),
          String(payload.waterMode || lease?.water_mode || "依錶計費"),
        );
        const overCap = kind === "電費" && unitPrice > settings.taipowerCap;
        if (overCap && !payload.force) {
          return NextResponse.json(
            {
              ok: false,
              warning: true,
              error: `電費單價 ${unitPrice} 元／度已超過台電當期每度平均電價上限 ${settings.taipowerCap} 元，請確認後再送出。`,
              cap: settings.taipowerCap,
            },
            { status: 400 },
          );
        }
        const id = uid("u");
        db.prepare(
          `INSERT INTO utilities (id, room_id, lease_id, period, kind, prev_reading, current_reading, usage, unit_price, amount, taipower_cap, over_cap, status, created_at)
           VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, '已開立', ?)`,
        ).run(
          id,
          payload.roomId,
          payload.leaseId,
          payload.period || periodOf(),
          kind,
          prev,
          current,
          usage,
          unitPrice,
          amount,
          settings.taipowerCap,
          overCap ? 1 : 0,
          now,
        );
        return NextResponse.json({ ok: true, id, amount, overCap, usage });
      }
      case "saveSettlement": {
        const deductions = (payload.deductions as { name: string; amount: number }[]) || [];
        const refund = settlementRefund(
          Number(payload.depositAmount),
          Number(payload.unpaidRent),
          Number(payload.electricCharge),
          Number(payload.waterCharge),
          deductions,
        );
        const id = uid("st");
        db.prepare(
          `INSERT INTO settlements (id, lease_id, deposit_amount, unpaid_rent, electric_charge, water_charge, deductions, refund_amount, created_at, created_by)
           VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
        ).run(
          id,
          payload.leaseId,
          payload.depositAmount,
          payload.unpaidRent,
          payload.electricCharge,
          payload.waterCharge,
          JSON.stringify(deductions),
          refund,
          now,
          payload.createdBy || "總部",
        );
        db.prepare("UPDATE deposits SET status = ? WHERE lease_id = ?").run("結算中", payload.leaseId);
        return NextResponse.json({ ok: true, id, refund });
      }
      case "markDepositReturned": {
        db.prepare("UPDATE deposits SET status = ? WHERE lease_id = ?").run("已退還", payload.leaseId);
        return NextResponse.json({ ok: true });
      }
      case "createRepair": {
        const id = uid("rp");
        db.prepare(
          `INSERT INTO repairs (id, room_id, lease_id, title, description, status, priority, source, vendor_id, quoted_cost, actual_cost, cost_bearer, created_at, completed_at)
           VALUES (?, ?, ?, ?, ?, '待處理', ?, ?, '', 0, 0, ?, ?, '')`,
        ).run(
          id,
          payload.roomId,
          payload.leaseId || "",
          payload.title,
          payload.description || "",
          payload.priority || "一般",
          payload.source || "總部建立",
          payload.costBearer || "",
          now,
        );
        return NextResponse.json({ ok: true, id });
      }
      case "updateRepair": {
        db.prepare(
          `UPDATE repairs SET status=?, priority=?, vendor_id=?, quoted_cost=?, actual_cost=?, cost_bearer=?, completed_at=? WHERE id=?`,
        ).run(
          payload.status,
          payload.priority,
          payload.vendorId || "",
          payload.quotedCost || 0,
          payload.actualCost || 0,
          payload.costBearer || "",
          payload.status === "已完成" ? now : "",
          payload.repairId,
        );
        if (payload.status === "已完成" && Number(payload.actualCost) > 0) {
          const repair = db.prepare("SELECT room_id, title, cost_bearer FROM repairs WHERE id = ?").get(payload.repairId) as {
            room_id: string;
            title: string;
            cost_bearer: CostBearer;
          };
          const room = db.prepare("SELECT building_id FROM rooms WHERE id = ?").get(repair.room_id) as { building_id: string };
          const exists = db.prepare("SELECT id FROM expenses WHERE repair_id = ?").get(payload.repairId);
          if (!exists) {
            db.prepare(
              "INSERT INTO expenses (id, building_id, category, amount, date, note, repair_id, bearer) VALUES (?, ?, ?, ?, ?, ?, ?, ?)",
            ).run(
              uid("ex"),
              room.building_id,
              "修繕",
              payload.actualCost,
              today,
              repair.title,
              payload.repairId,
              payload.costBearer || repair.cost_bearer || "房東負擔",
            );
          }
        }
        return NextResponse.json({ ok: true });
      }
      case "sendMessage": {
        db.prepare("INSERT INTO messages (id, tenant_id, from_role, body, created_at, read) VALUES (?, ?, ?, ?, ?, 0)").run(
          uid("m"),
          payload.tenantId,
          payload.fromRole || "admin",
          payload.body,
          now,
        );
        return NextResponse.json({ ok: true });
      }
      case "markMessagesRead": {
        db.prepare("UPDATE messages SET read = 1 WHERE tenant_id = ?").run(payload.tenantId);
        return NextResponse.json({ ok: true });
      }
      case "postAnnouncement": {
        db.prepare("INSERT INTO announcements (id, building_id, title, body, created_at) VALUES (?, ?, ?, ?, ?)").run(
          uid("an"),
          payload.buildingId,
          payload.title,
          payload.body,
          now,
        );
        return NextResponse.json({ ok: true });
      }
      case "updateSettings": {
        const entries = Object.entries(payload);
        const stmt = db.prepare("INSERT INTO settings (key, value) VALUES (?, ?) ON CONFLICT(key) DO UPDATE SET value=excluded.value");
        for (const [k, v] of entries) stmt.run(k, String(v));
        return NextResponse.json({ ok: true });
      }
      case "updateTemplate": {
        db.prepare("UPDATE line_templates SET content = ? WHERE id = ?").run(payload.content, payload.id);
        return NextResponse.json({ ok: true });
      }
      default:
        return NextResponse.json({ ok: false, error: `未知操作 ${action}` }, { status: 400 });
    }
  } catch (err) {
    const message = err instanceof Error ? err.message : "操作失敗";
    return NextResponse.json({ ok: false, error: message }, { status: 500 });
  }
}
