"use client";

import { useState } from "react";
import { mutate } from "@/lib/client";
import { ntd } from "@/lib/format";
import { leaseOfRoom, roomLabel } from "@/lib/lookups";
import type { BootstrapPayload, CostBearer, Repair, RepairPriority, RepairStatus } from "@/lib/types";
import { Badge, Field, Modal, statusTone } from "../ui";

export function Repairs({ data, reload }: { data: BootstrapPayload; reload: () => Promise<void> | void }) {
  const [editing, setEditing] = useState<Repair | null>(null);
  const [creating, setCreating] = useState(false);
  const [msg, setMsg] = useState("");

  return (
    <div>
      <h1 className="page-title">報修工單與工班費用</h1>
      <p className="page-sub">可指派工班、記錄報價與實際費用，並標示費用歸屬。完工後自動寫入棟別費用台帳。</p>
      <div className="toolbar">
        <button className="btn" onClick={() => setCreating(true)}>
          建立報修
        </button>
      </div>
      {msg && <div className="okbox">{msg}</div>}
      <div className="card table-wrap">
        <table className="data">
          <thead>
            <tr>
              <th>工單</th>
              <th>房間</th>
              <th>優先</th>
              <th>狀態</th>
              <th>工班</th>
              <th>費用歸屬</th>
              <th>實際費用</th>
              <th></th>
            </tr>
          </thead>
          <tbody>
            {data.repairs.map((r) => (
              <tr key={r.id}>
                <td>
                  <strong>{r.title}</strong>
                  <div className="muted">{r.source}</div>
                </td>
                <td>{roomLabel(data, r.roomId)}</td>
                <td>
                  <Badge tone={r.priority === "高" ? "bad" : "teal"}>{r.priority}</Badge>
                </td>
                <td>
                  <Badge tone={statusTone(r.status)}>{r.status}</Badge>
                </td>
                <td>{data.vendors.find((v) => v.id === r.vendorId)?.name ?? "未指派"}</td>
                <td>{r.costBearer || "—"}</td>
                <td>{r.actualCost ? ntd(r.actualCost) : "—"}</td>
                <td>
                  <button className="btn ghost" onClick={() => setEditing(r)}>
                    處理
                  </button>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      {editing && (
        <RepairEditor
          data={data}
          repair={editing}
          onClose={() => setEditing(null)}
          reload={reload}
          setMsg={setMsg}
        />
      )}
      {creating && <CreateRepair data={data} onClose={() => setCreating(false)} reload={reload} setMsg={setMsg} />}
    </div>
  );
}

function RepairEditor({
  data,
  repair,
  onClose,
  reload,
  setMsg,
}: {
  data: BootstrapPayload;
  repair: Repair;
  onClose: () => void;
  reload: () => Promise<void> | void;
  setMsg: (s: string) => void;
}) {
  const [form, setForm] = useState({
    status: repair.status,
    priority: repair.priority,
    vendorId: repair.vendorId,
    quotedCost: repair.quotedCost,
    actualCost: repair.actualCost,
    costBearer: (repair.costBearer || "房東負擔") as CostBearer,
  });
  return (
    <Modal title={repair.title} onClose={onClose}>
      <p>{repair.description}</p>
      <div className="form-grid">
        <Field label="狀態">
          <select className="input" value={form.status} onChange={(e) => setForm({ ...form, status: e.target.value as RepairStatus })}>
            <option>待處理</option>
            <option>處理中</option>
            <option>已完成</option>
          </select>
        </Field>
        <Field label="優先順序">
          <select className="input" value={form.priority} onChange={(e) => setForm({ ...form, priority: e.target.value as RepairPriority })}>
            <option>一般</option>
            <option>高</option>
          </select>
        </Field>
        <Field label="工班">
          <select className="input" value={form.vendorId} onChange={(e) => setForm({ ...form, vendorId: e.target.value })}>
            <option value="">未指派</option>
            {data.vendors.map((v) => (
              <option key={v.id} value={v.id}>
                {v.name}（{v.specialty}）
              </option>
            ))}
          </select>
        </Field>
        <Field label="費用歸屬">
          <select className="input" value={form.costBearer} onChange={(e) => setForm({ ...form, costBearer: e.target.value as CostBearer })}>
            <option>房東負擔</option>
            <option>房客負擔</option>
            <option>公司負擔</option>
          </select>
        </Field>
        <Field label="報價">
          <input className="input" type="number" value={form.quotedCost} onChange={(e) => setForm({ ...form, quotedCost: Number(e.target.value) })} />
        </Field>
        <Field label="實際費用">
          <input className="input" type="number" value={form.actualCost} onChange={(e) => setForm({ ...form, actualCost: Number(e.target.value) })} />
        </Field>
      </div>
      <button
        className="btn"
        onClick={async () => {
          await mutate("updateRepair", { repairId: repair.id, ...form });
          setMsg(form.status === "已完成" ? "工單已完成，費用已寫入棟別台帳" : "工單已更新");
          onClose();
          await reload();
        }}
      >
        儲存工單
      </button>
    </Modal>
  );
}

function CreateRepair({
  data,
  onClose,
  reload,
  setMsg,
}: {
  data: BootstrapPayload;
  onClose: () => void;
  reload: () => Promise<void> | void;
  setMsg: (s: string) => void;
}) {
  const [form, setForm] = useState({
    roomId: data.rooms[0]?.id ?? "",
    title: "",
    description: "",
    priority: "一般" as RepairPriority,
    costBearer: "房東負擔" as CostBearer,
  });
  return (
    <Modal title="建立報修" onClose={onClose}>
      <div className="form-grid">
        <Field label="房間">
          <select className="input" value={form.roomId} onChange={(e) => setForm({ ...form, roomId: e.target.value })}>
            {data.rooms.map((r) => (
              <option key={r.id} value={r.id}>
                {roomLabel(data, r.id)}
              </option>
            ))}
          </select>
        </Field>
        <Field label="標題">
          <input className="input" value={form.title} onChange={(e) => setForm({ ...form, title: e.target.value })} />
        </Field>
        <Field label="優先">
          <select className="input" value={form.priority} onChange={(e) => setForm({ ...form, priority: e.target.value as RepairPriority })}>
            <option>一般</option>
            <option>高</option>
          </select>
        </Field>
        <Field label="費用歸屬">
          <select className="input" value={form.costBearer} onChange={(e) => setForm({ ...form, costBearer: e.target.value as CostBearer })}>
            <option>房東負擔</option>
            <option>房客負擔</option>
            <option>公司負擔</option>
          </select>
        </Field>
      </div>
      <Field label="說明">
        <textarea className="input" rows={4} value={form.description} onChange={(e) => setForm({ ...form, description: e.target.value })} />
      </Field>
      <button
        className="btn"
        onClick={async () => {
          const lease = leaseOfRoom(data, form.roomId);
          await mutate("createRepair", { ...form, leaseId: lease?.id ?? "", source: "總部建立" });
          setMsg("報修單已建立");
          onClose();
          await reload();
        }}
      >
        建立
      </button>
    </Modal>
  );
}
