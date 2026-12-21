"use client";

import { useMemo, useState } from "react";
import { mutate } from "@/lib/client";
import { ntd } from "@/lib/format";
import { buildingName, partnerName } from "@/lib/lookups";
import type { BootstrapPayload, PaymentCycle, Room, RoomStatus } from "@/lib/types";
import { Badge, Field, Modal, statusTone } from "../ui";

const STATUSES: RoomStatus[] = ["已出租", "空房", "簽約中", "已預訂", "維修中"];
const CYCLES: PaymentCycle[] = ["月繳", "季繳", "半年繳", "年繳"];

export function Properties({ data, reload }: { data: BootstrapPayload; reload: () => Promise<void> | void }) {
  const [buildingId, setBuildingId] = useState("");
  const [partnerId, setPartnerId] = useState("");
  const [status, setStatus] = useState("");
  const [q, setQ] = useState("");
  const [view, setView] = useState<"card" | "table">("card");
  const [editing, setEditing] = useState<Partial<Room> | null>(null);
  const [ownership, setOwnership] = useState<{ shareholderId: string; percent: number }[]>([]);
  const [msg, setMsg] = useState("");

  const rooms = useMemo(() => {
    return data.rooms.filter((r) => {
      if (buildingId && r.buildingId !== buildingId) return false;
      if (partnerId && r.partnerId !== partnerId) return false;
      if (status && r.status !== status) return false;
      const hay = `${buildingName(data, r.buildingId)} ${r.roomNo} ${r.roomType}`.toLowerCase();
      if (q && !hay.includes(q.toLowerCase())) return false;
      return true;
    });
  }, [data, buildingId, partnerId, status, q]);

  const openEdit = (room?: Room) => {
    const target = room ?? {
      buildingId: data.buildings[0]?.id,
      roomNo: "",
      roomType: "套房",
      monthlyRent: 10000,
      paymentCycle: "月繳" as PaymentCycle,
      status: "空房" as RoomStatus,
      partnerId: data.buildings[0]?.partnerId,
    };
    setEditing(target);
    const bid = target.buildingId || "";
    setOwnership(
      data.ownership
        .filter((o) => o.buildingId === bid)
        .map((o) => ({ shareholderId: o.shareholderId, percent: o.percent })),
    );
  };

  return (
    <div>
      <h1 className="page-title">物件與房間管理</h1>
      <p className="page-sub">可依棟別、負責夥伴與出租狀態篩選，並設定房東／股東持股。</p>
      <div className="toolbar">
        <select className="input" value={buildingId} onChange={(e) => setBuildingId(e.target.value)}>
          <option value="">全部棟別</option>
          {data.buildings.map((b) => (
            <option key={b.id} value={b.id}>
              {b.name}
            </option>
          ))}
        </select>
        <select className="input" value={partnerId} onChange={(e) => setPartnerId(e.target.value)}>
          <option value="">全部夥伴</option>
          {data.partners.map((p) => (
            <option key={p.id} value={p.id}>
              {p.name}
            </option>
          ))}
        </select>
        <select className="input" value={status} onChange={(e) => setStatus(e.target.value)}>
          <option value="">全部狀態</option>
          {STATUSES.map((s) => (
            <option key={s}>{s}</option>
          ))}
        </select>
        <input className="input" placeholder="搜尋房號／房型" value={q} onChange={(e) => setQ(e.target.value)} />
        <button className="btn secondary" onClick={() => setView(view === "card" ? "table" : "card")}>
          {view === "card" ? "切換表格" : "切換卡片"}
        </button>
        <button className="btn" onClick={() => openEdit()}>
          新增房間
        </button>
      </div>
      {msg && <div className="okbox">{msg}</div>}

      {view === "card" ? (
        <div className="room-cards">
          {rooms.map((r) => (
            <div className="card" key={r.id}>
              <div className="row" style={{ justifyContent: "space-between" }}>
                <strong>
                  {buildingName(data, r.buildingId)} {r.roomNo}
                </strong>
                <Badge tone={statusTone(r.status)}>{r.status}</Badge>
              </div>
              <p className="muted">
                {r.roomType} · {ntd(r.monthlyRent)} · {r.paymentCycle}
              </p>
              <p className="muted">負責夥伴：{partnerName(data, r.partnerId)}</p>
              <p className="muted">
                持股：
                {data.ownership
                  .filter((o) => o.buildingId === r.buildingId)
                  .map((o) => `${data.shareholders.find((s) => s.id === o.shareholderId)?.name} ${o.percent}%`)
                  .join("、")}
              </p>
              <button className="btn ghost" onClick={() => openEdit(r)}>
                編輯
              </button>
            </div>
          ))}
        </div>
      ) : (
        <div className="card table-wrap">
          <table className="data">
            <thead>
              <tr>
                <th>棟別</th>
                <th>房號</th>
                <th>房型</th>
                <th>月租</th>
                <th>週期</th>
                <th>狀態</th>
                <th>夥伴</th>
                <th></th>
              </tr>
            </thead>
            <tbody>
              {rooms.map((r) => (
                <tr key={r.id}>
                  <td>{buildingName(data, r.buildingId)}</td>
                  <td>{r.roomNo}</td>
                  <td>{r.roomType}</td>
                  <td>{ntd(r.monthlyRent)}</td>
                  <td>{r.paymentCycle}</td>
                  <td>
                    <Badge tone={statusTone(r.status)}>{r.status}</Badge>
                  </td>
                  <td>{partnerName(data, r.partnerId)}</td>
                  <td>
                    <button className="btn ghost" onClick={() => openEdit(r)}>
                      編輯
                    </button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}

      {editing && (
        <Modal title={editing.id ? "編輯房間" : "新增房間"} onClose={() => setEditing(null)}>
          <div className="form-grid">
            <Field label="棟別">
              <select
                className="input"
                value={editing.buildingId}
                onChange={(e) => {
                  const bid = e.target.value;
                  const b = data.buildings.find((x) => x.id === bid);
                  setEditing({ ...editing, buildingId: bid, partnerId: b?.partnerId });
                  setOwnership(data.ownership.filter((o) => o.buildingId === bid).map((o) => ({ shareholderId: o.shareholderId, percent: o.percent })));
                }}
              >
                {data.buildings.map((b) => (
                  <option key={b.id} value={b.id}>
                    {b.name}
                  </option>
                ))}
              </select>
            </Field>
            <Field label="房號">
              <input className="input" value={editing.roomNo ?? ""} onChange={(e) => setEditing({ ...editing, roomNo: e.target.value })} />
            </Field>
            <Field label="房型">
              <input className="input" value={editing.roomType ?? ""} onChange={(e) => setEditing({ ...editing, roomType: e.target.value })} />
            </Field>
            <Field label="月租">
              <input className="input" type="number" value={editing.monthlyRent ?? 0} onChange={(e) => setEditing({ ...editing, monthlyRent: Number(e.target.value) })} />
            </Field>
            <Field label="繳費週期">
              <select className="input" value={editing.paymentCycle} onChange={(e) => setEditing({ ...editing, paymentCycle: e.target.value as PaymentCycle })}>
                {CYCLES.map((c) => (
                  <option key={c}>{c}</option>
                ))}
              </select>
            </Field>
            <Field label="出租狀態">
              <select className="input" value={editing.status} onChange={(e) => setEditing({ ...editing, status: e.target.value as RoomStatus })}>
                {STATUSES.map((s) => (
                  <option key={s}>{s}</option>
                ))}
              </select>
            </Field>
            <Field label="負責夥伴">
              <select className="input" value={editing.partnerId} onChange={(e) => setEditing({ ...editing, partnerId: e.target.value })}>
                {data.partners.map((p) => (
                  <option key={p.id} value={p.id}>
                    {p.name}
                  </option>
                ))}
              </select>
            </Field>
          </div>
          <h4>房東／股東持股配置（總和須為 100%）</h4>
          {ownership.map((o, idx) => (
            <div className="row" key={idx}>
              <select
                className="input"
                value={o.shareholderId}
                onChange={(e) => setOwnership(ownership.map((x, i) => (i === idx ? { ...x, shareholderId: e.target.value } : x)))}
              >
                {data.shareholders.map((s) => (
                  <option key={s.id} value={s.id}>
                    {s.name}
                  </option>
                ))}
              </select>
              <input
                className="input"
                type="number"
                value={o.percent}
                onChange={(e) => setOwnership(ownership.map((x, i) => (i === idx ? { ...x, percent: Number(e.target.value) } : x)))}
              />
              <span>%</span>
            </div>
          ))}
          <div className="row" style={{ marginTop: 8 }}>
            <button
              className="btn secondary"
              onClick={() => setOwnership([...ownership, { shareholderId: data.shareholders[0]?.id ?? "", percent: 0 }])}
            >
              新增股東
            </button>
            <button
              className="btn"
              onClick={async () => {
                try {
                  await mutate("upsertRoom", { ...editing, ownership });
                  setEditing(null);
                  setMsg("房間資料已儲存");
                  await reload();
                } catch (e) {
                  setMsg(e instanceof Error ? e.message : "儲存失敗");
                }
              }}
            >
              儲存
            </button>
          </div>
        </Modal>
      )}
    </div>
  );
}
