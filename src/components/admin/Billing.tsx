"use client";

import { useState } from "react";
import { mutate } from "@/lib/client";
import { copyText, downloadCsv, ntd, periodOf } from "@/lib/format";
import { roomLabel, tenantName } from "@/lib/lookups";
import type { BootstrapPayload, PaymentProof } from "@/lib/types";
import { Badge, Modal, statusTone } from "../ui";

export function Billing({ data, reload }: { data: BootstrapPayload; reload: () => Promise<void> | void }) {
  const period = periodOf();
  const [msg, setMsg] = useState("");
  const [receipt, setReceipt] = useState<string | null>(null);
  const [preview, setPreview] = useState<PaymentProof | null>(null);
  const bills = data.bills.filter((b) => b.period === period);

  const lineText = (billId: string, overdue: boolean) => {
    const bill = data.bills.find((b) => b.id === billId)!;
    const lease = data.leases.find((l) => l.id === bill.leaseId);
    const name = lease ? tenantName(data, lease.tenantId) : "";
    return overdue
      ? `【房管家逾期提醒】${name} 您好，${bill.period} 租金 NT$ ${bill.amount} 已逾期，請儘速完成繳納並上傳轉帳證明。`
      : `【房管家繳費通知】${name} 您好，${bill.period} 租金 NT$ ${bill.amount}，請於 ${bill.dueDate} 前完成轉帳，並至租客入口上傳證明（帳號末五碼）。`;
  };

  return (
    <div>
      <h1 className="page-title">租金帳單與對帳</h1>
      <p className="page-sub">一鍵產生本月缺少帳單、審核繳費證明、列印收據與匯出。</p>
      <div className="toolbar">
        <button
          className="btn"
          onClick={async () => {
            const res = await mutate("generateMissingBills", { period });
            setMsg(`已產生 ${res.created} 筆缺少帳單`);
            await reload();
          }}
        >
          產生本月缺少帳單
        </button>
        <button
          className="btn secondary"
          onClick={() =>
            downloadCsv("rent-bills.csv", [
              ["房間", "帳期", "金額", "到期日", "狀態"],
              ...data.bills.map((b) => [roomLabel(data, b.roomId), b.period, b.amount, b.dueDate, b.status]),
            ])
          }
        >
          匯出 CSV／Excel
        </button>
      </div>
      {msg && <div className="okbox">{msg}</div>}

      <div className="card table-wrap">
        <h3 style={{ marginTop: 0 }}>{period} 各房帳單</h3>
        <table className="data">
          <thead>
            <tr>
              <th>房間</th>
              <th>租客</th>
              <th>金額</th>
              <th>到期日</th>
              <th>狀態</th>
              <th>LINE</th>
              <th>收據</th>
            </tr>
          </thead>
          <tbody>
            {bills.map((b) => {
              const lease = data.leases.find((l) => l.id === b.leaseId);
              return (
                <tr key={b.id}>
                  <td>{roomLabel(data, b.roomId)}</td>
                  <td>{lease ? tenantName(data, lease.tenantId) : "—"}</td>
                  <td>{ntd(b.amount)}</td>
                  <td>{b.dueDate}</td>
                  <td>
                    <Badge tone={statusTone(b.status)}>{b.status}</Badge>
                  </td>
                  <td>
                    <button className="btn ghost" onClick={() => copyText(lineText(b.id, b.status === "逾期"))}>
                      複製提醒
                    </button>
                  </td>
                  <td>
                    <button className="btn ghost" onClick={() => setReceipt(b.id)}>
                      列印收據
                    </button>
                  </td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>

      <div className="card" style={{ marginTop: 14 }}>
        <h3 style={{ marginTop: 0 }}>繳費證明審核佇列</h3>
        {data.proofs.filter((p) => p.status === "待審核").length === 0 && <p className="muted">目前沒有待審核證明</p>}
        {data.proofs
          .filter((p) => p.status === "待審核")
          .map((p) => {
            const bill = data.bills.find((b) => b.id === p.billId);
            return (
              <div key={p.id} className="card" style={{ marginBottom: 8 }}>
                <div className="row" style={{ justifyContent: "space-between" }}>
                  <div>
                    <strong>{bill ? roomLabel(data, bill.roomId) : p.billId}</strong>
                    <div className="muted">
                      末五碼 {p.last5} · {ntd(p.amount)} · {p.submittedAt}
                    </div>
                  </div>
                  <div className="row">
                    <button className="btn secondary" onClick={() => setPreview(p)}>
                      預覽收據
                    </button>
                    <button
                      className="btn"
                      onClick={async () => {
                        const res = await mutate("approveProof", { proofId: p.id });
                        setMsg(`已核對入帳，確認人 ${res.confirmer}，時間 ${res.confirmedAt}`);
                        await reload();
                      }}
                    >
                      核對入帳確認
                    </button>
                  </div>
                </div>
              </div>
            );
          })}
      </div>

      {preview && (
        <Modal title="轉帳證明預覽" onClose={() => setPreview(null)}>
          <p>
            末五碼 {preview.last5} · {ntd(preview.amount)}
          </p>
          {/* eslint-disable-next-line @next/next/no-img-element */}
          {preview.receiptData && <img src={preview.receiptData} alt="收據" style={{ maxWidth: "100%" }} />}
        </Modal>
      )}

      {receipt && (
        <Modal title="租金收據" onClose={() => setReceipt(null)}>
          {(() => {
            const bill = data.bills.find((b) => b.id === receipt)!;
            const lease = data.leases.find((l) => l.id === bill.leaseId);
            return (
              <div>
                <h3>房管家興業有限公司 租金收據</h3>
                <p>房間：{roomLabel(data, bill.roomId)}</p>
                <p>租客：{lease ? tenantName(data, lease.tenantId) : ""}</p>
                <p>帳期：{bill.period}</p>
                <p>金額：{ntd(bill.amount)}</p>
                <p>狀態：{bill.status}</p>
                <p>入帳日：{bill.paidAt || "尚未入帳"}</p>
                <button className="btn" onClick={() => window.print()}>
                  列印／PDF
                </button>
              </div>
            );
          })()}
        </Modal>
      )}
    </div>
  );
}
