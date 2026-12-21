"use client";

import { buildingPnL, partnerServiceRevenue, shareholderPayout, yearEndEstimate } from "@/lib/finance";
import { downloadCsv, ntd, ntdExact, periodOf } from "@/lib/format";
import type { BootstrapPayload, Session } from "@/lib/types";

export function Finance({ data, session }: { data: BootstrapPayload; session: Session }) {
  const period = periodOf();
  const partners = session.role === "partner" ? data.partners.filter((p) => p.id === session.partnerId) : data.partners;
  const rent = data.bills.filter((b) => b.period === period && b.status === "已入帳").reduce((s, b) => s + b.amount, 0);
  const util = data.utilities.filter((u) => u.period === period).reduce((s, u) => s + u.amount, 0);
  const expense = data.expenses.filter((e) => e.date.startsWith(period)).reduce((s, e) => s + e.amount, 0);
  const net = rent + util - expense;

  return (
    <div>
      <h1 className="page-title">夥伴拆帳與股東分潤財務中心</h1>
      <p className="page-sub">租金＋水電 − 修繕與營運費用＝淨現金流；夥伴制先扣 5% 發票再將 95% 對半拆帳。</p>
      <div className="kpi-grid kpi-4">
        <div className="card kpi">
          <div className="label">本月已入帳租金</div>
          <div className="value">{ntd(rent)}</div>
        </div>
        <div className="card kpi">
          <div className="label">本月水電</div>
          <div className="value">{ntd(util)}</div>
        </div>
        <div className="card kpi">
          <div className="label">本月費用</div>
          <div className="value">{ntd(expense)}</div>
        </div>
        <div className="card kpi">
          <div className="label">淨現金流</div>
          <div className="value">{ntd(net)}</div>
        </div>
      </div>

      <div className="card" style={{ marginTop: 14 }}>
        <h3 style={{ marginTop: 0 }}>房管家夥伴制拆帳計算器</h3>
        <p className="muted">管理服務收入 × 代管費率後，扣除 5% 發票稅，剩餘 95% 由公司與夥伴各半。</p>
        {partners.map((p) => {
          const split = partnerServiceRevenue(p.id, data.rooms, data.leases, data.settings, period);
          const year = yearEndEstimate(split.partnerShare);
          return (
            <div key={p.id} className="card" style={{ marginBottom: 10 }}>
              <strong>{p.name}</strong>
              <p className="muted">
                管理中有效租約 {split.occupiedCount} 戶，月租合計 {ntd(split.rentBase)}，服務收入 {ntd(split.serviceRevenue)}
              </p>
              <div className="grid-3">
                <div>發票稅 5%：{ntdExact(split.invoiceTax)}</div>
                <div>稅後 95%：{ntdExact(split.afterTax)}</div>
                <div>公司 50%：{ntdExact(split.companyShare)}</div>
                <div>夥伴 50%：{ntdExact(split.partnerShare)}</div>
                <div>今年累計估算：{ntdExact(year.ytd)}</div>
                <div>年底分潤估算：{ntdExact(year.fullYear)}</div>
              </div>
            </div>
          );
        })}
      </div>

      <div className="card" style={{ marginTop: 14 }}>
        <div className="row" style={{ justifyContent: "space-between" }}>
          <h3 style={{ margin: 0 }}>房東／股東按棟分潤月報</h3>
          <button
            className="btn secondary"
            onClick={() => {
              const rows: (string | number)[][] = [["股東", "棟別", "持股%", "應撥付"]];
              for (const s of data.shareholders) {
                const pay = shareholderPayout(s.id, data.ownership, data.buildings, data.rooms, data.leases, data.bills, data.utilities, data.expenses, data.settings, period);
                for (const r of pay.rows) rows.push([s.name, r.buildingName, r.percent, r.payout]);
              }
              downloadCsv("shareholder-payout.csv", rows);
            }}
          >
            匯出 CSV／Excel
          </button>
        </div>
        {data.shareholders.map((s) => {
          const pay = shareholderPayout(s.id, data.ownership, data.buildings, data.rooms, data.leases, data.bills, data.utilities, data.expenses, data.settings, period);
          return (
            <div key={s.id} className="card" style={{ marginTop: 10 }}>
              <div className="row" style={{ justifyContent: "space-between" }}>
                <strong>
                  {s.name} 本月合計 {ntd(pay.totalPayout)}
                </strong>
                <button className="btn ghost" onClick={() => window.print()}>
                  列印月報 PDF
                </button>
              </div>
              <table className="data">
                <thead>
                  <tr>
                    <th>棟別</th>
                    <th>持股</th>
                    <th>已收租金</th>
                    <th>水電</th>
                    <th>房東負擔費用</th>
                    <th>代管費</th>
                    <th>可分配</th>
                    <th>應撥付</th>
                  </tr>
                </thead>
                <tbody>
                  {pay.rows.map((r) => (
                    <tr key={r.buildingId}>
                      <td>{r.buildingName}</td>
                      <td>{r.percent}%</td>
                      <td>{ntd(r.rent)}</td>
                      <td>{ntd(r.utilityIncome)}</td>
                      <td>{ntd(r.ownerExpenses)}</td>
                      <td>{ntd(r.managementFee)}</td>
                      <td>{ntd(r.distributable)}</td>
                      <td>{ntd(r.payout)}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          );
        })}
      </div>

      <div className="card" style={{ marginTop: 14 }}>
        <h3 style={{ marginTop: 0 }}>棟別損益</h3>
        {data.buildings.map((b) => {
          const pnl = buildingPnL(b.id, data.rooms, data.leases, data.bills, data.utilities, data.expenses, period);
          return (
            <p key={b.id}>
              {b.name}：租金 {ntd(pnl.rent)} ＋ 水電 {ntd(pnl.utilityIncome)} − 房東費用 {ntd(pnl.ownerExpenses)} − 公司／營運 {ntd(pnl.companyExpenses)} ＝{" "}
              {ntd(pnl.netCashFlow)}
            </p>
          );
        })}
      </div>
    </div>
  );
}
