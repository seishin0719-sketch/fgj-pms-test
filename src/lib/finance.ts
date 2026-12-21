import type {
  Bill,
  Building,
  Expense,
  Lease,
  Ownership,
  Partner,
  Repair,
  Room,
  Settings,
  UtilityBill,
} from "./types";
import { addMonthsPeriod, periodOf } from "./format";

export function partnerSplit(serviceRevenue: number, invoiceTaxRate = 0.05) {
  const invoiceTax = Math.round(serviceRevenue * invoiceTaxRate);
  const afterTax = serviceRevenue - invoiceTax;
  const companyShare = Math.round(afterTax * 0.5);
  const partnerShare = afterTax - companyShare;
  return { serviceRevenue, invoiceTax, afterTax, companyShare, partnerShare };
}

export function occupiedLeases(leases: Lease[]) {
  return leases.filter((l) => ["有效", "待租客簽名", "待房東加章", "待確認"].includes(l.status));
}

export function partnerServiceRevenue(
  partnerId: string,
  rooms: Room[],
  leases: Lease[],
  settings: Settings,
  period = periodOf(),
) {
  const roomIds = new Set(rooms.filter((r) => r.partnerId === partnerId).map((r) => r.id));
  const active = occupiedLeases(leases).filter((l) => roomIds.has(l.roomId));
  const rentBase = active.reduce((s, l) => s + l.monthlyRent, 0);
  const serviceRevenue = Math.round(rentBase * settings.managementFeeRate);
  return { rentBase, occupiedCount: active.length, period, ...partnerSplit(serviceRevenue, settings.invoiceTaxRate) };
}

export function yearEndEstimate(monthlyPartnerShare: number, today = new Date()) {
  const month = today.getMonth() + 1;
  const ytd = monthlyPartnerShare * month;
  const remaining = monthlyPartnerShare * (12 - month);
  return { ytd, remaining, fullYear: monthlyPartnerShare * 12 };
}

export function buildingPnL(
  buildingId: string,
  rooms: Room[],
  leases: Lease[],
  bills: Bill[],
  utilities: UtilityBill[],
  expenses: Expense[],
  period: string,
) {
  const roomIds = new Set(rooms.filter((r) => r.buildingId === buildingId).map((r) => r.id));
  const leaseIds = new Set(leases.filter((l) => roomIds.has(l.roomId)).map((l) => l.id));
  const rent = bills
    .filter((b) => leaseIds.has(b.leaseId) && b.period === period && b.status === "已入帳")
    .reduce((s, b) => s + b.amount, 0);
  const rentDue = bills
    .filter((b) => leaseIds.has(b.leaseId) && b.period === period)
    .reduce((s, b) => s + b.amount, 0);
  const utilityIncome = utilities
    .filter((u) => roomIds.has(u.roomId) && u.period === period)
    .reduce((s, u) => s + u.amount, 0);
  const ownerExpenses = expenses
    .filter((e) => e.buildingId === buildingId && e.date.startsWith(period) && e.bearer === "房東負擔")
    .reduce((s, e) => s + e.amount, 0);
  const companyExpenses = expenses
    .filter(
      (e) =>
        e.buildingId === buildingId &&
        e.date.startsWith(period) &&
        (e.bearer === "公司負擔" || e.bearer === "營運費用"),
    )
    .reduce((s, e) => s + e.amount, 0);
  const tenantBorne = expenses
    .filter((e) => e.buildingId === buildingId && e.date.startsWith(period) && e.bearer === "房客負擔")
    .reduce((s, e) => s + e.amount, 0);
  const netCashFlow = rent + utilityIncome - ownerExpenses - companyExpenses;
  return {
    rent,
    rentDue,
    utilityIncome,
    ownerExpenses,
    companyExpenses,
    tenantBorne,
    netCashFlow,
  };
}

export function shareholderPayout(
  shareholderId: string,
  ownership: Ownership[],
  buildings: Building[],
  rooms: Room[],
  leases: Lease[],
  bills: Bill[],
  utilities: UtilityBill[],
  expenses: Expense[],
  settings: Settings,
  period: string,
) {
  const rows = ownership
    .filter((o) => o.shareholderId === shareholderId)
    .map((o) => {
      const building = buildings.find((b) => b.id === o.buildingId)!;
      const pnl = buildingPnL(o.buildingId, rooms, leases, bills, utilities, expenses, period);
      const managementFee = Math.round(pnl.rentDue * settings.managementFeeRate);
      const distributable = pnl.rent + pnl.utilityIncome - pnl.ownerExpenses - managementFee;
      const payout = Math.round(distributable * (o.percent / 100));
      return {
        buildingId: o.buildingId,
        buildingName: building?.name ?? o.buildingId,
        percent: o.percent,
        ...pnl,
        managementFee,
        distributable,
        payout,
      };
    });
  const totalPayout = rows.reduce((s, r) => s + r.payout, 0);
  return { rows, totalPayout };
}

export function sixMonthSeries(
  bills: Bill[],
  utilities: UtilityBill[],
  expenses: Expense[],
  repairs: Repair[],
  endPeriod = periodOf(),
) {
  const periods = Array.from({ length: 6 }, (_, i) => addMonthsPeriod(endPeriod, i - 5));
  return periods.map((period) => {
    const revenue =
      bills.filter((b) => b.period === period && b.status === "已入帳").reduce((s, b) => s + b.amount, 0) +
      utilities.filter((u) => u.period === period).reduce((s, u) => s + u.amount, 0);
    const expense =
      expenses.filter((e) => e.date.startsWith(period)).reduce((s, e) => s + e.amount, 0) +
      repairs
        .filter((r) => r.status === "已完成" && r.completedAt.startsWith(period) && r.actualCost > 0)
        .filter((r) => !expenses.some((e) => e.repairId === r.id))
        .reduce((s, r) => s + r.actualCost, 0);
    return { period, revenue, expense, net: revenue - expense };
  });
}

export function occupancy(rooms: Room[]) {
  const total = rooms.length;
  const rented = rooms.filter((r) => r.status === "已出租").length;
  return { total, rented, rate: total ? rented / total : 0 };
}

export function calcUtilityAmount(kind: "電費" | "水費", usage: number, unitPrice: number, fixed: number, mode: string) {
  if (kind === "水費" && mode === "固定月費") return Math.round(fixed);
  return Math.round(usage * unitPrice);
}

export function settlementRefund(
  deposit: number,
  unpaidRent: number,
  electric: number,
  water: number,
  deductions: { amount: number }[],
) {
  const deduct = deductions.reduce((s, d) => s + d.amount, 0);
  return deposit - unpaidRent - electric - water - deduct;
}

export function partnerManagedBuildings(partner: Partner, buildings: Building[]) {
  return buildings.filter((b) => b.partnerId === partner.id);
}
