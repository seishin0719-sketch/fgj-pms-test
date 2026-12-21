import type { Lang } from "./types";

type Dict = Record<string, string>;

const zh: Dict = {
  portal: "租客入口",
  home: "我的租屋",
  bills: "租金帳單",
  utilities: "水電費",
  repairs: "報修",
  contract: "電子合約",
  messages: "訊息",
  faq: "智能客服",
  rent: "月租",
  due: "繳費日",
  expiry: "租約到期",
  uploadProof: "上傳繳費證明",
  last5: "帳號末五碼",
  amount: "金額",
  submit: "送出",
  newRepair: "提出報修",
  title: "標題",
  desc: "說明",
  send: "送出訊息",
  ask: "輸入問題",
  language: "語言",
  logout: "離開入口",
  status: "狀態",
  period: "帳期",
  electric: "電費",
  water: "水費",
  sign: "簽名",
  announcements: "社區公告",
  welcome: "歡迎回來",
  paid: "已入帳",
  pending: "待繳",
  reviewing: "待審核",
  overdue: "逾期",
};

const en: Dict = {
  portal: "Tenant Portal",
  home: "My Lease",
  bills: "Rent Bills",
  utilities: "Utilities",
  repairs: "Repairs",
  contract: "E-Contract",
  messages: "Messages",
  faq: "Smart Help",
  rent: "Monthly rent",
  due: "Due day",
  expiry: "Lease expiry",
  uploadProof: "Upload payment proof",
  last5: "Last 5 digits",
  amount: "Amount",
  submit: "Submit",
  newRepair: "New repair request",
  title: "Title",
  desc: "Description",
  send: "Send message",
  ask: "Ask a question",
  language: "Language",
  logout: "Leave portal",
  status: "Status",
  period: "Period",
  electric: "Electricity",
  water: "Water",
  sign: "Sign",
  announcements: "Building notices",
  welcome: "Welcome back",
  paid: "Paid",
  pending: "Due",
  reviewing: "Under review",
  overdue: "Overdue",
};

const vi: Dict = {
  portal: "Cổng người thuê",
  home: "Hợp đồng của tôi",
  bills: "Hóa đơn tiền nhà",
  utilities: "Điện nước",
  repairs: "Sửa chữa",
  contract: "Hợp đồng điện tử",
  messages: "Tin nhắn",
  faq: "Hỗ trợ thông minh",
  rent: "Tiền nhà hàng tháng",
  due: "Ngày đến hạn",
  expiry: "Ngày hết hạn",
  uploadProof: "Tải lên chứng từ thanh toán",
  last5: "5 số cuối tài khoản",
  amount: "Số tiền",
  submit: "Gửi",
  newRepair: "Yêu cầu sửa chữa",
  title: "Tiêu đề",
  desc: "Mô tả",
  send: "Gửi tin nhắn",
  ask: "Nhập câu hỏi",
  language: "Ngôn ngữ",
  logout: "Thoát",
  status: "Trạng thái",
  period: "Kỳ",
  electric: "Tiền điện",
  water: "Tiền nước",
  sign: "Ký tên",
  announcements: "Thông báo tòa nhà",
  welcome: "Chào mừng trở lại",
  paid: "Đã vào sổ",
  pending: "Chưa đóng",
  reviewing: "Đang đối soát",
  overdue: "Quá hạn",
};

const th: Dict = {
  portal: "พอร์ทัลผู้เช่า",
  home: "สัญญาของฉัน",
  bills: "บิลค่าเช่า",
  utilities: "ค่าน้ำค่าไฟ",
  repairs: "แจ้งซ่อม",
  contract: "สัญญาอิเล็กทรอนิกส์",
  messages: "ข้อความ",
  faq: "ผู้ช่วยอัจฉริยะ",
  rent: "ค่าเช่ารายเดือน",
  due: "วันครบกำหนด",
  expiry: "วันหมดสัญญา",
  uploadProof: "อัปโหลดหลักฐานการชำระ",
  last5: "เลขบัญชี 5 ตัวท้าย",
  amount: "จำนวนเงิน",
  submit: "ส่ง",
  newRepair: "แจ้งซ่อมใหม่",
  title: "หัวข้อ",
  desc: "รายละเอียด",
  send: "ส่งข้อความ",
  ask: "พิมพ์คำถาม",
  language: "ภาษา",
  logout: "ออกจากระบบ",
  status: "สถานะ",
  period: "งวด",
  electric: "ค่าไฟ",
  water: "ค่าน้ำ",
  sign: "ลงนาม",
  announcements: "ประกาศอาคาร",
  welcome: "ยินดีต้อนรับ",
  paid: "รับชำระแล้ว",
  pending: "ค้างชำระ",
  reviewing: "รอตรวจสอบ",
  overdue: "เกินกำหนด",
};

const id: Dict = {
  portal: "Portal Penyewa",
  home: "Sewa Saya",
  bills: "Tagihan Sewa",
  utilities: "Listrik & Air",
  repairs: "Perbaikan",
  contract: "Kontrak Elektronik",
  messages: "Pesan",
  faq: "Bantuan Pintar",
  rent: "Sewa bulanan",
  due: "Tanggal jatuh tempo",
  expiry: "Akhir kontrak",
  uploadProof: "Unggah bukti bayar",
  last5: "5 digit terakhir",
  amount: "Jumlah",
  submit: "Kirim",
  newRepair: "Ajukan perbaikan",
  title: "Judul",
  desc: "Deskripsi",
  send: "Kirim pesan",
  ask: "Tulis pertanyaan",
  language: "Bahasa",
  logout: "Keluar",
  status: "Status",
  period: "Periode",
  electric: "Listrik",
  water: "Air",
  sign: "Tanda tangan",
  announcements: "Pengumuman gedung",
  welcome: "Selamat datang kembali",
  paid: "Lunas",
  pending: "Belum bayar",
  reviewing: "Sedang dicek",
  overdue: "Terlambat",
};

const maps: Record<Lang, Dict> = { "zh-TW": zh, en, vi, th, id };

export function t(lang: Lang, key: string): string {
  return maps[lang][key] ?? zh[key] ?? key;
}

export const LANGS: { id: Lang; label: string }[] = [
  { id: "zh-TW", label: "繁體中文" },
  { id: "en", label: "English" },
  { id: "vi", label: "Tiếng Việt" },
  { id: "th", label: "ภาษาไทย" },
  { id: "id", label: "Bahasa Indonesia" },
];

export function answerFaq(
  lang: Lang,
  q: string,
  ctx: {
    tenant: string;
    rent: number;
    dueDay: number;
    electricRate: number;
    waterRule: string;
    expiry: string;
    building: string;
    room: string;
  },
): string {
  const text = q.toLowerCase();
  const rent = `NT$ ${ctx.rent.toLocaleString()}`;
  const hit = (...keys: string[]) => keys.some((k) => text.includes(k));

  if (hit("租金", "房租", "rent", "tiền nhà", "ค่าเช่า", "sewa")) {
    return pick(lang, {
      "zh-TW": `${ctx.tenant} 您好，您承租 ${ctx.building} ${ctx.room}，月租為 ${rent}，每月 ${ctx.dueDay} 日前繳納。`,
      en: `Hello ${ctx.tenant}, your rent for ${ctx.building} ${ctx.room} is ${rent}, due on day ${ctx.dueDay} of each month.`,
      vi: `Xin chào ${ctx.tenant}, tiền nhà ${ctx.building} ${ctx.room} là ${rent}, hạn đóng ngày ${ctx.dueDay} hàng tháng.`,
      th: `สวัสดี ${ctx.tenant} ค่าเช่า ${ctx.building} ${ctx.room} คือ ${rent} ครบกำหนดวันที่ ${ctx.dueDay} ของทุกเดือน`,
      id: `Halo ${ctx.tenant}, sewa ${ctx.building} ${ctx.room} adalah ${rent}, jatuh tempo tanggal ${ctx.dueDay} setiap bulan.`,
    });
  }
  if (hit("電", "electric", "điện", "ไฟ", "listrik")) {
    return pick(lang, {
      "zh-TW": `您的約定電費單價為每度 NT$ ${ctx.electricRate}，且不得超過台電當期每度平均電價。`,
      en: `Your electricity rate is NT$ ${ctx.electricRate} per kWh and will not exceed Taipower's current average price.`,
      vi: `Đơn giá điện của bạn là NT$ ${ctx.electricRate}/kWh và không vượt giá trung bình kỳ này của Taipower.`,
      th: `อัตราค่าไฟของคุณคือ NT$ ${ctx.electricRate} ต่อหน่วย และไม่เกินราคาเฉลี่ยของการไฟฟ้า`,
      id: `Tarif listrik Anda NT$ ${ctx.electricRate} per kWh dan tidak melebihi harga rata-rata Taipower periode ini.`,
    });
  }
  if (hit("水", "water", "nước", "น้ำ", "air")) {
    return pick(lang, {
      "zh-TW": `您的水費規則為：${ctx.waterRule}。`,
      en: `Your water billing rule is: ${ctx.waterRule}.`,
      vi: `Quy định tiền nước của bạn: ${ctx.waterRule}.`,
      th: `กฎค่าน้ำของคุณคือ: ${ctx.waterRule}`,
      id: `Aturan tagihan air Anda: ${ctx.waterRule}.`,
    });
  }
  if (hit("到期", "續約", "expir", "renew", "hết hạn", "หมดสัญญา", "kontrak")) {
    return pick(lang, {
      "zh-TW": `您的租約到期日為 ${ctx.expiry}。如需續約，請於到期前透過訊息中心回覆。`,
      en: `Your lease expires on ${ctx.expiry}. Please reply in Messages if you wish to renew.`,
      vi: `Hợp đồng của bạn hết hạn ngày ${ctx.expiry}. Nếu muốn gia hạn, hãy nhắn lại trước hạn.`,
      th: `สัญญาของคุณหมดอายุวันที่ ${ctx.expiry} หากต้องการต่อสัญญา กรุณาตอบกลับก่อนกำหนด`,
      id: `Kontrak Anda berakhir pada ${ctx.expiry}. Jika ingin perpanjang, balas melalui pesan sebelum tanggal tersebut.`,
    });
  }
  if (hit("報修", "修", "repair", "sửa", "ซ่อม", "perbaikan")) {
    return pick(lang, {
      "zh-TW": "請至「報修」頁填寫標題與說明，總部會派工並更新進度。緊急漏水或停電請同時電話聯繫管理窗口。",
      en: "Open Repairs, enter a title and description, and we will assign a vendor. For urgent leaks or power loss, also call the management desk.",
      vi: "Vào mục Sửa chữa, điền tiêu đề và mô tả. Sự cố khẩn cấp hãy gọi thêm cho ban quản lý.",
      th: "ไปที่หน้าแจ้งซ่อม กรอกหัวข้อและรายละเอียด หากฉุกเฉินกรุณาโทรหาฝ่ายจัดการด้วย",
      id: "Buka menu Perbaikan, isi judul dan deskripsi. Untuk keadaan darurat, hubungi juga meja pengelola.",
    });
  }
  return pick(lang, {
    "zh-TW": `我可以依您的租約回答租金（${rent}）、繳費日（每月 ${ctx.dueDay} 日）、電費單價、水費規則、報修流程與到期日（${ctx.expiry}）。`,
    en: `I can answer from your lease: rent ${rent}, due day ${ctx.dueDay}, electricity rate, water rule, repair steps, and expiry ${ctx.expiry}.`,
    vi: `Tôi có thể trả lời theo hợp đồng: tiền nhà ${rent}, hạn ngày ${ctx.dueDay}, giá điện, tiền nước, sửa chữa và ngày hết hạn ${ctx.expiry}.`,
    th: `ฉันตอบได้ตามสัญญา: ค่าเช่า ${rent} วันครบกำหนด ${ctx.dueDay} ค่าไฟ ค่าน้ำ การแจ้งซ่อม และวันหมดสัญญา ${ctx.expiry}`,
    id: `Saya dapat menjawab sesuai kontrak: sewa ${rent}, jatuh tempo tanggal ${ctx.dueDay}, tarif listrik, air, perbaikan, dan akhir kontrak ${ctx.expiry}.`,
  });
}

function pick(lang: Lang, map: Record<Lang, string>) {
  return map[lang];
}

export function billStatusLabel(lang: Lang, status: string) {
  if (status === "已入帳") return t(lang, "paid");
  if (status === "待審核") return t(lang, "reviewing");
  if (status === "逾期") return t(lang, "overdue");
  if (status === "待繳") return t(lang, "pending");
  return status;
}
