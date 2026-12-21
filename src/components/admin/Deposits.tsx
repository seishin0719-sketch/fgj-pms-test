"use client";

import { useMemo, useState } from "react";
import { mutate } from "@/lib/client";
import { ntd } from "@/lib/format";
import { settlementRefund } from "@/lib/finance";
import { roomLabel, tenantName } from "@/lib/lookups";
import type { BootstrapPayload } from "@/lib/types";
import { Badge, Field, statusTone } from "../ui";

export function Deposits({ data, reload }: { data: BootstrapPayload; reload: () => Promise<void> | void }) {
  const [leaseId, setLeaseId] = useState(data.leases[0]?.id ?? "");
  const lease = data.leases.find((l) => l.id === leaseId);
  const deposit = data.deposits.find((d) => d.leaseId === leaseId);
  const unpaid = data.bills.filter((b) => b.leaseId === leaseId && b.status !== "已入帳").reduce((s, b) => s + b.amount, 0);
  const lastE = data.utilities.filter((u) => u.leaseId === leaseId && u.kind === "電費").at(-1);
  const lastW = data.utilities.filter((u) => u.leaseId === leaseId && u.kind === "水費").at(-1);
  const [electric, setElectric] = useState(lastE?.amount ?? 0);
  const [water, setWater] = useState(lastW?.amount ?? 0);
  const [items, setItems] = useState([{ name: "牆面修補", amount: 0 }]);
  const [msg, setMsg] = useState("");
  const refund = useMemo(
    () => settlementRefund(deposit?.amount ?? lease?.deposit ?? 0, unpaid, electric, water, items),
    [deposit, lease, unpaid, electric, water, items],
  );

  return (
    <div>
      <h1 className="page-title">押金台帳與退租結算</h1>
      <p className="page-sub">每筆租約獨立押金狀態，並以試算器計算應退押金。</p>
      {msg && <div className="okbox">{msg}</div>}
      <div className="card table-wrap">
        <table className="data">
          <thead>
            <tr>
              <th>租客</th>
              <th>房間</th>
              <th>押金</th>
              <th>狀態</th>
              <th>收訖日</th>
            </tr>
          </thead>
          <tbody>
            {data.deposits.map((d) => {
              const l = data.leases.find((x) => x.id === d.leaseId);
              return (
                <tr key={d.id}>
                  <td>{l ? tenantName(data, l.tenantId) : d.leaseId}</td>
                  <td>{l ? roomLabel(data, l.roomId) : "—"}</td>
                  <td>{ntd(d.amount)}</td>
                  <td>
                    <Badge tone={statusTone(d.status)}>{d.status}</Badge>
                  </td>
                  <td>{d.receivedAt}</td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>

      <div className="card stack" style={{ marginTop: 14 }}>
        <h3 style={{ margin: 0 }}>退租結算試算</h3>
        <Field label="租約">
          <select
            className="input"
            value={leaseId}
            onChange={(e) => {
              const id = e.target.value;
              setLeaseId(id);
              const eBill = data.utilities.filter((u) => u.leaseId === id && u.kind === "電費").at(-1);
              const wBill = data.utilities.filter((u) => u.leaseId === id && u.kind === "水費").at(-1);
              setElectric(eBill?.amount ?? 0);
              setWater(wBill?.amount ?? 0);
            }}
          >
            {data.leases.map((l) => (
              <option key={l.id} value={l.id}>
                {tenantName(data, l.tenantId)} · {roomLabel(data, l.roomId)}
              </option>
            ))}
          </select>
        </Field>
        <div className="grid-3">
          <div className="card kpi">
            <div className="label">保管押金</div>
            <div className="value">{ntd(deposit?.amount ?? 0)}</div>
          </div>
          <div className="card kpi">
            <div className="label">未繳租金</div>
            <div className="value">{ntd(unpaid)}</div>
          </div>
          <div className="card kpi">
            <div className="label">應退押金</div>
            <div className="value">{ntd(refund)}</div>
          </div>
        </div>
        <div className="form-grid">
          <Field label="末期電費">
            <input className="input" type="number" value={electric} onChange={(e) => setElectric(Number(e.target.value))} />
          </Field>
          <Field label="末期水費">
            <input className="input" type="number" value={water} onChange={(e) => setWater(Number(e.target.value))} />
          </Field>
        </div>
        <h4>修繕扣款明細</h4>
        {items.map((it, idx) => (
          <div className="row" key={idx}>
            <input className="input" value={it.name} onChange={(e) => setItems(items.map((x, i) => (i === idx ? { ...x, name: e.target.value } : x)))} />
            <input
              className="input"
              type="number"
              value={it.amount}
              onChange={(e) => setItems(items.map((x, i) => (i === idx ? { ...x, amount: Number(e.target.value) } : x)))}
            />
          </div>
        ))}
        <button className="btn secondary" onClick={() => setItems([...items, { name: "其他扣款", amount: 0 }])}>
          新增扣款項目
        </button>
        <div className="row">
          <button
            className="btn"
            onClick={async () => {
              const res = await mutate("saveSettlement", {
                leaseId,
                depositAmount: deposit?.amount ?? 0,
                unpaidRent: unpaid,
                electricCharge: electric,
                waterCharge: water,
                deductions: items,
              });
              setMsg(`結算單已產生，應退 ${ntd(res.refund)}`);
              await reload();
            }}
          >
            產生結算單
          </button>
          <button className="btn secondary" onClick={() => window.print()}>
            列印結算單
          </button>
          <button
            className="btn amber"
            onClick={async () => {
              await mutate("markDepositReturned", { leaseId });
              setMsg("押金已標記為已退還");
              await reload();
            }}
          >
            標記已退還
          </button>
        </div>
        {data.settlements.filter((s) => s.leaseId === leaseId).map((s) => (
          <div key={s.id} className="notice">
            {s.createdAt} 結算：押金 {ntd(s.depositAmount)} − 欠租 {ntd(s.unpaidRent)} − 電 {ntd(s.electricCharge)} − 水 {ntd(s.waterCharge)} − 扣款{" "}
            {ntd(s.deductions.reduce((a, b) => a + b.amount, 0))} ＝ 應退 {ntd(s.refundAmount)}
          </div>
        ))}
      </div>
    </div>
  );
}
