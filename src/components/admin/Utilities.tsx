"use client";

import { useState } from "react";
import { mutate } from "@/lib/client";
import { copyText, ntd, periodOf } from "@/lib/format";
import { leaseOfRoom, roomLabel } from "@/lib/lookups";
import type { BootstrapPayload } from "@/lib/types";
import { Badge, Field } from "../ui";

export function Utilities({ data, reload }: { data: BootstrapPayload; reload: () => Promise<void> | void }) {
  const occupied = data.rooms.filter((r) => leaseOfRoom(data, r.id));
  const [roomId, setRoomId] = useState(occupied[0]?.id ?? "");
  const lease = leaseOfRoom(data, roomId);
  const lastE = data.utilities.filter((u) => u.roomId === roomId && u.kind === "電費").at(-1);
  const lastW = data.utilities.filter((u) => u.roomId === roomId && u.kind === "水費").at(-1);
  const [ePrev, setEPrev] = useState(lastE?.currentReading ?? 0);
  const [eCur, setECur] = useState((lastE?.currentReading ?? 0) + 90);
  const [eRate, setERate] = useState(lease?.electricRate ?? 2.6);
  const [wPrev, setWPrev] = useState(lastW?.currentReading ?? 0);
  const [wCur, setWCur] = useState((lastW?.currentReading ?? 0) + 7);
  const [wRate, setWRate] = useState(lease?.waterUnitPrice ?? 12);
  const [msg, setMsg] = useState("");
  const [warn, setWarn] = useState("");
  const cap = data.settings.taipowerCap;

  const submitElectric = async (force = false) => {
    if (!lease) return;
    try {
      const res = await mutate("createUtility", {
        roomId,
        leaseId: lease.id,
        period: periodOf(),
        kind: "電費",
        prevReading: ePrev,
        currentReading: eCur,
        unitPrice: eRate,
        force,
      });
      setWarn("");
      setMsg(`電費帳單已開立，金額 ${ntd(res.amount)}${res.overCap ? "（已標示超上限）" : ""}`);
      await reload();
    } catch (e) {
      const err = e as Error & { warning?: boolean };
      if (err.warning) setWarn(err.message);
      else setMsg(err.message);
    }
  };

  return (
    <div>
      <h1 className="page-title">水電費管理</h1>
      <p className="page-sub">電費含台電當期每度平均電價上限防呆；水費支援固定月費或依錶計費。</p>
      <div className="notice">目前設定之台電當期每度平均電價上限：NT$ {cap}／度。超過將跳出警示，需再次確認才可開立。</div>
      {warn && (
        <div className="notice" style={{ marginTop: 8 }}>
          {warn}
          <button className="btn amber" style={{ marginLeft: 8 }} onClick={() => submitElectric(true)}>
            仍要開立
          </button>
        </div>
      )}
      {msg && <div className="okbox" style={{ marginTop: 8 }}>{msg}</div>}

      <div className="card stack" style={{ marginTop: 14 }}>
        <Field label="房間">
          <select
            className="input"
            value={roomId}
            onChange={(e) => {
              const id = e.target.value;
              setRoomId(id);
              const l = leaseOfRoom(data, id);
              const le = data.utilities.filter((u) => u.roomId === id && u.kind === "電費").at(-1);
              const lw = data.utilities.filter((u) => u.roomId === id && u.kind === "水費").at(-1);
              setEPrev(le?.currentReading ?? 0);
              setECur((le?.currentReading ?? 0) + 90);
              setERate(l?.electricRate ?? 2.6);
              setWPrev(lw?.currentReading ?? 0);
              setWCur((lw?.currentReading ?? 0) + 7);
              setWRate(l?.waterUnitPrice ?? 12);
            }}
          >
            {occupied.map((r) => (
              <option key={r.id} value={r.id}>
                {roomLabel(data, r.id)}
              </option>
            ))}
          </select>
        </Field>
        {lease && (
          <p className="muted">
            水費規則：{lease.waterMode}
            {lease.waterMode === "固定月費" ? ` NT$ ${lease.waterFixed}` : ` 每度 NT$ ${lease.waterUnitPrice}`}
          </p>
        )}
        <div className="grid-2">
          <div className="stack">
            <h3>電費抄錶</h3>
            <Field label="上期度數">
              <input className="input" type="number" value={ePrev} onChange={(e) => setEPrev(Number(e.target.value))} />
            </Field>
            <Field label="本期度數">
              <input className="input" type="number" value={eCur} onChange={(e) => setECur(Number(e.target.value))} />
            </Field>
            <Field label="每度單價">
              <input className="input" type="number" step="0.01" value={eRate} onChange={(e) => setERate(Number(e.target.value))} />
            </Field>
            {eRate > cap && <div className="notice">警示：單價已超過台電當期平均電價上限 {cap} 元。</div>}
            <div className="muted">
              用電 {Math.max(0, eCur - ePrev)} 度 · 預估 {ntd(Math.max(0, eCur - ePrev) * eRate)}
            </div>
            <button className="btn" onClick={() => submitElectric(false)}>
              開立電費帳單
            </button>
          </div>
          <div className="stack">
            <h3>水費</h3>
            {lease?.waterMode === "固定月費" ? (
              <>
                <p>本房採固定月費 {ntd(lease.waterFixed)}</p>
                <button
                  className="btn"
                  onClick={async () => {
                    if (!lease) return;
                    const res = await mutate("createUtility", {
                      roomId,
                      leaseId: lease.id,
                      period: periodOf(),
                      kind: "水費",
                      waterMode: "固定月費",
                      fixedAmount: lease.waterFixed,
                    });
                    setMsg(`水費帳單已開立，金額 ${ntd(res.amount)}`);
                    await reload();
                  }}
                >
                  開立固定水費
                </button>
              </>
            ) : (
              <>
                <Field label="上期水錶">
                  <input className="input" type="number" value={wPrev} onChange={(e) => setWPrev(Number(e.target.value))} />
                </Field>
                <Field label="本期水錶">
                  <input className="input" type="number" value={wCur} onChange={(e) => setWCur(Number(e.target.value))} />
                </Field>
                <Field label="每度水價">
                  <input className="input" type="number" value={wRate} onChange={(e) => setWRate(Number(e.target.value))} />
                </Field>
                <button
                  className="btn"
                  onClick={async () => {
                    if (!lease) return;
                    const res = await mutate("createUtility", {
                      roomId,
                      leaseId: lease.id,
                      period: periodOf(),
                      kind: "水費",
                      prevReading: wPrev,
                      currentReading: wCur,
                      unitPrice: wRate,
                      waterMode: "依錶計費",
                    });
                    setMsg(`水費帳單已開立，金額 ${ntd(res.amount)}`);
                    await reload();
                  }}
                >
                  開立水費帳單
                </button>
              </>
            )}
          </div>
        </div>
        {lease && (
          <button
            className="btn secondary"
            onClick={() => {
              const tenant = data.tenants.find((t) => t.id === lease.tenantId);
              const eAmt = Math.round(Math.max(0, eCur - ePrev) * eRate);
              const wAmt = lease.waterMode === "固定月費" ? lease.waterFixed : Math.round(Math.max(0, wCur - wPrev) * wRate);
              copyText(
                `【房管家水電通知】${tenant?.name} 您好，${periodOf()} 電費 NT$ ${eAmt}、水費 NT$ ${wAmt}，合計 NT$ ${eAmt + wAmt}。`,
              );
              setMsg("已複製 LINE 水電通知");
            }}
          >
            複製 LINE 水電通知
          </button>
        )}
      </div>

      <div className="card table-wrap" style={{ marginTop: 14 }}>
        <table className="data">
          <thead>
            <tr>
              <th>房間</th>
              <th>帳期</th>
              <th>項目</th>
              <th>上期</th>
              <th>本期</th>
              <th>用量</th>
              <th>單價</th>
              <th>金額</th>
              <th>上限</th>
            </tr>
          </thead>
          <tbody>
            {data.utilities
              .slice()
              .reverse()
              .slice(0, 40)
              .map((u) => (
                <tr key={u.id}>
                  <td>{roomLabel(data, u.roomId)}</td>
                  <td>{u.period}</td>
                  <td>{u.kind}</td>
                  <td>{u.prevReading}</td>
                  <td>{u.currentReading}</td>
                  <td>{u.usage}</td>
                  <td>{u.unitPrice}</td>
                  <td>{ntd(u.amount)}</td>
                  <td>{u.overCap ? <Badge tone="bad">超上限</Badge> : u.kind === "電費" ? <Badge tone="ok">合規</Badge> : "—"}</td>
                </tr>
              ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}
