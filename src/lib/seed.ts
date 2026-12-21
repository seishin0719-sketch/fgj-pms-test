import type Database from "better-sqlite3";
import { addDaysISO, addMonthsPeriod, makeCode40, periodOf, todayISO } from "./format";

const CHECKLIST = ["大門鑰匙", "冷氣", "熱水器", "洗衣機", "冰箱", "床組", "窗簾", "牆面地板", "衛浴設備"];

function checklist(ok = true) {
  return JSON.stringify(CHECKLIST.map((item) => ({ item, ok, note: ok ? "正常" : "待確認" })));
}

export function seedDatabase(db: Database.Database) {
  const today = todayISO();
  const period = periodOf();
  const prev1 = addMonthsPeriod(period, -1);
  const prev2 = addMonthsPeriod(period, -2);
  const prev3 = addMonthsPeriod(period, -3);
  const prev4 = addMonthsPeriod(period, -4);
  const prev5 = addMonthsPeriod(period, -5);

  const insert = (sql: string, rows: unknown[][]) => {
    const stmt = db.prepare(sql);
    const tx = db.transaction(() => {
      for (const row of rows) stmt.run(...row);
    });
    tx();
  };

  insert("INSERT INTO partners (id, name, phone, email) VALUES (?, ?, ?, ?)", [
    ["p_chen", "陳志豪", "0912-345-678", "chen@fangguanjia.tw"],
    ["p_lin", "林佳穎", "0928-111-222", "lin@fangguanjia.tw"],
  ]);

  const templateLingya = `住宅租賃契約書（苓雅文化苑）
出租人：房管家興業有限公司（代管）
承租人：＿＿＿＿
租賃標的：高雄市苓雅區文化路 88 號
租賃期間、租金、押金、水電計費方式依各房租約附件。
電費按度計費，每度不得超過台電當期每度平均電價。
本契約提供承租人至少三日審閱期。`;

  const templateZuoying = `住宅租賃契約書（左營巨蛋宅）
出租人：房管家興業有限公司（代管）
承租人：＿＿＿＿
租賃標的：高雄市左營區博愛二路 168 號
租金按月／季繳納，押金兩個月。
水費依約定固定月費或水錶度數計收。
本契約提供承租人至少三日審閱期。`;

  const templateNanzi = `住宅租賃契約書（楠梓科技居）
出租人：房管家興業有限公司（代管）
承租人：＿＿＿＿
租賃標的：高雄市楠梓區創新路 520 號
適合科技園區通勤之長期租賃管理。
電費、水費依點交錶數與約定單價結算。
本契約提供承租人至少三日審閱期。`;

  insert(
    "INSERT INTO buildings (id, name, address, district, partner_id, contract_template, notes) VALUES (?, ?, ?, ?, ?, ?, ?)",
    [
      ["b_lingya", "苓雅文化苑", "高雄市苓雅區文化路 88 號", "苓雅區", "p_chen", templateLingya, "近文化中心，通勤便利"],
      ["b_zuoying", "左營巨蛋宅", "高雄市左營區博愛二路 168 號", "左營區", "p_lin", templateZuoying, "近捷運巨蛋站"],
      ["b_nanzi", "楠梓科技居", "高雄市楠梓區創新路 520 號", "楠梓區", "p_chen", templateNanzi, "鄰近楠梓科技產業園區"],
    ],
  );

  insert("INSERT INTO shareholders (id, name, phone, viewing_code) VALUES (?, ?, ?, ?)", [
    ["s_lin", "林董事長", "0933-100-001", "LIN-VIEW-2026"],
    ["s_wang", "王小姐", "0933-100-002", "WANG-VIEW-2026"],
    ["s_zhao", "趙先生", "0933-100-003", "ZHAO-VIEW-2026"],
  ]);

  insert("INSERT INTO ownership (building_id, shareholder_id, percent) VALUES (?, ?, ?)", [
    ["b_lingya", "s_lin", 60],
    ["b_lingya", "s_wang", 40],
    ["b_zuoying", "s_zhao", 100],
    ["b_nanzi", "s_wang", 50],
    ["b_nanzi", "s_lin", 50],
  ]);

  insert(
    "INSERT INTO rooms (id, building_id, room_no, room_type, monthly_rent, payment_cycle, status, partner_id) VALUES (?, ?, ?, ?, ?, ?, ?, ?)",
    [
      ["r_a101", "b_lingya", "A101", "套房", 12000, "月繳", "已出租", "p_chen"],
      ["r_a102", "b_lingya", "A102", "套房", 11500, "月繳", "已出租", "p_chen"],
      ["r_a201", "b_lingya", "A201", "兩房一廳", 18000, "月繳", "空房", "p_chen"],
      ["r_a202", "b_lingya", "A202", "套房", 11800, "月繳", "簽約中", "p_chen"],
      ["r_b101", "b_zuoying", "B1-01", "套房", 13500, "月繳", "已出租", "p_lin"],
      ["r_b102", "b_zuoying", "B1-02", "套房", 12800, "季繳", "已出租", "p_lin"],
      ["r_b201", "b_zuoying", "B2-01", "兩房一廳", 19000, "月繳", "維修中", "p_lin"],
      ["r_b202", "b_zuoying", "B2-02", "套房", 13000, "月繳", "已出租", "p_lin"],
      ["r_c301", "b_nanzi", "C301", "套房", 9800, "月繳", "已出租", "p_chen"],
      ["r_c302", "b_nanzi", "C302", "套房", 9500, "月繳", "已預訂", "p_chen"],
      ["r_c303", "b_nanzi", "C303", "套房", 9200, "月繳", "空房", "p_chen"],
    ],
  );

  const tenants: [string, string, string, string, string, string, string, string][] = [
    ["t_mei", "陳美玲", "0911-200-101", "mei@example.com", "台灣", "zh-TW", makeCode40("TMEI"), "FILE-MEI-8821"],
    ["t_hoa", "Nguyễn Thị Hoa", "0911-200-102", "hoa@example.com", "越南", "vi", makeCode40("THOA"), "FILE-HOA-4410"],
    ["t_xuan", "黃子軒", "0911-200-103", "xuan@example.com", "台灣", "zh-TW", makeCode40("TXUAN"), "FILE-XUAN-2291"],
    ["t_wei", "林志偉", "0911-200-201", "wei@example.com", "台灣", "zh-TW", makeCode40("TWEI"), "FILE-WEI-7732"],
    ["t_james", "James Carter", "0911-200-202", "james@example.com", "美國", "en", makeCode40("TJAMES"), "FILE-JAMES-5508"],
    ["t_ya", "張雅婷", "0911-200-203", "ya@example.com", "台灣", "zh-TW", makeCode40("TYA"), "FILE-YA-3190"],
    ["t_nam", "Trần Văn Nam", "0911-200-301", "nam@example.com", "越南", "vi", makeCode40("TNAM"), "FILE-NAM-6644"],
  ];
  insert(
    "INSERT INTO tenants (id, name, phone, email, nationality, language, access_code, file_code) VALUES (?, ?, ?, ?, ?, ?, ?, ?)",
    tenants,
  );

  const leaseRows: unknown[][] = [
    ["l_a101", "r_a101", "t_mei", addDaysISO(today, -280), addDaysISO(today, 85), 12000, 24000, "月繳", 5, "有效", 2.6, "固定月費", 150, 12, "長期穩定租客"],
    ["l_a102", "r_a102", "t_hoa", addDaysISO(today, -170), addDaysISO(today, 41), 11500, 23000, "月繳", 5, "有效", 2.6, "依錶計費", 0, 12, "60 天內到期，待確認續約"],
    ["l_a202", "r_a202", "t_xuan", addDaysISO(today, 7), addDaysISO(today, 372), 11800, 23600, "月繳", 5, "待租客簽名", 2.6, "固定月費", 150, 12, "新約待簽署"],
    ["l_b101", "r_b101", "t_wei", addDaysISO(today, -200), addDaysISO(today, 165), 13500, 27000, "月繳", 8, "有效", 2.6, "固定月費", 180, 12, ""],
    ["l_b102", "r_b102", "t_james", addDaysISO(today, -150), addDaysISO(today, 215), 12800, 25600, "季繳", 8, "有效", 2.6, "依錶計費", 0, 12, "English speaker"],
    ["l_b202", "r_b202", "t_ya", addDaysISO(today, -340), addDaysISO(today, 25), 13000, 26000, "月繳", 8, "有效", 2.6, "固定月費", 180, 12, "30 天內到期"],
    ["l_c301", "r_c301", "t_nam", addDaysISO(today, -120), addDaysISO(today, 245), 9800, 19600, "月繳", 10, "有效", 2.5, "依錶計費", 0, 11, ""],
  ];
  insert(
    `INSERT INTO leases (id, room_id, tenant_id, start_date, end_date, monthly_rent, deposit, payment_cycle, due_day, status, electric_rate, water_mode, water_fixed, water_unit_price, notes)
     VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
    leaseRows,
  );

  insert(
    "INSERT INTO screenings (lease_id, occupation, company, emergency_name, emergency_phone, credit_score, notes) VALUES (?, ?, ?, ?, ?, ?, ?)",
    [
      ["l_a101", "行政專員", "高雄市政府外包單位", "陳建國", "0922-111-001", 86, "文件齊全，信用良好"],
      ["l_a102", "作業員", "前鎮加工出口區", "Nguyễn Văn Minh", "0922-111-002", 78, "外籍租客，雇主證明已核"],
      ["l_a202", "工程師", "亞洲新灣區新創", "黃美惠", "0922-111-003", 82, "待完成簽約"],
      ["l_b101", "業務", "左營區汽車商行", "林淑芬", "0922-111-004", 80, ""],
      ["l_b102", "英語教師", "巨蛋附近語文中心", "Emily Carter", "0922-111-005", 88, "護照與工作證明已存檔"],
      ["l_b202", "護理師", "高雄榮民總醫院", "張國華", "0922-111-006", 90, "續約意願待確認"],
      ["l_c301", "技術員", "楠梓科技園區", "Trần Thị Mai", "0922-111-007", 76, ""],
    ],
  );

  insert(
    "INSERT INTO inspections (id, lease_id, kind, date, electric_meter, water_meter, checklist, photos) VALUES (?, ?, ?, ?, ?, ?, ?, ?)",
    [
      ["insp_a101", "l_a101", "入住", addDaysISO(today, -280), 1820, 340, checklist(true), "[]"],
      ["insp_a102", "l_a102", "入住", addDaysISO(today, -170), 960, 210, checklist(true), "[]"],
      ["insp_b101", "l_b101", "入住", addDaysISO(today, -200), 2210, 410, checklist(true), "[]"],
      ["insp_b102", "l_b102", "入住", addDaysISO(today, -150), 1540, 188, checklist(true), "[]"],
      ["insp_b202", "l_b202", "入住", addDaysISO(today, -340), 3010, 520, checklist(true), "[]"],
      ["insp_c301", "l_c301", "入住", addDaysISO(today, -120), 740, 96, checklist(true), "[]"],
    ],
  );

  const compliance = JSON.stringify([
    { item: "已提供房客至少三日合約審閱期", ok: true },
    { item: "租金、押金與繳費週期已載明", ok: true },
    { item: "電費每度不超過台電當期平均電價", ok: true },
    { item: "修繕責任與提前終止條件已揭露", ok: true },
    { item: "禁止記載事項已排除", ok: true },
  ]);

  insert(
    `INSERT INTO contracts (id, lease_id, building_id, title, body, review_ack, compliance, tenant_signature, landlord_seal, signed_at, sealed_at, status)
     VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
    [
      ["c_a101", "l_a101", "b_lingya", "A101 住宅租賃契約", templateLingya, 1, compliance, "signed", 1, addDaysISO(today, -280), addDaysISO(today, -279), "已完成"],
      ["c_a102", "l_a102", "b_lingya", "A102 住宅租賃契約", templateLingya, 1, compliance, "signed", 1, addDaysISO(today, -170), addDaysISO(today, -169), "已完成"],
      ["c_a202", "l_a202", "b_lingya", "A202 住宅租賃契約", templateLingya, 1, compliance, "", 0, "", "", "待租客簽名"],
      ["c_b101", "l_b101", "b_zuoying", "B1-01 住宅租賃契約", templateZuoying, 1, compliance, "signed", 1, addDaysISO(today, -200), addDaysISO(today, -199), "已完成"],
      ["c_b102", "l_b102", "b_zuoying", "B1-02 住宅租賃契約", templateZuoying, 1, compliance, "signed", 1, addDaysISO(today, -150), addDaysISO(today, -149), "已完成"],
      ["c_b202", "l_b202", "b_zuoying", "B2-02 住宅租賃契約", templateZuoying, 1, compliance, "signed", 1, addDaysISO(today, -340), addDaysISO(today, -339), "已完成"],
      ["c_c301", "l_c301", "b_nanzi", "C301 住宅租賃契約", templateNanzi, 1, compliance, "signed", 1, addDaysISO(today, -120), addDaysISO(today, -119), "已完成"],
    ],
  );

  const billDefs: { id: string; lease: string; room: string; rent: number; dueDay: number }[] = [
    { id: "a101", lease: "l_a101", room: "r_a101", rent: 12000, dueDay: 5 },
    { id: "a102", lease: "l_a102", room: "r_a102", rent: 11500, dueDay: 5 },
    { id: "b101", lease: "l_b101", room: "r_b101", rent: 13500, dueDay: 8 },
    { id: "b102", lease: "l_b102", room: "r_b102", rent: 12800, dueDay: 8 },
    { id: "b202", lease: "l_b202", room: "r_b202", rent: 13000, dueDay: 8 },
    { id: "c301", lease: "l_c301", room: "r_c301", rent: 9800, dueDay: 10 },
  ];
  const history = [prev5, prev4, prev3, prev2, prev1];
  const billRows: unknown[][] = [];
  for (const b of billDefs) {
    for (const p of history) {
      billRows.push([`bill_${b.id}_${p}`, b.lease, b.room, p, b.rent, `${p}-${String(b.dueDay).padStart(2, "0")}`, "已入帳", `${p}-0${Math.min(b.dueDay, 9)}`]);
    }
  }
  // current month
  billRows.push([`bill_a101_${period}`, "l_a101", "r_a101", period, 12000, `${period}-05`, "已入帳", `${period}-04`]);
  billRows.push([`bill_a102_${period}`, "l_a102", "r_a102", period, 11500, `${period}-05`, "待審核", ""]);
  billRows.push([`bill_b101_${period}`, "l_b101", "r_b101", period, 13500, `${period}-08`, "已入帳", `${period}-07`]);
  billRows.push([`bill_b102_${period}`, "l_b102", "r_b102", period, 12800, `${period}-08`, "逾期", ""]);
  billRows.push([`bill_b202_${period}`, "l_b202", "r_b202", period, 13000, `${period}-08`, "待審核", ""]);
  billRows.push([`bill_c301_${period}`, "l_c301", "r_c301", period, 9800, `${period}-10`, "已入帳", `${period}-09`]);
  insert(
    "INSERT INTO bills (id, lease_id, room_id, period, amount, due_date, status, paid_at) VALUES (?, ?, ?, ?, ?, ?, ?, ?)",
    billRows,
  );

  const receiptSvg = (label: string) =>
    `data:image/svg+xml;utf8,${encodeURIComponent(
      `<svg xmlns='http://www.w3.org/2000/svg' width='320' height='180'><rect width='100%' height='100%' fill='#f8fafc'/><rect x='12' y='12' width='296' height='156' fill='white' stroke='#0f5c5c'/><text x='24' y='48' font-size='16' fill='#0f5c5c'>轉帳證明 ${label}</text><text x='24' y='84' font-size='13' fill='#334155'>示範收據影像</text></svg>`,
    )}`;

  insert(
    `INSERT INTO payment_proofs (id, bill_id, last5, amount, receipt_data, note, status, submitted_at, confirmed_by, confirmed_at)
     VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
    [
      ["proof_a102", `bill_a102_${period}`, "48291", 11500, receiptSvg("A102"), "已於超商轉帳", "待審核", `${today}T09:12:00`, "", ""],
      ["proof_b202", `bill_b202_${period}`, "77310", 13000, receiptSvg("B2-02"), "網銀轉帳", "待審核", `${today}T11:40:00`, "", ""],
    ],
  );

  const utilRows: unknown[][] = [];
  const meters: Record<string, { e: number; w: number; rate: number; waterMode: string; waterFixed: number; waterPrice: number }> = {
    r_a101: { e: 2100, w: 360, rate: 2.6, waterMode: "固定月費", waterFixed: 150, waterPrice: 12 },
    r_a102: { e: 1180, w: 228, rate: 2.6, waterMode: "依錶計費", waterFixed: 0, waterPrice: 12 },
    r_b101: { e: 2480, w: 430, rate: 2.6, waterMode: "固定月費", waterFixed: 180, waterPrice: 12 },
    r_b102: { e: 1760, w: 204, rate: 2.6, waterMode: "依錶計費", waterFixed: 0, waterPrice: 12 },
    r_b202: { e: 3290, w: 548, rate: 2.6, waterMode: "固定月費", waterFixed: 180, waterPrice: 12 },
    r_c301: { e: 910, w: 112, rate: 2.5, waterMode: "依錶計費", waterFixed: 0, waterPrice: 11 },
  };
  const leaseByRoom: Record<string, string> = {
    r_a101: "l_a101",
    r_a102: "l_a102",
    r_b101: "l_b101",
    r_b102: "l_b102",
    r_b202: "l_b202",
    r_c301: "l_c301",
  };
  for (const p of [prev2, prev1, period]) {
    for (const [roomId, m] of Object.entries(meters)) {
      const eUsage = 80 + (roomId.charCodeAt(2) % 40);
      const ePrev = m.e;
      const eCur = m.e + eUsage;
      m.e = eCur;
      utilRows.push([
        `u_e_${roomId}_${p}`,
        roomId,
        leaseByRoom[roomId],
        p,
        "電費",
        ePrev,
        eCur,
        eUsage,
        m.rate,
        Math.round(eUsage * m.rate),
        2.74,
        m.rate > 2.74 ? 1 : 0,
        "已開立",
        `${p}-12T10:00:00`,
      ]);
      if (m.waterMode === "固定月費") {
        utilRows.push([
          `u_w_${roomId}_${p}`,
          roomId,
          leaseByRoom[roomId],
          p,
          "水費",
          0,
          0,
          0,
          0,
          m.waterFixed,
          0,
          0,
          "已開立",
          `${p}-12T10:00:00`,
        ]);
      } else {
        const wUsage = 6 + (roomId.charCodeAt(3) % 4);
        const wPrev = m.w;
        const wCur = m.w + wUsage;
        m.w = wCur;
        utilRows.push([
          `u_w_${roomId}_${p}`,
          roomId,
          leaseByRoom[roomId],
          p,
          "水費",
          wPrev,
          wCur,
          wUsage,
          m.waterPrice,
          Math.round(wUsage * m.waterPrice),
          0,
          0,
          "已開立",
          `${p}-12T10:00:00`,
        ]);
      }
    }
  }
  insert(
    `INSERT INTO utilities (id, room_id, lease_id, period, kind, prev_reading, current_reading, usage, unit_price, amount, taipower_cap, over_cap, status, created_at)
     VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
    utilRows,
  );

  insert("INSERT INTO deposits (id, lease_id, amount, status, received_at) VALUES (?, ?, ?, ?, ?)", [
    ["d_a101", "l_a101", 24000, "保管中", addDaysISO(today, -280)],
    ["d_a102", "l_a102", 23000, "保管中", addDaysISO(today, -170)],
    ["d_a202", "l_a202", 23600, "保管中", today],
    ["d_b101", "l_b101", 27000, "保管中", addDaysISO(today, -200)],
    ["d_b102", "l_b102", 25600, "保管中", addDaysISO(today, -150)],
    ["d_b202", "l_b202", 26000, "保管中", addDaysISO(today, -340)],
    ["d_c301", "l_c301", 19600, "保管中", addDaysISO(today, -120)],
  ]);

  insert("INSERT INTO vendors (id, name, specialty, phone) VALUES (?, ?, ?, ?)", [
    ["v_ac", "高雄涼夏冷氣行", "空調", "07-331-2200"],
    ["v_plumb", "港都水電工程", "水電", "07-552-1188"],
    ["v_lock", "左營安心鎖印", "門鎖", "07-581-0099"],
  ]);

  insert(
    `INSERT INTO repairs (id, room_id, lease_id, title, description, status, priority, source, vendor_id, quoted_cost, actual_cost, cost_bearer, created_at, completed_at)
     VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
    [
      ["rp1", "r_a101", "l_a101", "冷氣不冷", "主臥冷氣運轉有風但不冷，疑似冷媒不足。", "處理中", "高", "租客通報", "v_ac", 3500, 0, "房東負擔", `${addDaysISO(today, -2)}T14:20:00`, ""],
      ["rp2", "r_b102", "l_b102", "浴室排水緩慢", "淋浴後積水，懷疑毛髮堵塞。", "待處理", "一般", "租客通報", "", 0, 0, "房客負擔", `${addDaysISO(today, -1)}T19:05:00`, ""],
      ["rp3", "r_c301", "l_c301", "大門門鎖卡頓", "鑰匙轉動不順，已更換鎖心。", "已完成", "一般", "租客通報", "v_lock", 1600, 1800, "公司負擔", `${addDaysISO(today, -12)}T10:00:00`, `${addDaysISO(today, -10)}T16:30:00`],
    ],
  );

  insert(
    "INSERT INTO expenses (id, building_id, category, amount, date, note, repair_id, bearer) VALUES (?, ?, ?, ?, ?, ?, ?, ?)",
    [
      ["ex1", "b_nanzi", "修繕", 1800, addDaysISO(today, -10), "C301 門鎖更換（公司負擔）", "rp3", "公司負擔"],
      ["ex2", "b_lingya", "公共清潔", 2400, `${period}-03`, "苓雅文化苑公共區域清潔", "", "營運費用"],
      ["ex3", "b_zuoying", "公共電費", 1860, `${period}-06`, "左營巨蛋宅梯間與走廊電費", "", "房東負擔"],
      ["ex4", "b_lingya", "修繕", 1200, `${prev1}-18`, "A201 空房燈具更換", "", "房東負擔"],
      ["ex5", "b_nanzi", "網路", 999, `${period}-01`, "楠梓科技居公共 Wi-Fi", "", "營運費用"],
    ],
  );

  insert("INSERT INTO messages (id, tenant_id, from_role, body, created_at, read) VALUES (?, ?, ?, ?, ?, ?)", [
    ["m1", "t_hoa", "tenant", "您好，這個月房租我已經轉帳，再麻煩協助確認，謝謝。", `${today}T09:15:00`, 0],
    ["m2", "t_james", "tenant", "Hi, I have not received the overdue reminder details. Could you confirm the amount due?", `${addDaysISO(today, -1)}T21:10:00`, 0],
    ["m3", "t_mei", "admin", "陳小姐您好，冷氣報修已派工，師傅預計明日上午到府。", `${today}T08:40:00`, 1],
    ["m4", "t_ya", "tenant", "租約下個月到期，想了解續約租金是否維持不變。", `${addDaysISO(today, -3)}T18:22:00`, 0],
    ["m5", "t_nam", "admin", "門鎖已更換完成，新鑰匙請向楠梓窗口領取。", `${addDaysISO(today, -10)}T17:00:00`, 1],
  ]);

  insert("INSERT INTO announcements (id, building_id, title, body, created_at) VALUES (?, ?, ?, ?, ?)", [
    ["an1", "b_lingya", "十二月公共區域清潔通知", "本月 28 日上午進行樓梯間與頂樓清潔，請住戶配合勿堆置雜物。", `${today}T08:00:00`],
    ["an2", "b_zuoying", "消防安檢提醒", "管委會將於月底進行消防設備巡檢，請保持逃生通道暢通。", `${addDaysISO(today, -4)}T10:00:00`],
    ["an3", "b_nanzi", "門禁系統更新", "楠梓科技居門禁將於週末升級，新卡片已陸續發放。", `${addDaysISO(today, -6)}T09:30:00`],
  ]);

  insert("INSERT INTO line_templates (id, key, title, content) VALUES (?, ?, ?, ?)", [
    ["lt1", "checkin", "入住通知", "【房管家入住通知】{tenant} 您好，歡迎入住 {building} {room}。租期 {start} 至 {end}，月租 NT$ {rent}。專屬登入碼：{code}。如有問題請回覆本訊息。"],
    ["lt2", "rent", "每月繳費", "【房管家繳費通知】{tenant} 您好，{period} 租金 NT$ {amount}，請於 {due} 前完成轉帳。匯款後請至租客入口上傳證明（帳號末五碼）。"],
    ["lt3", "overdue", "逾期催繳", "【房管家逾期提醒】{tenant} 您好，{period} 租金 NT$ {amount} 已逾期，請儘速完成繳納並上傳轉帳證明，以免影響租約權益。"],
    ["lt4", "utility", "電水費通知", "【房管家水電通知】{tenant} 您好，{period} 電費 NT$ {electric}、水費 NT$ {water}，合計 NT$ {total}。電費單價未超過台電當期平均電價。"],
    ["lt5", "renew", "續約提醒", "【房管家續約提醒】{tenant} 您好，您的租約將於 {end} 到期（剩餘 {days} 天）。若有續約意願請於期限前回覆，我們將安排條件確認。"],
  ]);

  const settings: Record<string, string> = {
    companyName: "房管家興業有限公司",
    companyPhone: "07-338-1688",
    companyAddress: "高雄市苓雅區四維三路 100 號 8 樓",
    managementFeeRate: "0.10",
    taipowerCap: "2.74",
    invoiceTaxRate: "0.05",
    lineChannelId: "",
    lineWebhookUrl: "",
    confirmerName: "總部會計 吳佩珊",
  };
  const s = db.prepare("INSERT INTO settings (key, value) VALUES (?, ?)");
  for (const [k, v] of Object.entries(settings)) s.run(k, v);
}
