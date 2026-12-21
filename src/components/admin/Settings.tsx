"use client";

import { useState } from "react";
import { mutate } from "@/lib/client";
import { copyText } from "@/lib/format";
import type { BootstrapPayload } from "@/lib/types";
import { Field } from "../ui";

export function Settings({ data, reload }: { data: BootstrapPayload; reload: () => Promise<void> | void }) {
  const [settings, setSettings] = useState(data.settings);
  const [templates, setTemplates] = useState(data.lineTemplates);
  const [msg, setMsg] = useState("");
  const [announce, setAnnounce] = useState({ buildingId: data.buildings[0]?.id ?? "", title: "", body: "" });

  return (
    <div>
      <h1 className="page-title">LINE 通知範本與系統設定</h1>
      <p className="page-sub">範本可直接複製使用；LINE Messaging API 欄位預留，無需外部金鑰即可完整操作。</p>
      {msg && <div className="okbox">{msg}</div>}

      <div className="card stack">
        <h3 style={{ margin: 0 }}>公司與帳務參數</h3>
        <div className="form-grid">
          <Field label="公司名稱">
            <input className="input" value={settings.companyName} onChange={(e) => setSettings({ ...settings, companyName: e.target.value })} />
          </Field>
          <Field label="電話">
            <input className="input" value={settings.companyPhone} onChange={(e) => setSettings({ ...settings, companyPhone: e.target.value })} />
          </Field>
          <Field label="代管費率">
            <input
              className="input"
              type="number"
              step="0.01"
              value={settings.managementFeeRate}
              onChange={(e) => setSettings({ ...settings, managementFeeRate: Number(e.target.value) })}
            />
          </Field>
          <Field label="台電當期每度平均電價上限">
            <input
              className="input"
              type="number"
              step="0.01"
              value={settings.taipowerCap}
              onChange={(e) => setSettings({ ...settings, taipowerCap: Number(e.target.value) })}
            />
          </Field>
          <Field label="核對入帳確認人">
            <input className="input" value={settings.confirmerName} onChange={(e) => setSettings({ ...settings, confirmerName: e.target.value })} />
          </Field>
        </div>
        <button
          className="btn"
          onClick={async () => {
            await mutate("updateSettings", settings as unknown as Record<string, unknown>);
            setMsg("設定已儲存");
            await reload();
          }}
        >
          儲存設定
        </button>
      </div>

      <div className="card stack" style={{ marginTop: 14 }}>
        <h3 style={{ margin: 0 }}>LINE Messaging API 預留設定</h3>
        <Field label="Channel ID">
          <input className="input" value={settings.lineChannelId} onChange={(e) => setSettings({ ...settings, lineChannelId: e.target.value })} placeholder="尚未串接，可留空" />
        </Field>
        <Field label="Webhook URL">
          <input className="input" value={settings.lineWebhookUrl} onChange={(e) => setSettings({ ...settings, lineWebhookUrl: e.target.value })} placeholder="https://example.com/api/line/webhook" />
        </Field>
        <p className="muted">目前以可複製範本作業，不需外部密鑰。</p>
      </div>

      <div className="card stack" style={{ marginTop: 14 }}>
        <h3 style={{ margin: 0 }}>LINE 通知範本</h3>
        {templates.map((t, idx) => (
          <div key={t.id} className="stack">
            <strong>{t.title}</strong>
            <textarea
              className="input"
              rows={3}
              value={t.content}
              onChange={(e) => setTemplates(templates.map((x, i) => (i === idx ? { ...x, content: e.target.value } : x)))}
            />
            <div className="row">
              <button className="btn secondary" onClick={() => copyText(t.content)}>
                複製範本
              </button>
              <button
                className="btn ghost"
                onClick={async () => {
                  await mutate("updateTemplate", { id: t.id, content: t.content });
                  setMsg(`${t.title} 已更新`);
                  await reload();
                }}
              >
                儲存範本
              </button>
            </div>
          </div>
        ))}
      </div>

      <div className="card stack" style={{ marginTop: 14 }}>
        <h3 style={{ margin: 0 }}>發布股東／社區公告</h3>
        <select className="input" value={announce.buildingId} onChange={(e) => setAnnounce({ ...announce, buildingId: e.target.value })}>
          {data.buildings.map((b) => (
            <option key={b.id} value={b.id}>
              {b.name}
            </option>
          ))}
        </select>
        <input className="input" placeholder="標題" value={announce.title} onChange={(e) => setAnnounce({ ...announce, title: e.target.value })} />
        <textarea className="input" rows={3} placeholder="內容" value={announce.body} onChange={(e) => setAnnounce({ ...announce, body: e.target.value })} />
        <button
          className="btn"
          onClick={async () => {
            await mutate("postAnnouncement", announce);
            setMsg("公告已發布");
            await reload();
          }}
        >
          發布公告
        </button>
      </div>

      <div className="card stack" style={{ marginTop: 14 }}>
        <h3 style={{ margin: 0 }}>重置示範資料</h3>
        <p className="muted">將資料庫還原為高雄三棟示範資料，方便重新展示四個入口。</p>
        <button
          className="btn danger"
          onClick={async () => {
            if (!confirm("確定重置示範資料？目前新增的紀錄將被清除。")) return;
            await mutate("resetDemo");
            setMsg("示範資料已重置");
            await reload();
          }}
        >
          重置示範資料
        </button>
      </div>
    </div>
  );
}
