"use client";

import { useState } from "react";
import { mutate } from "@/lib/client";
import { ntd } from "@/lib/format";
import { roomLabel, tenantName } from "@/lib/lookups";
import type { BootstrapPayload } from "@/lib/types";
import { Badge } from "../ui";

export function Inbox({ data, reload }: { data: BootstrapPayload; reload: () => Promise<void> | void }) {
  const [tenantId, setTenantId] = useState(data.tenants[0]?.id ?? "");
  const [body, setBody] = useState("");
  const [msg, setMsg] = useState("");
  const thread = data.messages.filter((m) => m.tenantId === tenantId);

  return (
    <div>
      <h1 className="page-title">多語客服與租客通報中心</h1>
      <p className="page-sub">整合租客訊息、待審繳費證明與報修工單。</p>
      {msg && <div className="okbox">{msg}</div>}
      <div className="grid-3">
        <div className="card">
          <h3 style={{ marginTop: 0 }}>待審證明</h3>
          {data.proofs.filter((p) => p.status === "待審核").map((p) => (
            <div key={p.id} className="notice" style={{ marginBottom: 6 }}>
              末五碼 {p.last5} · {ntd(p.amount)}
            </div>
          ))}
        </div>
        <div className="card">
          <h3 style={{ marginTop: 0 }}>待處理報修</h3>
          {data.repairs.filter((r) => r.status !== "已完成").map((r) => (
            <div key={r.id} className="notice" style={{ marginBottom: 6 }}>
              {r.title} · {roomLabel(data, r.roomId)}
            </div>
          ))}
        </div>
        <div className="card">
          <h3 style={{ marginTop: 0 }}>未讀訊息</h3>
          <div className="value" style={{ fontSize: 28, fontWeight: 800 }}>
            {data.messages.filter((m) => !m.read && m.fromRole === "tenant").length}
          </div>
        </div>
      </div>

      <div className="grid-2" style={{ marginTop: 14 }}>
        <div className="card">
          <h3 style={{ marginTop: 0 }}>訊息匣</h3>
          {data.tenants.map((t) => (
            <button
              key={t.id}
              className={`btn ${tenantId === t.id ? "" : "secondary"}`}
              style={{ margin: 4 }}
              onClick={() => setTenantId(t.id)}
            >
              {t.name}
            </button>
          ))}
          <div className="stack" style={{ marginTop: 10 }}>
            {thread.map((m) => (
              <div key={m.id} className={m.fromRole === "tenant" ? "notice" : "okbox"}>
                <Badge>{m.fromRole === "tenant" ? tenantName(data, m.tenantId) : "總部"}</Badge> {m.body}
                <div className="muted">{m.createdAt}</div>
              </div>
            ))}
          </div>
          <textarea className="input" rows={3} value={body} onChange={(e) => setBody(e.target.value)} placeholder="回覆租客" />
          <button
            className="btn"
            onClick={async () => {
              await mutate("sendMessage", { tenantId, body, fromRole: "admin" });
              setBody("");
              setMsg("訊息已送出");
              await reload();
            }}
          >
            送出回覆
          </button>
        </div>
        <div className="card">
          <h3 style={{ marginTop: 0 }}>股東公告</h3>
          {data.announcements.map((a) => (
            <div key={a.id} className="notice" style={{ marginBottom: 8 }}>
              <strong>{a.title}</strong>
              <div>{a.body}</div>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}
