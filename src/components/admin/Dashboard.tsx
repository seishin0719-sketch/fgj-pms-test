"use client";

import { occupancy, sixMonthSeries } from "@/lib/finance";
import { downloadCsv, ntd, periodOf } from "@/lib/format";
import { renewalFlag, roomLabel, tenantName } from "@/lib/lookups";
import type { BootstrapPayload } from "@/lib/types";
import { Badge, statusTone } from "../ui";

export function Dashboard({ data }: { data: BootstrapPayload }) {
  const occ = occupancy(data.rooms);
  const period = periodOf();
  const monthBills = data.bills.filter((b) => b.period === period);
  const received = monthBills.filter((b) => b.status === "已入帳").reduce((s, b) => s + b.amount, 0);
  const due = monthBills.reduce((s, b) => s + b.amount, 0);
  const pendingProofs = data.proofs.filter((p) => p.status === "待審核").length;
  const openRepairs = data.repairs.filter((r) => r.status !== "已完成").length;
  const renewals = data.leases.filter((l) => l.status === "有效" && renewalFlag(l.endDate, data.today));
  const series = sixMonthSeries(data.bills, data.utilities, data.expenses, data.repairs, period);
  const max = Math.max(...series.map((s) => Math.max(s.revenue, s.expense, Math.abs(s.net))), 1);

  const todos = [
    ...data.proofs.filter((p) => p.status === "待審核").map((p) => `待審核繳費證明：末五碼 ${p.last5} / ${ntd(p.amount)}`),
    ...data.repairs.filter((r) => r.status !== "已完成").map((r) => `報修 ${r.title}（${roomLabel(data, r.roomId)}）`),
    ...renewals.map((l) => `續約提醒：${tenantName(data, l.tenantId)} 將於 ${l.endDate} 到期`),
    ...data.bills.filter((b) => b.status === "逾期").map((b) => `逾期帳單 ${roomLabel(data, b.roomId)} ${b.period}`),
  ];

  return (
    <div>
      <h1 className="page-title">管理總覽</h1>
      <p className="page-sub">高雄三棟物件即時營運指標，資料寫入本機資料庫並於重新整理後保留。</p>
      <div className="kpi-grid">
        <div className="card kpi">
          <div className="label">管理總間數與出租率</div>
          <div className="value">
            {occ.rented}/{occ.total}
          </div>
          <div className="hint">出租率 {(occ.rate * 100).toFixed(1)}%</div>
        </div>
        <div className="card kpi">
          <div className="label">本月實收 vs 應收</div>
          <div className="value">{ntd(received)}</div>
          <div className="hint">應收 {ntd(due)}</div>
        </div>
        <div className="card kpi">
          <div className="label">待審核繳費證明</div>
          <div className="value">{pendingProofs}</div>
          <div className="hint">需核對入帳</div>
        </div>
        <div className="card kpi">
          <div className="label">待處理報修</div>
          <div className="value">{openRepairs}</div>
          <div className="hint">含處理中工單</div>
        </div>
        <div className="card kpi">
          <div className="label">60 天內到期續約</div>
          <div className="value">{renewals.length}</div>
          <div className="hint">含 30 天急件</div>
        </div>
      </div>

      <div className="grid-2" style={{ marginTop: 14 }}>
        <div className="card">
          <div className="row" style={{ justifyContent: "space-between" }}>
            <h3 style={{ margin: 0 }}>近六個月營收、費用與淨利</h3>
            <button
              className="btn secondary"
              onClick={() =>
                downloadCsv("fangguanjia-dashboard.csv", [
                  ["期間", "營收", "費用", "淨利"],
                  ...series.map((s) => [s.period, s.revenue, s.expense, s.net]),
                ])
              }
            >
              匯出 CSV／Excel
            </button>
          </div>
          <div className="chart">
            {series.map((s) => (
              <div className="col" key={s.period}>
                <div className="bars">
                  <div className="bar rev" style={{ height: `${(s.revenue / max) * 140}px` }} title={`營收 ${s.revenue}`} />
                  <div className="bar exp" style={{ height: `${(s.expense / max) * 140}px` }} title={`費用 ${s.expense}`} />
                  <div className="bar net" style={{ height: `${(Math.max(s.net, 0) / max) * 140}px` }} title={`淨利 ${s.net}`} />
                </div>
                <small>{s.period.slice(5)}月</small>
              </div>
            ))}
          </div>
          <div className="row" style={{ fontSize: 12 }}>
            <span style={{ color: "#0f5c5c", fontWeight: 700 }}>■ 營收</span>
            <span style={{ color: "#c9852a", fontWeight: 700 }}>■ 費用</span>
            <span style={{ color: "#64748b", fontWeight: 700 }}>■ 淨利</span>
          </div>
        </div>
        <div className="card">
          <h3 style={{ marginTop: 0 }}>緊急待辦</h3>
          <div className="stack">
            {todos.length === 0 && <div className="muted">目前沒有緊急事項</div>}
            {todos.slice(0, 8).map((t) => (
              <div key={t} className="notice">
                {t}
              </div>
            ))}
          </div>
        </div>
      </div>

      <div className="card" style={{ marginTop: 14 }}>
        <h3 style={{ marginTop: 0 }}>續約提醒清單</h3>
        <div className="table-wrap">
          <table className="data">
            <thead>
              <tr>
                <th>租客</th>
                <th>房間</th>
                <th>到期日</th>
                <th>標記</th>
              </tr>
            </thead>
            <tbody>
              {renewals.map((l) => (
                <tr key={l.id}>
                  <td>{tenantName(data, l.tenantId)}</td>
                  <td>{roomLabel(data, l.roomId)}</td>
                  <td>{l.endDate}</td>
                  <td>
                    <Badge tone={renewalFlag(l.endDate, data.today) === "30" ? "bad" : "warn"}>
                      {renewalFlag(l.endDate, data.today)} 天內到期
                    </Badge>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
        <div className="row" style={{ marginTop: 10 }}>
          {data.rooms.slice(0, 6).map((r) => (
            <Badge key={r.id} tone={statusTone(r.status)}>
              {r.roomNo} {r.status}
            </Badge>
          ))}
        </div>
      </div>
    </div>
  );
}
