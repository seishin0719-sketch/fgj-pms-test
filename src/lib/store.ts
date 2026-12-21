import { getDb } from "./db";
import type {
  Announcement,
  Bill,
  BootstrapPayload,
  Building,
  Contract,
  Deposit,
  Expense,
  Inspection,
  Lease,
  LineTemplate,
  Message,
  Ownership,
  Partner,
  PaymentProof,
  Repair,
  Room,
  Screening,
  Session,
  Settings,
  Settlement,
  Shareholder,
  Tenant,
  UtilityBill,
  Vendor,
} from "./types";
import { todayISO } from "./format";

function parseJson<T>(raw: string, fallback: T): T {
  try {
    return JSON.parse(raw) as T;
  } catch {
    return fallback;
  }
}

export function loadSettings(): Settings {
  const rows = getDb().prepare("SELECT key, value FROM settings").all() as { key: string; value: string }[];
  const map = Object.fromEntries(rows.map((r) => [r.key, r.value]));
  return {
    companyName: map.companyName ?? "房管家興業有限公司",
    companyPhone: map.companyPhone ?? "",
    companyAddress: map.companyAddress ?? "",
    managementFeeRate: Number(map.managementFeeRate ?? 0.1),
    taipowerCap: Number(map.taipowerCap ?? 2.74),
    invoiceTaxRate: Number(map.invoiceTaxRate ?? 0.05),
    lineChannelId: map.lineChannelId ?? "",
    lineWebhookUrl: map.lineWebhookUrl ?? "",
    confirmerName: map.confirmerName ?? "總部會計",
  };
}

export function loadAll() {
  const db = getDb();
  const partners = db.prepare("SELECT id, name, phone, email FROM partners").all() as Partner[];
  const buildings = (
    db.prepare("SELECT id, name, address, district, partner_id AS partnerId, contract_template AS contractTemplate, notes FROM buildings").all() as Building[]
  );
  const shareholders = (
    db.prepare("SELECT id, name, phone, viewing_code AS viewingCode FROM shareholders").all() as Shareholder[]
  );
  const ownership = (
    db.prepare("SELECT building_id AS buildingId, shareholder_id AS shareholderId, percent FROM ownership").all() as Ownership[]
  );
  const rooms = (
    db
      .prepare(
        "SELECT id, building_id AS buildingId, room_no AS roomNo, room_type AS roomType, monthly_rent AS monthlyRent, payment_cycle AS paymentCycle, status, partner_id AS partnerId FROM rooms",
      )
      .all() as Room[]
  );
  const tenants = (
    db
      .prepare(
        "SELECT id, name, phone, email, nationality, language, access_code AS accessCode, file_code AS fileCode FROM tenants",
      )
      .all() as Tenant[]
  );
  const leases = (
    db
      .prepare(
        `SELECT id, room_id AS roomId, tenant_id AS tenantId, start_date AS startDate, end_date AS endDate, monthly_rent AS monthlyRent, deposit, payment_cycle AS paymentCycle, due_day AS dueDay, status, electric_rate AS electricRate, water_mode AS waterMode, water_fixed AS waterFixed, water_unit_price AS waterUnitPrice, notes FROM leases`,
      )
      .all() as Lease[]
  );
  const screenings = (
    db
      .prepare(
        "SELECT lease_id AS leaseId, occupation, company, emergency_name AS emergencyName, emergency_phone AS emergencyPhone, credit_score AS creditScore, notes FROM screenings",
      )
      .all() as Screening[]
  );
  const inspections = (
    db.prepare("SELECT id, lease_id AS leaseId, kind, date, electric_meter AS electricMeter, water_meter AS waterMeter, checklist, photos FROM inspections").all() as Array<
      Omit<Inspection, "checklist" | "photos"> & { checklist: string; photos: string }
    >
  ).map((r) => ({ ...r, checklist: parseJson(r.checklist, []), photos: parseJson(r.photos, []) }));
  const contracts = (
    db
      .prepare(
        `SELECT id, lease_id AS leaseId, building_id AS buildingId, title, body, review_ack AS reviewAck, compliance, tenant_signature AS tenantSignature, landlord_seal AS landlordSeal, signed_at AS signedAt, sealed_at AS sealedAt, status FROM contracts`,
      )
      .all() as Array<Omit<Contract, "reviewAck" | "compliance" | "landlordSeal"> & { reviewAck: number; compliance: string; landlordSeal: number }>
  ).map((r) => ({
    ...r,
    reviewAck: Boolean(r.reviewAck),
    landlordSeal: Boolean(r.landlordSeal),
    compliance: parseJson(r.compliance, []),
  }));
  const bills = (
    db
      .prepare("SELECT id, lease_id AS leaseId, room_id AS roomId, period, amount, due_date AS dueDate, status, paid_at AS paidAt FROM bills")
      .all() as Bill[]
  );
  const proofs = (
    db
      .prepare(
        `SELECT id, bill_id AS billId, last5, amount, receipt_data AS receiptData, note, status, submitted_at AS submittedAt, confirmed_by AS confirmedBy, confirmed_at AS confirmedAt FROM payment_proofs`,
      )
      .all() as PaymentProof[]
  );
  const utilities = (
    db
      .prepare(
        `SELECT id, room_id AS roomId, lease_id AS leaseId, period, kind, prev_reading AS prevReading, current_reading AS currentReading, usage, unit_price AS unitPrice, amount, taipower_cap AS taipowerCap, over_cap AS overCap, status, created_at AS createdAt FROM utilities`,
      )
      .all() as Array<Omit<UtilityBill, "overCap"> & { overCap: number }>
  ).map((r) => ({ ...r, overCap: Boolean(r.overCap) }));
  const deposits = (
    db.prepare("SELECT id, lease_id AS leaseId, amount, status, received_at AS receivedAt FROM deposits").all() as Deposit[]
  );
  const settlements = (
    db
      .prepare(
        `SELECT id, lease_id AS leaseId, deposit_amount AS depositAmount, unpaid_rent AS unpaidRent, electric_charge AS electricCharge, water_charge AS waterCharge, deductions, refund_amount AS refundAmount, created_at AS createdAt, created_by AS createdBy FROM settlements`,
      )
      .all() as Array<Omit<Settlement, "deductions"> & { deductions: string }>
  ).map((r) => ({ ...r, deductions: parseJson(r.deductions, []) }));
  const vendors = db.prepare("SELECT id, name, specialty, phone FROM vendors").all() as Vendor[];
  const repairs = (
    db
      .prepare(
        `SELECT id, room_id AS roomId, lease_id AS leaseId, title, description, status, priority, source, vendor_id AS vendorId, quoted_cost AS quotedCost, actual_cost AS actualCost, cost_bearer AS costBearer, created_at AS createdAt, completed_at AS completedAt FROM repairs`,
      )
      .all() as Repair[]
  );
  const expenses = (
    db
      .prepare("SELECT id, building_id AS buildingId, category, amount, date, note, repair_id AS repairId, bearer FROM expenses")
      .all() as Expense[]
  );
  const messages = (
    db.prepare("SELECT id, tenant_id AS tenantId, from_role AS fromRole, body, created_at AS createdAt, read FROM messages").all() as Array<
      Omit<Message, "read"> & { read: number }
    >
  ).map((r) => ({ ...r, read: Boolean(r.read) }));
  const announcements = (
    db.prepare("SELECT id, building_id AS buildingId, title, body, created_at AS createdAt FROM announcements").all() as Announcement[]
  );
  const lineTemplates = db.prepare("SELECT id, key, title, content FROM line_templates").all() as LineTemplate[];
  return {
    settings: loadSettings(),
    partners,
    buildings,
    shareholders,
    ownership,
    rooms,
    tenants,
    leases,
    screenings,
    inspections,
    contracts,
    bills,
    proofs,
    utilities,
    deposits,
    settlements,
    vendors,
    repairs,
    expenses,
    messages,
    announcements,
    lineTemplates,
  };
}

export function scopedPayload(session: Session): BootstrapPayload {
  const all = loadAll();
  const today = todayISO();
  if (session.role === "admin") {
    return { session, today, ...all };
  }
  if (session.role === "partner" && session.partnerId) {
    const buildings = all.buildings.filter((b) => b.partnerId === session.partnerId);
    const bIds = new Set(buildings.map((b) => b.id));
    const rooms = all.rooms.filter((r) => bIds.has(r.buildingId));
    const rIds = new Set(rooms.map((r) => r.id));
    const leases = all.leases.filter((l) => rIds.has(l.roomId));
    const lIds = new Set(leases.map((l) => l.id));
    const tenants = all.tenants.filter((t) => leases.some((l) => l.tenantId === t.id));
    return {
      session,
      today,
      ...all,
      buildings,
      rooms,
      leases,
      tenants,
      ownership: all.ownership.filter((o) => bIds.has(o.buildingId)),
      screenings: all.screenings.filter((s) => lIds.has(s.leaseId)),
      inspections: all.inspections.filter((i) => lIds.has(i.leaseId)),
      contracts: all.contracts.filter((c) => lIds.has(c.leaseId)),
      bills: all.bills.filter((b) => lIds.has(b.leaseId)),
      proofs: all.proofs.filter((p) => all.bills.some((b) => b.id === p.billId && lIds.has(b.leaseId))),
      utilities: all.utilities.filter((u) => rIds.has(u.roomId)),
      deposits: all.deposits.filter((d) => lIds.has(d.leaseId)),
      settlements: all.settlements.filter((s) => lIds.has(s.leaseId)),
      repairs: all.repairs.filter((r) => rIds.has(r.roomId)),
      expenses: all.expenses.filter((e) => bIds.has(e.buildingId)),
      messages: all.messages.filter((m) => tenants.some((t) => t.id === m.tenantId)),
      announcements: all.announcements.filter((a) => bIds.has(a.buildingId)),
    };
  }
  if (session.role === "owner" && session.shareholderId) {
    const bIds = new Set(all.ownership.filter((o) => o.shareholderId === session.shareholderId).map((o) => o.buildingId));
    const buildings = all.buildings.filter((b) => bIds.has(b.id));
    const rooms = all.rooms.filter((r) => bIds.has(r.buildingId));
    const rIds = new Set(rooms.map((r) => r.id));
    const leases = all.leases.filter((l) => rIds.has(l.roomId));
    const lIds = new Set(leases.map((l) => l.id));
    const tenants = all.tenants.filter((t) => leases.some((l) => l.tenantId === t.id));
    return {
      session,
      today,
      ...all,
      buildings,
      rooms,
      leases,
      tenants: tenants.map((t) => ({ ...t, accessCode: "********", fileCode: t.fileCode })),
      ownership: all.ownership.filter((o) => bIds.has(o.buildingId)),
      screenings: all.screenings.filter((s) => lIds.has(s.leaseId)),
      inspections: all.inspections.filter((i) => lIds.has(i.leaseId)),
      contracts: all.contracts.filter((c) => lIds.has(c.leaseId)),
      bills: all.bills.filter((b) => lIds.has(b.leaseId)),
      proofs: all.proofs.filter((p) => all.bills.some((b) => b.id === p.billId && lIds.has(b.leaseId))),
      utilities: all.utilities.filter((u) => rIds.has(u.roomId)),
      deposits: all.deposits.filter((d) => lIds.has(d.leaseId)),
      settlements: all.settlements.filter((s) => lIds.has(s.leaseId)),
      repairs: all.repairs.filter((r) => rIds.has(r.roomId)),
      expenses: all.expenses.filter((e) => bIds.has(e.buildingId)),
      messages: [],
      announcements: all.announcements.filter((a) => bIds.has(a.buildingId)),
      shareholders: all.shareholders.filter((s) => s.id === session.shareholderId),
    };
  }
  if (session.role === "tenant" && session.tenantId) {
    const tenant = all.tenants.find((t) => t.id === session.tenantId);
    const leases = all.leases.filter((l) => l.tenantId === session.tenantId);
    const lIds = new Set(leases.map((l) => l.id));
    const rIds = new Set(leases.map((l) => l.roomId));
    const rooms = all.rooms.filter((r) => rIds.has(r.id));
    const bIds = new Set(rooms.map((r) => r.buildingId));
    return {
      session,
      today,
      ...all,
      partners: [],
      shareholders: [],
      ownership: [],
      buildings: all.buildings.filter((b) => bIds.has(b.id)),
      rooms,
      tenants: tenant ? [tenant] : [],
      leases,
      screenings: all.screenings.filter((s) => lIds.has(s.leaseId)),
      inspections: all.inspections.filter((i) => lIds.has(i.leaseId)),
      contracts: all.contracts.filter((c) => lIds.has(c.leaseId)),
      bills: all.bills.filter((b) => lIds.has(b.leaseId)),
      proofs: all.proofs.filter((p) => all.bills.some((b) => b.id === p.billId && lIds.has(b.leaseId))),
      utilities: all.utilities.filter((u) => rIds.has(u.roomId)),
      deposits: all.deposits.filter((d) => lIds.has(d.leaseId)),
      settlements: all.settlements.filter((s) => lIds.has(s.leaseId)),
      repairs: all.repairs.filter((r) => rIds.has(r.roomId)),
      expenses: [],
      messages: all.messages.filter((m) => m.tenantId === session.tenantId),
      announcements: all.announcements.filter((a) => bIds.has(a.buildingId)),
      lineTemplates: [],
    };
  }
  return {
    session,
    today,
    ...all,
    buildings: [],
    rooms: [],
    tenants: [],
    leases: [],
    bills: [],
    proofs: [],
    utilities: [],
    repairs: [],
    expenses: [],
    messages: [],
    announcements: [],
  };
}
