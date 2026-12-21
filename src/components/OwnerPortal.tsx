"use client";

import { occupancy, shareholderPayout } from "@/lib/finance";
import { downloadCsv, ntd, periodOf } from "@/lib/format";
import { buildingName, partnerName } from "@/lib/lookups";
import type { BootstrapPayload } from "@/lib/types";
import { Badge, statusTone } from "./ui";

export function OwnerPortal({ data, reload }: { data: BootstrapPayload; reload: () => Promise<void> | void }) {
  const shareholder = data.shareholders[0];
  const period = periodOf();
  const pay = shareholder
    ? shareholderPayout(shareholder.id, data.ownership, data.buildings, data.rooms, data.leases, data.bills, data.utilities, data.expenses, data.settings, period)
    : { rows: [], totalPayout: 0 };
  const occ = occupancy(data.rooms);

  return (
    <div className="workspace">
      <main className="main">
        <h1 className="page-title">房東／股東入口</h1>
        <p className="page-sub">
          {shareholder?.name} 僅能閱覽自己持有的棟別。目前可見 {data.buildings.map((b) => b.name).join("、") || "無"}。
        </p>
        <div className="kpi-grid kpi-4">
          <div className="card kpi">
            <div className="label">持有房間</div>
            <div className="value">{occ.total}</div>
          </div>
          <div className="card kpi">
            <div className="label">出租率</div>
            <div className="value">{(occ.rate * 100).toFixed(0)}%</div>
          </div>
          <div className="card kpi">
            <div className="label">本月應撥付</div>
            <div className="value">{ntd(pay.totalPayout)}</div>
          </div>
          <div className="card kpi">
            <div className="label">待處理報修</div>
            <div className="value">{data.repairs.filter((r) => r.status !== "已完成").length}</div>
          </div>
        </div>

        <div className="card" style={{ marginTop: 14 }}>
          <div className="row" style={{ justifyContent: "space-between" }}>
            <h3 style={{ margin: 0 }}>按棟分潤月報</h3>
            <div className="row">
              <button
                className="btn secondary"
                onClick={() =>
                  downloadCsv("owner-statement.csv", [
                    ["棟別", "持股", "應撥付"],
                    ...pay.rows.map((r) => [r.buildingName, r.percent, r.payout]),
                  ])
                }
              >
                匯出 CSV
              </button>
              <button className="btn ghost" onClick={() => window.print()}>
                列印 PDF
              </button>
            </div>
          </div>
          <table className="data">
            <thead>
              <tr>
                <th>棟別</th>
                <th>持股</th>
                <th>已收租金</th>
                <th>房東費用</th>
                <th>應撥付</th>
              </tr>
            </thead>
            <tbody>
              {pay.rows.map((r) => (
                <tr key={r.buildingId}>
                  <td>{r.buildingName}</td>
                  <td>{r.percent}%</td>
                  <td>{ntd(r.rent)}</td>
                  <td>{ntd(r.ownerExpenses)}</td>
                  <td>{ntd(r.payout)}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>

        <div className="card table-wrap" style={{ marginTop: 14 }}>
          <h3 style={{ marginTop: 0 }}>持有房間</h3>
          <table className="data">
            <thead>
              <tr>
                <th>棟別</th>
                <th>房號</th>
                <th>狀態</th>
                <th>月租</th>
                <th>夥伴</th>
              </tr>
            </thead>
            <tbody>
              {data.rooms.map((r) => (
                <tr key={r.id}>
                  <td>{buildingName(data, r.buildingId)}</td>
                  <td>{r.roomNo}</td>
                  <td>
                    <Badge tone={statusTone(r.status)}>{r.status}</Badge>
                  </td>
                  <td>{ntd(r.monthlyRent)}</td>
                  <td>{partnerName(data, r.partnerId)}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>

        <div className="grid-2" style={{ marginTop: 14 }}>
          <div className="card">
            <h3 style={{ marginTop: 0 }}>報修進度</h3>
            {data.repairs.map((r) => (
              <p key={r.id}>
                {r.title} · {r.status} · {r.costBearer || "未定"}
              </p>
            ))}
          </div>
          <div className="card">
            <h3 style={{ marginTop: 0 }}>棟別公告</h3>
            {data.announcements.map((a) => (
              <div key={a.id} className="notice" style={{ marginBottom: 8 }}>
                <strong>{a.title}</strong>
                <div>{a.body}</div>
              </div>
            ))}
          </div>
        </div>
        <button className="btn secondary no-print" style={{ marginTop: 12 }} onClick={() => reload()}>
          重新整理資料
        </button>
      </main>
    </div>
  );
}
