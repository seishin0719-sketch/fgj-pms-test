"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import { fetchBootstrap, loginCode } from "@/lib/client";
import { LANGS } from "@/lib/i18n";
import type { BootstrapPayload, Lang, Role, Session } from "@/lib/types";
import { AdminApp } from "./admin/AdminApp";
import { OwnerPortal } from "./OwnerPortal";
import { TenantPortal } from "./TenantPortal";

const STORAGE_KEY = "fgj-session";
const LANG_KEY = "fgj-tenant-lang";

const DEFAULT_SESSION: Session = { role: "admin" };

export function AppRoot() {
  const [session, setSession] = useState<Session>(DEFAULT_SESSION);
  const [data, setData] = useState<BootstrapPayload | null>(null);
  const [error, setError] = useState("");
  const [lang, setLang] = useState<Lang>("zh-TW");
  const [ownerCode, setOwnerCode] = useState("");
  const [tenantCode, setTenantCode] = useState("");
  const [loginError, setLoginError] = useState("");
  const [ready, setReady] = useState(false);

  useEffect(() => {
    const raw = localStorage.getItem(STORAGE_KEY);
    const savedLang = localStorage.getItem(LANG_KEY) as Lang | null;
    if (raw) {
      try {
        setSession(JSON.parse(raw) as Session);
      } catch {
        /* ignore */
      }
    }
    if (savedLang) setLang(savedLang);
    setReady(true);
  }, []);

  const persist = (next: Session) => {
    setSession(next);
    localStorage.setItem(STORAGE_KEY, JSON.stringify(next));
  };

  const reload = useCallback(async (s: Session) => {
    try {
      setError("");
      const payload = await fetchBootstrap(s);
      setData(payload);
    } catch (e) {
      setError(e instanceof Error ? e.message : "載入失敗");
    }
  }, []);

  useEffect(() => {
    if (!ready) return;
    if (session.role === "owner" && !session.shareholderId) {
      setData(null);
      fetchBootstrap({ role: "admin" }).then(setData).catch(() => undefined);
      return;
    }
    if (session.role === "tenant" && !session.tenantId) {
      setData(null);
      fetchBootstrap({ role: "admin" }).then(setData).catch(() => undefined);
      return;
    }
    reload(session);
  }, [ready, session, reload]);

  const switchRole = (role: Role, extra: Partial<Session> = {}) => {
    setLoginError("");
    if (role === "admin") persist({ role: "admin" });
    else if (role === "partner") persist({ role: "partner", partnerId: extra.partnerId || "p_chen" });
    else if (role === "owner") persist({ role: "owner", shareholderId: extra.shareholderId });
    else persist({ role: "tenant", tenantId: extra.tenantId });
  };

  const actorLabel = useMemo(() => {
    if (!data) return "";
    if (session.role === "admin") return "總部管理端";
    if (session.role === "partner") return data.partners.find((p) => p.id === session.partnerId)?.name ?? "夥伴";
    if (session.role === "owner") return data.shareholders.find((s) => s.id === session.shareholderId)?.name ?? "房東／股東";
    return data.tenants.find((t) => t.id === session.tenantId)?.name ?? "租客";
  }, [data, session]);

  const needsOwnerLogin = session.role === "owner" && !session.shareholderId;
  const needsTenantLogin = session.role === "tenant" && !session.tenantId;

  return (
    <div className="app-shell">
      <header className="topbar no-print">
        <div className="brand">
          <div className="brand-mark">房</div>
          <div>
            <strong>房管家興業有限公司</strong>
            <small>包租代管營運平台 · {actorLabel || "示範環境"}</small>
          </div>
        </div>
        <div className="role-switch">
          <button className={session.role === "admin" ? "active" : ""} onClick={() => switchRole("admin")}>
            總部管理端
          </button>
          <button
            className={session.role === "partner" && session.partnerId === "p_chen" ? "active" : ""}
            onClick={() => switchRole("partner", { partnerId: "p_chen" })}
          >
            夥伴 · 陳志豪
          </button>
          <button
            className={session.role === "partner" && session.partnerId === "p_lin" ? "active" : ""}
            onClick={() => switchRole("partner", { partnerId: "p_lin" })}
          >
            夥伴 · 林佳穎
          </button>
          <button className={session.role === "owner" ? "active" : ""} onClick={() => switchRole("owner")}>
            房東／股東入口
          </button>
          <button className={session.role === "tenant" ? "active" : ""} onClick={() => switchRole("tenant")}>
            租客入口
          </button>
        </div>
        {session.role === "tenant" && (
          <select
            className="input"
            value={lang}
            onChange={(e) => {
              const next = e.target.value as Lang;
              setLang(next);
              localStorage.setItem(LANG_KEY, next);
            }}
          >
            {LANGS.map((l) => (
              <option key={l.id} value={l.id}>
                {l.label}
              </option>
            ))}
          </select>
        )}
      </header>

      {error && (
        <div className="main">
          <div className="notice">{error}</div>
        </div>
      )}

      {needsOwnerLogin && data && (
        <div className="main">
          <div className="card login-panel stack">
            <h2 className="page-title">房東／股東入口</h2>
            <p className="page-sub">請輸入閱覽碼，系統僅顯示您持有的棟別與分潤資料。</p>
            <input className="input" placeholder="閱覽碼，例如 LIN-VIEW-2026" value={ownerCode} onChange={(e) => setOwnerCode(e.target.value)} />
            {loginError && <div className="notice">{loginError}</div>}
            <button
              className="btn"
              onClick={async () => {
                try {
                  const res = await loginCode("owner", ownerCode);
                  persist({ role: "owner", shareholderId: res.shareholderId });
                } catch (e) {
                  setLoginError(e instanceof Error ? e.message : "登入失敗");
                }
              }}
            >
              以閱覽碼進入
            </button>
            <div className="muted">一鍵測試進入</div>
            <div className="row">
              {data.shareholders.map((s) => (
                <button key={s.id} className="btn secondary" onClick={() => persist({ role: "owner", shareholderId: s.id })}>
                  {s.name}（{s.viewingCode}）
                </button>
              ))}
            </div>
          </div>
        </div>
      )}

      {needsTenantLogin && data && (
        <div className="main">
          <div className="card login-panel stack">
            <h2 className="page-title">租客入口</h2>
            <p className="page-sub">請輸入 40 碼專屬登入碼，或使用下方一鍵測試。</p>
            <input className="input" placeholder="40 碼專屬登入碼" value={tenantCode} onChange={(e) => setTenantCode(e.target.value)} />
            {loginError && <div className="notice">{loginError}</div>}
            <button
              className="btn"
              onClick={async () => {
                try {
                  const res = await loginCode("tenant", tenantCode);
                  persist({ role: "tenant", tenantId: res.tenantId });
                  if (res.language) {
                    setLang(res.language);
                    localStorage.setItem(LANG_KEY, res.language);
                  }
                } catch (e) {
                  setLoginError(e instanceof Error ? e.message : "登入失敗");
                }
              }}
            >
              以登入碼進入
            </button>
            <div className="muted">一鍵測試進入</div>
            <div className="stack">
              {data.tenants.map((t) => (
                <button
                  key={t.id}
                  className="btn secondary"
                  onClick={() => {
                    persist({ role: "tenant", tenantId: t.id });
                    setLang(t.language);
                    localStorage.setItem(LANG_KEY, t.language);
                  }}
                >
                  {t.name} · {t.nationality}
                  <div className="muted" style={{ fontSize: 11, wordBreak: "break-all" }}>
                    {t.accessCode}
                  </div>
                </button>
              ))}
            </div>
          </div>
        </div>
      )}

      {!needsOwnerLogin && !needsTenantLogin && data && (session.role === "admin" || session.role === "partner") && (
        <AdminApp data={data} session={session} reload={() => reload(session)} />
      )}
      {!needsOwnerLogin && data && session.role === "owner" && session.shareholderId && (
        <OwnerPortal data={data} reload={() => reload(session)} />
      )}
      {!needsTenantLogin && data && session.role === "tenant" && session.tenantId && (
        <TenantPortal data={data} lang={lang} reload={() => reload(session)} />
      )}
    </div>
  );
}
