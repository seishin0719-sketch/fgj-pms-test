"use client";

import { useState } from "react";
import { mutate } from "@/lib/client";
import { copyText, ntd } from "@/lib/format";
import { renewalFlag, roomLabel, tenantName } from "@/lib/lookups";
import type { BootstrapPayload, Lease, LeaseStatus } from "@/lib/types";
import { Badge, Field, Modal, statusTone } from "../ui";

const STATUSES: LeaseStatus[] = ["待確認", "有效", "待租客簽名", "待房東加章", "已解約", "已封存"];
const CHECK_ITEMS = ["大門鑰匙", "冷氣", "熱水器", "洗衣機", "冰箱", "床組", "窗簾", "牆面地板", "衛浴設備"];

export function Leases({ data, reload }: { data: BootstrapPayload; reload: () => Promise<void> | void }) {
  const [status, setStatus] = useState("");
  const [selected, setSelected] = useState<Lease | null>(null);
  const [creating, setCreating] = useState(false);
  const [msg, setMsg] = useState("");
  const [codes, setCodes] = useState<{ access: string; file: string; line: string } | null>(null);
  const leases = data.leases.filter((l) => !status || l.status === status);

  return (
    <div>
      <h1 className="page-title">租約管理、房客審查與點交紀錄</h1>
      <p className="page-sub">六種租約狀態、審查評分、入住／退房錶數，以及 60／30 天續約標記。</p>
      <div className="toolbar">
        <select className="input" value={status} onChange={(e) => setStatus(e.target.value)}>
          <option value="">全部狀態</option>
          {STATUSES.map((s) => (
            <option key={s}>{s}</option>
          ))}
        </select>
        <button className="btn" onClick={() => setCreating(true)}>
          建立租約
        </button>
      </div>
      {msg && <div className="okbox">{msg}</div>}
      <div className="card table-wrap">
        <table className="data">
          <thead>
            <tr>
              <th>租客</th>
              <th>房間</th>
              <th>租期</th>
              <th>月租</th>
              <th>狀態</th>
              <th>續約</th>
              <th></th>
            </tr>
          </thead>
          <tbody>
            {leases.map((l) => {
              const flag = renewalFlag(l.endDate, data.today);
              return (
                <tr key={l.id}>
                  <td>{tenantName(data, l.tenantId)}</td>
                  <td>{roomLabel(data, l.roomId)}</td>
                  <td>
                    {l.startDate} ～ {l.endDate}
                  </td>
                  <td>{ntd(l.monthlyRent)}</td>
                  <td>
                    <Badge tone={statusTone(l.status)}>{l.status}</Badge>
                  </td>
                  <td>{flag ? <Badge tone={flag === "30" ? "bad" : "warn"}>{flag} 天內到期</Badge> : "—"}</td>
                  <td>
                    <button className="btn ghost" onClick={() => setSelected(l)}>
                      詳情
                    </button>
                  </td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>

      {selected && (
        <LeaseDetail
          data={data}
          lease={selected}
          onClose={() => setSelected(null)}
          reload={reload}
          setMsg={setMsg}
          setCodes={setCodes}
        />
      )}
      {creating && <CreateLease data={data} onClose={() => setCreating(false)} reload={reload} setMsg={setMsg} />}
      {codes && (
        <Modal title="租客登入碼與 LINE 入住通知" onClose={() => setCodes(null)}>
          <p>40 碼專屬登入碼：</p>
          <code>{codes.access}</code>
          <p>檔案閱覽碼：{codes.file}</p>
          <textarea className="input" rows={5} readOnly value={codes.line} />
          <button className="btn" onClick={() => copyText(codes.line)}>
            複製 LINE 訊息
          </button>
        </Modal>
      )}
    </div>
  );
}

function LeaseDetail({
  data,
  lease,
  onClose,
  reload,
  setMsg,
  setCodes,
}: {
  data: BootstrapPayload;
  lease: Lease;
  onClose: () => void;
  reload: () => Promise<void> | void;
  setMsg: (s: string) => void;
  setCodes: (v: { access: string; file: string; line: string }) => void;
}) {
  const screening = data.screenings.find((s) => s.leaseId === lease.id);
  const inspections = data.inspections.filter((i) => i.leaseId === lease.id);
  const tenant = data.tenants.find((t) => t.id === lease.tenantId);
  const [form, setForm] = useState({
    occupation: screening?.occupation ?? "",
    company: screening?.company ?? "",
    emergencyName: screening?.emergencyName ?? "",
    emergencyPhone: screening?.emergencyPhone ?? "",
    creditScore: screening?.creditScore ?? 70,
    notes: screening?.notes ?? "",
  });
  const [insp, setInsp] = useState({
    kind: "入住" as "入住" | "退房",
    electricMeter: 0,
    waterMeter: 0,
    photos: [] as string[],
    checklist: CHECK_ITEMS.map((item) => ({ item, ok: true, note: "" })),
  });

  return (
    <Modal title={`${tenantName(data, lease.tenantId)} 租約詳情`} onClose={onClose}>
      <div className="row">
        <Badge tone={statusTone(lease.status)}>{lease.status}</Badge>
        <span>
          {lease.startDate} ～ {lease.endDate}
        </span>
        <span>{ntd(lease.monthlyRent)}</span>
      </div>
      <div className="toolbar" style={{ marginTop: 10 }}>
        <select
          className="input"
          value={lease.status}
          onChange={async (e) => {
            await mutate("updateLeaseStatus", { leaseId: lease.id, status: e.target.value });
            await reload();
          }}
        >
          {STATUSES.map((s) => (
            <option key={s}>{s}</option>
          ))}
        </select>
        <button
          className="btn amber"
          onClick={async () => {
            const res = await mutate("generateCodes", { tenantId: lease.tenantId });
            const room = data.rooms.find((r) => r.id === lease.roomId);
            const building = data.buildings.find((b) => b.id === room?.buildingId);
            const line = `【房管家入住通知】${tenant?.name} 您好，歡迎入住 ${building?.name} ${room?.roomNo}。租期 ${lease.startDate} 至 ${lease.endDate}，月租 NT$ ${lease.monthlyRent}。專屬登入碼：${res.accessCode}。檔案閱覽碼：${res.fileCode}。`;
            setCodes({ access: res.accessCode, file: res.fileCode, line });
            await reload();
          }}
        >
          產生登入碼與 LINE 入住訊息
        </button>
      </div>
      {tenant && (
        <p className="muted">
          目前登入碼：{tenant.accessCode} ／ 檔案碼：{tenant.fileCode}
        </p>
      )}

      <h4>房客審查表</h4>
      <div className="form-grid">
        <Field label="職業">
          <input className="input" value={form.occupation} onChange={(e) => setForm({ ...form, occupation: e.target.value })} />
        </Field>
        <Field label="公司">
          <input className="input" value={form.company} onChange={(e) => setForm({ ...form, company: e.target.value })} />
        </Field>
        <Field label="緊急聯絡人">
          <input className="input" value={form.emergencyName} onChange={(e) => setForm({ ...form, emergencyName: e.target.value })} />
        </Field>
        <Field label="緊急電話">
          <input className="input" value={form.emergencyPhone} onChange={(e) => setForm({ ...form, emergencyPhone: e.target.value })} />
        </Field>
        <Field label="信用／審核評分">
          <input className="input" type="number" value={form.creditScore} onChange={(e) => setForm({ ...form, creditScore: Number(e.target.value) })} />
        </Field>
        <Field label="備註">
          <input className="input" value={form.notes} onChange={(e) => setForm({ ...form, notes: e.target.value })} />
        </Field>
      </div>
      <button
        className="btn secondary"
        onClick={async () => {
          await mutate("saveScreening", { leaseId: lease.id, ...form });
          setMsg("審查表已儲存");
          await reload();
        }}
      >
        儲存審查表
      </button>

      <h4>入住／退房點交與電水錶</h4>
      {inspections.map((i) => (
        <div key={i.id} className="notice" style={{ marginBottom: 8 }}>
          {i.kind} {i.date} · 電錶 {i.electricMeter} · 水錶 {i.waterMeter}
        </div>
      ))}
      <div className="form-grid">
        <Field label="點交類型">
          <select className="input" value={insp.kind} onChange={(e) => setInsp({ ...insp, kind: e.target.value as "入住" | "退房" })}>
            <option>入住</option>
            <option>退房</option>
          </select>
        </Field>
        <Field label="電錶度數">
          <input className="input" type="number" value={insp.electricMeter} onChange={(e) => setInsp({ ...insp, electricMeter: Number(e.target.value) })} />
        </Field>
        <Field label="水錶度數">
          <input className="input" type="number" value={insp.waterMeter} onChange={(e) => setInsp({ ...insp, waterMeter: Number(e.target.value) })} />
        </Field>
        <Field label="照片上傳">
          <input
            className="input"
            type="file"
            accept="image/*"
            onChange={async (e) => {
              const file = e.target.files?.[0];
              if (!file) return;
              const reader = new FileReader();
              reader.onload = () => setInsp({ ...insp, photos: [...insp.photos, String(reader.result)] });
              reader.readAsDataURL(file);
            }}
          />
        </Field>
      </div>
      <div className="stack">
        {insp.checklist.map((c, idx) => (
          <label key={c.item} className="row">
            <input
              type="checkbox"
              checked={c.ok}
              onChange={(e) =>
                setInsp({
                  ...insp,
                  checklist: insp.checklist.map((x, i) => (i === idx ? { ...x, ok: e.target.checked } : x)),
                })
              }
            />
            {c.item}
          </label>
        ))}
      </div>
      <button
        className="btn"
        onClick={async () => {
          await mutate("saveInspection", { leaseId: lease.id, date: data.today, ...insp });
          setMsg("點交紀錄已儲存");
          await reload();
        }}
      >
        儲存點交紀錄
      </button>
    </Modal>
  );
}

function CreateLease({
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
  const vacant = data.rooms.filter((r) => r.status === "空房" || r.status === "已預訂");
  const [form, setForm] = useState({
    roomId: vacant[0]?.id ?? data.rooms[0]?.id,
    tenantName: "",
    tenantPhone: "",
    startDate: data.today,
    endDate: data.today,
    monthlyRent: vacant[0]?.monthlyRent ?? 10000,
    deposit: (vacant[0]?.monthlyRent ?? 10000) * 2,
    occupation: "",
    company: "",
    emergencyName: "",
    emergencyPhone: "",
  });
  return (
    <Modal title="建立租約" onClose={onClose}>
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
        <Field label="租客姓名">
          <input className="input" value={form.tenantName} onChange={(e) => setForm({ ...form, tenantName: e.target.value })} />
        </Field>
        <Field label="電話">
          <input className="input" value={form.tenantPhone} onChange={(e) => setForm({ ...form, tenantPhone: e.target.value })} />
        </Field>
        <Field label="起租日">
          <input className="input" type="date" value={form.startDate} onChange={(e) => setForm({ ...form, startDate: e.target.value })} />
        </Field>
        <Field label="到期日">
          <input className="input" type="date" value={form.endDate} onChange={(e) => setForm({ ...form, endDate: e.target.value })} />
        </Field>
        <Field label="月租">
          <input className="input" type="number" value={form.monthlyRent} onChange={(e) => setForm({ ...form, monthlyRent: Number(e.target.value) })} />
        </Field>
        <Field label="押金">
          <input className="input" type="number" value={form.deposit} onChange={(e) => setForm({ ...form, deposit: Number(e.target.value) })} />
        </Field>
        <Field label="職業">
          <input className="input" value={form.occupation} onChange={(e) => setForm({ ...form, occupation: e.target.value })} />
        </Field>
      </div>
      <button
        className="btn"
        onClick={async () => {
          await mutate("createLease", form);
          setMsg("租約已建立");
          onClose();
          await reload();
        }}
      >
        建立
      </button>
    </Modal>
  );
}
