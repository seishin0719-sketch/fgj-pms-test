"use client";

import { useEffect, useMemo, useState } from "react";
import { mutate } from "@/lib/client";
import { ntd } from "@/lib/format";
import { answerFaq, billStatusLabel, t } from "@/lib/i18n";
import type { BootstrapPayload, Lang } from "@/lib/types";
import { SignaturePad } from "./SignaturePad";
import { Badge, Field, statusTone } from "./ui";

const PAGES = ["home", "bills", "utilities", "repairs", "contract", "messages", "faq"] as const;

export function TenantPortal({
  data,
  lang,
  reload,
}: {
  data: BootstrapPayload;
  lang: Lang;
  reload: () => Promise<void> | void;
}) {
  const tenant = data.tenants[0];
  const lease = data.leases[0];
  const room = data.rooms[0];
  const building = data.buildings[0];
  const [page, setPage] = useState<(typeof PAGES)[number]>("home");
  const [open, setOpen] = useState(false);
  const [msg, setMsg] = useState("");

  useEffect(() => {
    document.querySelector(".main")?.scrollTo({ top: 0 });
    window.scrollTo({ top: 0 });
  }, [page]);
  const waterRule =
    lease?.waterMode === "固定月費" ? `固定月費 NT$ ${lease.waterFixed}` : `依錶計費，每度 NT$ ${lease?.waterUnitPrice ?? 0}`;

  const faqCtx = useMemo(
    () => ({
      tenant: tenant?.name ?? "",
      rent: lease?.monthlyRent ?? 0,
      dueDay: lease?.dueDay ?? 5,
      electricRate: lease?.electricRate ?? 0,
      waterRule,
      expiry: lease?.endDate ?? "",
      building: building?.name ?? "",
      room: room?.roomNo ?? "",
    }),
    [tenant, lease, waterRule, building, room],
  );

  if (!tenant || !lease) {
    return (
      <main className="main">
        <div className="notice">找不到租約資料</div>
      </main>
    );
  }

  return (
    <div className="workspace">
      <aside className={`sidebar ${open ? "open" : ""}`}>
        <button className="btn secondary mobile-close" onClick={() => setOpen(false)}>
          Close
        </button>
        {PAGES.map((p) => (
          <button
            key={p}
            className={page === p ? "active" : ""}
            onClick={() => {
              setPage(p);
              setOpen(false);
            }}
          >
            {t(lang, p === "home" ? "home" : p)}
          </button>
        ))}
      </aside>
      <main className="main">
        <button className="btn secondary mobile-nav no-print" onClick={() => setOpen((v) => !v)} style={{ marginBottom: 12 }}>
          Menu
        </button>
        <h1 className="page-title">{t(lang, "portal")}</h1>
        <p className="page-sub">
          {t(lang, "welcome")} · {tenant.name} · {building?.name} {room?.roomNo}
        </p>
        {msg && <div className="okbox">{msg}</div>}

        {page === "home" && (
          <div className="kpi-grid kpi-3">
            <div className="card kpi">
              <div className="label">{t(lang, "rent")}</div>
              <div className="value">{ntd(lease.monthlyRent)}</div>
            </div>
            <div className="card kpi">
              <div className="label">{t(lang, "due")}</div>
              <div className="value">{lease.dueDay}</div>
            </div>
            <div className="card kpi">
              <div className="label">{t(lang, "expiry")}</div>
              <div className="value" style={{ fontSize: 20 }}>
                {lease.endDate}
              </div>
            </div>
            <div className="card" style={{ gridColumn: "1 / -1" }}>
              <h3>{t(lang, "announcements")}</h3>
              {data.announcements.map((a) => (
                <p key={a.id}>
                  <strong>{a.title}</strong> — {a.body}
                </p>
              ))}
            </div>
          </div>
        )}

        {page === "bills" && <TenantBills data={data} lang={lang} reload={reload} setMsg={setMsg} />}
        {page === "utilities" && (
          <div className="card table-wrap">
            <table className="data">
              <thead>
                <tr>
                  <th>{t(lang, "period")}</th>
                  <th>{t(lang, "status")}</th>
                  <th>{t(lang, "amount")}</th>
                </tr>
              </thead>
              <tbody>
                {data.utilities.map((u) => (
                  <tr key={u.id}>
                    <td>
                      {u.period} {u.kind === "電費" ? t(lang, "electric") : t(lang, "water")}
                    </td>
                    <td>{u.usage}</td>
                    <td>{ntd(u.amount)}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
        {page === "repairs" && <TenantRepairs data={data} lang={lang} reload={reload} setMsg={setMsg} />}
        {page === "contract" && <TenantContract data={data} lang={lang} reload={reload} setMsg={setMsg} />}
        {page === "messages" && <TenantMessages data={data} lang={lang} reload={reload} setMsg={setMsg} />}
        {page === "faq" && <TenantFaq lang={lang} ctx={faqCtx} />}
      </main>
    </div>
  );
}

function TenantBills({
  data,
  lang,
  reload,
  setMsg,
}: {
  data: BootstrapPayload;
  lang: Lang;
  reload: () => Promise<void> | void;
  setMsg: (s: string) => void;
}) {
  const [billId, setBillId] = useState(data.bills.find((b) => b.status !== "已入帳")?.id ?? data.bills[0]?.id ?? "");
  const [last5, setLast5] = useState("");
  const [amount, setAmount] = useState(data.bills.find((b) => b.id === billId)?.amount ?? 0);
  const [receipt, setReceipt] = useState("");
  return (
    <div className="stack">
      <div className="card table-wrap">
        <table className="data">
          <thead>
            <tr>
              <th>{t(lang, "period")}</th>
              <th>{t(lang, "amount")}</th>
              <th>{t(lang, "status")}</th>
            </tr>
          </thead>
          <tbody>
            {data.bills.map((b) => (
              <tr key={b.id}>
                <td>{b.period}</td>
                <td>{ntd(b.amount)}</td>
                <td>
                  <Badge tone={statusTone(b.status)}>{billStatusLabel(lang, b.status)}</Badge>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      <div className="card stack">
        <h3 style={{ margin: 0 }}>{t(lang, "uploadProof")}</h3>
        <Field label={t(lang, "period")}>
          <select className="input" value={billId} onChange={(e) => setBillId(e.target.value)}>
            {data.bills.map((b) => (
              <option key={b.id} value={b.id}>
                {b.period} {ntd(b.amount)}
              </option>
            ))}
          </select>
        </Field>
        <Field label={t(lang, "last5")}>
          <input className="input" value={last5} onChange={(e) => setLast5(e.target.value)} />
        </Field>
        <Field label={t(lang, "amount")}>
          <input className="input" type="number" value={amount} onChange={(e) => setAmount(Number(e.target.value))} />
        </Field>
        <input
          className="input"
          type="file"
          accept="image/*"
          onChange={(e) => {
            const file = e.target.files?.[0];
            if (!file) return;
            const reader = new FileReader();
            reader.onload = () => setReceipt(String(reader.result));
            reader.readAsDataURL(file);
          }}
        />
        <button
          className="btn"
          onClick={async () => {
            await mutate("submitProof", { billId, last5, amount, receiptData: receipt, note: "租客上傳" });
            setMsg("OK");
            await reload();
          }}
        >
          {t(lang, "submit")}
        </button>
      </div>
    </div>
  );
}

function TenantRepairs({
  data,
  lang,
  reload,
  setMsg,
}: {
  data: BootstrapPayload;
  lang: Lang;
  reload: () => Promise<void> | void;
  setMsg: (s: string) => void;
}) {
  const [title, setTitle] = useState("");
  const [description, setDescription] = useState("");
  return (
    <div className="stack">
      {data.repairs.map((r) => (
        <div key={r.id} className="card">
          <strong>{r.title}</strong> <Badge tone={statusTone(r.status)}>{r.status}</Badge>
          <p className="muted">{r.description}</p>
        </div>
      ))}
      <div className="card stack">
        <h3 style={{ margin: 0 }}>{t(lang, "newRepair")}</h3>
        <Field label={t(lang, "title")}>
          <input className="input" value={title} onChange={(e) => setTitle(e.target.value)} />
        </Field>
        <Field label={t(lang, "desc")}>
          <textarea className="input" rows={3} value={description} onChange={(e) => setDescription(e.target.value)} />
        </Field>
        <button
          className="btn"
          onClick={async () => {
            await mutate("createRepair", {
              roomId: data.rooms[0]?.id,
              leaseId: data.leases[0]?.id,
              title,
              description,
              priority: "一般",
              source: "租客通報",
            });
            setTitle("");
            setDescription("");
            setMsg("OK");
            await reload();
          }}
        >
          {t(lang, "submit")}
        </button>
      </div>
    </div>
  );
}

function TenantContract({
  data,
  lang,
  reload,
  setMsg,
}: {
  data: BootstrapPayload;
  lang: Lang;
  reload: () => Promise<void> | void;
  setMsg: (s: string) => void;
}) {
  const contract = data.contracts[0];
  const [sig, setSig] = useState("");
  if (!contract) return <div className="muted">—</div>;
  return (
    <div className="card stack">
      <h3>{contract.title}</h3>
      <pre style={{ whiteSpace: "pre-wrap", fontFamily: "inherit" }}>{contract.body}</pre>
      <Badge tone={statusTone(contract.status)}>{contract.status}</Badge>
      {!contract.tenantSignature && (
        <>
          <SignaturePad onChange={setSig} />
          <button
            className="btn"
            disabled={!sig}
            onClick={async () => {
              await mutate("signTenant", { contractId: contract.id, signature: sig });
              setMsg(t(lang, "sign"));
              await reload();
            }}
          >
            {t(lang, "sign")}
          </button>
        </>
      )}
      {contract.landlordSeal && <div className="seal">房管家</div>}
    </div>
  );
}

function TenantMessages({
  data,
  lang,
  reload,
  setMsg,
}: {
  data: BootstrapPayload;
  lang: Lang;
  reload: () => Promise<void> | void;
  setMsg: (s: string) => void;
}) {
  const [body, setBody] = useState("");
  return (
    <div className="stack">
      {data.messages.map((m) => (
        <div key={m.id} className={m.fromRole === "tenant" ? "notice" : "okbox"}>
          {m.body}
        </div>
      ))}
      <textarea className="input" rows={3} value={body} onChange={(e) => setBody(e.target.value)} />
      <button
        className="btn"
        onClick={async () => {
          await mutate("sendMessage", { tenantId: data.tenants[0]?.id, body, fromRole: "tenant" });
          setBody("");
          setMsg(t(lang, "send"));
          await reload();
        }}
      >
        {t(lang, "send")}
      </button>
    </div>
  );
}

function TenantFaq({
  lang,
  ctx,
}: {
  lang: Lang;
  ctx: {
    tenant: string;
    rent: number;
    dueDay: number;
    electricRate: number;
    waterRule: string;
    expiry: string;
    building: string;
    room: string;
  };
}) {
  const [q, setQ] = useState("");
  const [a, setA] = useState("");
  return (
    <div className="card stack">
      <h3 style={{ margin: 0 }}>{t(lang, "faq")}</h3>
      <input className="input" placeholder={t(lang, "ask")} value={q} onChange={(e) => setQ(e.target.value)} />
      <button className="btn" onClick={() => setA(answerFaq(lang, q, ctx))}>
        {t(lang, "submit")}
      </button>
      {a && <div className="okbox">{a}</div>}
    </div>
  );
}
