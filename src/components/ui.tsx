"use client";

import { ReactNode } from "react";

export function Badge({ children, tone = "" }: { children: ReactNode; tone?: string }) {
  return <span className={`badge ${tone}`}>{children}</span>;
}

export function statusTone(status: string) {
  if (["已出租", "有效", "已入帳", "已完成", "已核對", "已退還", "已完成"].includes(status)) return "ok";
  if (["待審核", "待確認", "待租客簽名", "待房東加章", "簽約中", "已預訂", "處理中", "結算中", "待繳"].includes(status)) return "warn";
  if (["逾期", "維修中", "已解約", "退回", "高"].includes(status)) return "bad";
  return "teal";
}

export function Modal({
  title,
  children,
  onClose,
}: {
  title: string;
  children: ReactNode;
  onClose: () => void;
}) {
  return (
    <div className="modal-backdrop" onClick={onClose}>
      <div className="modal" onClick={(e) => e.stopPropagation()}>
        <div className="row" style={{ justifyContent: "space-between", marginBottom: 12 }}>
          <h3 style={{ margin: 0 }}>{title}</h3>
          <button className="btn secondary" onClick={onClose}>
            關閉
          </button>
        </div>
        {children}
      </div>
    </div>
  );
}

export function Field({ label, children }: { label: string; children: ReactNode }) {
  return (
    <label>
      {label}
      {children}
    </label>
  );
}
