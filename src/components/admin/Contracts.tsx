"use client";

import { useState } from "react";
import { mutate } from "@/lib/client";
import { roomLabel, tenantName } from "@/lib/lookups";
import type { BootstrapPayload, Contract } from "@/lib/types";
import { SignaturePad } from "../SignaturePad";
import { Badge, Field, Modal, statusTone } from "../ui";

const COMPLIANCE = [
  "已提供房客至少三日合約審閱期",
  "租金、押金與繳費週期已載明",
  "電費每度不超過台電當期平均電價",
  "修繕責任與提前終止條件已揭露",
  "禁止記載事項已排除",
];

export function Contracts({ data, reload }: { data: BootstrapPayload; reload: () => Promise<void> | void }) {
  const [buildingId, setBuildingId] = useState(data.buildings[0]?.id ?? "");
  const building = data.buildings.find((b) => b.id === buildingId);
  const [template, setTemplate] = useState(building?.contractTemplate ?? "");
  const [creating, setCreating] = useState(false);
  const [preview, setPreview] = useState<Contract | null>(null);
  const [msg, setMsg] = useState("");

  return (
    <div>
      <h1 className="page-title">電子合約中心</h1>
      <p className="page-sub">棟別範本、三日審閱期強制勾選、租賃專法檢核、手寫簽名與公司加章。</p>
      {msg && <div className="okbox">{msg}</div>}
      <div className="card stack">
        <h3 style={{ margin: 0 }}>棟別合約範本</h3>
        <select
          className="input"
          value={buildingId}
          onChange={(e) => {
            setBuildingId(e.target.value);
            setTemplate(data.buildings.find((b) => b.id === e.target.value)?.contractTemplate ?? "");
          }}
        >
          {data.buildings.map((b) => (
            <option key={b.id} value={b.id}>
              {b.name}
            </option>
          ))}
        </select>
        <textarea className="input" rows={8} value={template} onChange={(e) => setTemplate(e.target.value)} />
        <button
          className="btn secondary"
          onClick={async () => {
            await mutate("saveTemplate", { buildingId, template });
            setMsg("範本已更新");
            await reload();
          }}
        >
          儲存範本
        </button>
      </div>

      <div className="toolbar" style={{ marginTop: 14 }}>
        <button className="btn" onClick={() => setCreating(true)}>
          建立合約
        </button>
      </div>
      <div className="card table-wrap">
        <table className="data">
          <thead>
            <tr>
              <th>合約</th>
              <th>租客</th>
              <th>房間</th>
              <th>狀態</th>
              <th></th>
            </tr>
          </thead>
          <tbody>
            {data.contracts.map((c) => {
              const lease = data.leases.find((l) => l.id === c.leaseId);
              return (
                <tr key={c.id}>
                  <td>{c.title}</td>
                  <td>{lease ? tenantName(data, lease.tenantId) : "—"}</td>
                  <td>{lease ? roomLabel(data, lease.roomId) : "—"}</td>
                  <td>
                    <Badge tone={statusTone(c.status)}>{c.status}</Badge>
                  </td>
                  <td>
                    <button className="btn ghost" onClick={() => setPreview(c)}>
                      簽署預覽
                    </button>
                  </td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>

      {creating && (
        <CreateContract
          data={data}
          onClose={() => setCreating(false)}
          reload={reload}
          setMsg={setMsg}
        />
      )}
      {preview && <SignPreview data={data} contract={preview} onClose={() => setPreview(null)} reload={reload} setMsg={setMsg} />}
    </div>
  );
}

function CreateContract({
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
  const [leaseId, setLeaseId] = useState(data.leases[0]?.id ?? "");
  const lease = data.leases.find((l) => l.id === leaseId);
  const room = data.rooms.find((r) => r.id === lease?.roomId);
  const building = data.buildings.find((b) => b.id === room?.buildingId);
  const [reviewAck, setReviewAck] = useState(false);
  const [checks, setChecks] = useState(COMPLIANCE.map((item) => ({ item, ok: true })));
  const [error, setError] = useState("");

  return (
    <Modal title="建立電子合約" onClose={onClose}>
      <Field label="租約">
        <select className="input" value={leaseId} onChange={(e) => setLeaseId(e.target.value)}>
          {data.leases.map((l) => (
            <option key={l.id} value={l.id}>
              {tenantName(data, l.tenantId)} · {roomLabel(data, l.roomId)}
            </option>
          ))}
        </select>
      </Field>
      <label className="row" style={{ margin: "12px 0" }}>
        <input type="checkbox" checked={reviewAck} onChange={(e) => setReviewAck(e.target.checked)} />
        已提供房客至少三日合約審閱期（必勾）
      </label>
      <h4>租賃住宅市場發展及管理條例／租賃專法檢核</h4>
      {checks.map((c, idx) => (
        <label key={c.item} className="row">
          <input
            type="checkbox"
            checked={c.ok}
            onChange={(e) => setChecks(checks.map((x, i) => (i === idx ? { ...x, ok: e.target.checked } : x)))}
          />
          {c.item}
        </label>
      ))}
      {error && <div className="notice">{error}</div>}
      <button
        className="btn"
        onClick={async () => {
          try {
            await mutate("createContract", {
              leaseId,
              buildingId: building?.id,
              title: `${room?.roomNo ?? ""} 住宅租賃契約`,
              body: building?.contractTemplate ?? "",
              reviewAck,
              compliance: checks,
            });
            setMsg("合約已建立，待租客簽名");
            onClose();
            await reload();
          } catch (e) {
            setError(e instanceof Error ? e.message : "建立失敗");
          }
        }}
      >
        建立合約
      </button>
    </Modal>
  );
}

function SignPreview({
  data,
  contract,
  onClose,
  reload,
  setMsg,
}: {
  data: BootstrapPayload;
  contract: Contract;
  onClose: () => void;
  reload: () => Promise<void> | void;
  setMsg: (s: string) => void;
}) {
  const [sig, setSig] = useState(contract.tenantSignature);
  const lease = data.leases.find((l) => l.id === contract.leaseId);
  return (
    <Modal title="合約簽署預覽" onClose={onClose}>
      <div id="print-contract">
        <h3>{contract.title}</h3>
        <pre style={{ whiteSpace: "pre-wrap", fontFamily: "inherit" }}>{contract.body}</pre>
        <p>租客：{lease ? tenantName(data, lease.tenantId) : ""}</p>
        <p>三日審閱期：{contract.reviewAck ? "已確認" : "未確認"}</p>
        {sig && sig.startsWith("data:") ? (
          // eslint-disable-next-line @next/next/no-img-element
          <img src={sig} alt="租客簽名" style={{ maxWidth: 280 }} />
        ) : (
          <p>尚未簽名</p>
        )}
        {contract.landlordSeal && <div className="seal">房管家<br />加章</div>}
      </div>
      {!contract.tenantSignature && <SignaturePad onChange={setSig} />}
      <div className="row" style={{ marginTop: 10 }}>
        <button
          className="btn"
          disabled={!sig}
          onClick={async () => {
            await mutate("signTenant", { contractId: contract.id, signature: sig });
            setMsg("租客已簽名");
            await reload();
            onClose();
          }}
        >
          確認租客簽名
        </button>
        <button
          className="btn amber"
          onClick={async () => {
            await mutate("sealLandlord", { contractId: contract.id });
            setMsg("房東／公司已加章，租約轉為有效");
            await reload();
            onClose();
          }}
        >
          一鍵加蓋公司章
        </button>
        <button className="btn secondary" onClick={() => window.print()}>
          列印／PDF
        </button>
      </div>
    </Modal>
  );
}
