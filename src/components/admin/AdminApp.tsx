"use client";

import { useEffect, useState } from "react";
import type { BootstrapPayload, Session } from "@/lib/types";
import { Dashboard } from "./Dashboard";
import { Properties } from "./Properties";
import { Leases } from "./Leases";
import { Contracts } from "./Contracts";
import { Billing } from "./Billing";
import { Utilities } from "./Utilities";
import { Deposits } from "./Deposits";
import { Repairs } from "./Repairs";
import { Finance } from "./Finance";
import { Inbox } from "./Inbox";
import { Settings } from "./Settings";

const NAV = [
  ["dashboard", "管理總覽"],
  ["properties", "物件與房間"],
  ["leases", "租約／審查／點交"],
  ["contracts", "電子合約中心"],
  ["billing", "租金帳單與對帳"],
  ["utilities", "水電費管理"],
  ["deposits", "押金與退租結算"],
  ["repairs", "報修與工班"],
  ["finance", "拆帳與股東分潤"],
  ["inbox", "客服通報中心"],
  ["settings", "LINE 與系統設定"],
] as const;

type Page = (typeof NAV)[number][0];

export function AdminApp({
  data,
  session,
  reload,
}: {
  data: BootstrapPayload;
  session: Session;
  reload: () => Promise<void> | void;
}) {
  const [page, setPage] = useState<Page>("dashboard");
  const [open, setOpen] = useState(false);
  const partnerMode = session.role === "partner";

  useEffect(() => {
    document.querySelector(".main")?.scrollTo({ top: 0 });
    window.scrollTo({ top: 0 });
  }, [page]);

  return (
    <div className="workspace">
      <aside className={`sidebar ${open ? "open" : ""}`}>
        <button className="btn secondary mobile-close" onClick={() => setOpen(false)}>
          關閉選單
        </button>
        <div className="muted" style={{ padding: "4px 12px 10px", fontSize: 12 }}>
          {partnerMode ? "夥伴作業範圍" : "總部營運模組"}
        </div>
        {NAV.filter(([id]) => !(partnerMode && id === "settings")).map(([id, label]) => (
          <button
            key={id}
            className={page === id ? "active" : ""}
            onClick={() => {
              setPage(id);
              setOpen(false);
            }}
          >
            {label}
          </button>
        ))}
      </aside>
      <main className="main">
        <button className="btn secondary mobile-nav no-print" onClick={() => setOpen((v) => !v)} style={{ marginBottom: 12 }}>
          選單
        </button>
        {page === "dashboard" && <Dashboard data={data} />}
        {page === "properties" && <Properties data={data} reload={reload} />}
        {page === "leases" && <Leases data={data} reload={reload} />}
        {page === "contracts" && <Contracts data={data} reload={reload} />}
        {page === "billing" && <Billing data={data} reload={reload} />}
        {page === "utilities" && <Utilities data={data} reload={reload} />}
        {page === "deposits" && <Deposits data={data} reload={reload} />}
        {page === "repairs" && <Repairs data={data} reload={reload} />}
        {page === "finance" && <Finance data={data} session={session} />}
        {page === "inbox" && <Inbox data={data} reload={reload} />}
        {page === "settings" && <Settings data={data} reload={reload} />}
      </main>
    </div>
  );
}
