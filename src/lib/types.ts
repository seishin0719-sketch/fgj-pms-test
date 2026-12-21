export type Role = "admin" | "partner" | "owner" | "tenant";

export type RoomStatus = "已出租" | "空房" | "簽約中" | "已預訂" | "維修中";
export type LeaseStatus =
  | "待確認"
  | "有效"
  | "待租客簽名"
  | "待房東加章"
  | "已解約"
  | "已封存";
export type PaymentCycle = "月繳" | "季繳" | "半年繳" | "年繳";
export type BillStatus = "待繳" | "待審核" | "已入帳" | "逾期";
export type DepositStatus = "保管中" | "結算中" | "已退還";
export type RepairStatus = "待處理" | "處理中" | "已完成";
export type RepairPriority = "一般" | "高";
export type CostBearer = "房東負擔" | "房客負擔" | "公司負擔";
export type WaterMode = "固定月費" | "依錶計費";
export type UtilityKind = "電費" | "水費";
export type Lang = "zh-TW" | "en" | "vi" | "th" | "id";

export interface Partner {
  id: string;
  name: string;
  phone: string;
  email: string;
}

export interface Building {
  id: string;
  name: string;
  address: string;
  district: string;
  partnerId: string;
  contractTemplate: string;
  notes: string;
}

export interface Shareholder {
  id: string;
  name: string;
  phone: string;
  viewingCode: string;
}

export interface Ownership {
  buildingId: string;
  shareholderId: string;
  percent: number;
}

export interface Room {
  id: string;
  buildingId: string;
  roomNo: string;
  roomType: string;
  monthlyRent: number;
  paymentCycle: PaymentCycle;
  status: RoomStatus;
  partnerId: string;
}

export interface Tenant {
  id: string;
  name: string;
  phone: string;
  email: string;
  nationality: string;
  language: Lang;
  accessCode: string;
  fileCode: string;
}

export interface Lease {
  id: string;
  roomId: string;
  tenantId: string;
  startDate: string;
  endDate: string;
  monthlyRent: number;
  deposit: number;
  paymentCycle: PaymentCycle;
  dueDay: number;
  status: LeaseStatus;
  electricRate: number;
  waterMode: WaterMode;
  waterFixed: number;
  waterUnitPrice: number;
  notes: string;
}

export interface Screening {
  leaseId: string;
  occupation: string;
  company: string;
  emergencyName: string;
  emergencyPhone: string;
  creditScore: number;
  notes: string;
}

export interface Inspection {
  id: string;
  leaseId: string;
  kind: "入住" | "退房";
  date: string;
  electricMeter: number;
  waterMeter: number;
  checklist: { item: string; ok: boolean; note: string }[];
  photos: string[];
}

export interface Contract {
  id: string;
  leaseId: string;
  buildingId: string;
  title: string;
  body: string;
  reviewAck: boolean;
  compliance: { item: string; ok: boolean }[];
  tenantSignature: string;
  landlordSeal: boolean;
  signedAt: string;
  sealedAt: string;
  status: string;
}

export interface Bill {
  id: string;
  leaseId: string;
  roomId: string;
  period: string;
  amount: number;
  dueDate: string;
  status: BillStatus;
  paidAt: string;
}

export interface PaymentProof {
  id: string;
  billId: string;
  last5: string;
  amount: number;
  receiptData: string;
  note: string;
  status: "待審核" | "已核對" | "退回";
  submittedAt: string;
  confirmedBy: string;
  confirmedAt: string;
}

export interface UtilityBill {
  id: string;
  roomId: string;
  leaseId: string;
  period: string;
  kind: UtilityKind;
  prevReading: number;
  currentReading: number;
  usage: number;
  unitPrice: number;
  amount: number;
  taipowerCap: number;
  overCap: boolean;
  status: string;
  createdAt: string;
}

export interface Deposit {
  id: string;
  leaseId: string;
  amount: number;
  status: DepositStatus;
  receivedAt: string;
}

export interface SettlementItem {
  name: string;
  amount: number;
}

export interface Settlement {
  id: string;
  leaseId: string;
  depositAmount: number;
  unpaidRent: number;
  electricCharge: number;
  waterCharge: number;
  deductions: SettlementItem[];
  refundAmount: number;
  createdAt: string;
  createdBy: string;
}

export interface Vendor {
  id: string;
  name: string;
  specialty: string;
  phone: string;
}

export interface Repair {
  id: string;
  roomId: string;
  leaseId: string;
  title: string;
  description: string;
  status: RepairStatus;
  priority: RepairPriority;
  source: "租客通報" | "房東建立" | "總部建立";
  vendorId: string;
  quotedCost: number;
  actualCost: number;
  costBearer: CostBearer | "";
  createdAt: string;
  completedAt: string;
}

export interface Expense {
  id: string;
  buildingId: string;
  category: string;
  amount: number;
  date: string;
  note: string;
  repairId: string;
  bearer: CostBearer | "營運費用";
}

export interface Message {
  id: string;
  tenantId: string;
  fromRole: string;
  body: string;
  createdAt: string;
  read: boolean;
}

export interface Announcement {
  id: string;
  buildingId: string;
  title: string;
  body: string;
  createdAt: string;
}

export interface LineTemplate {
  id: string;
  key: string;
  title: string;
  content: string;
}

export interface Settings {
  companyName: string;
  companyPhone: string;
  companyAddress: string;
  managementFeeRate: number;
  taipowerCap: number;
  invoiceTaxRate: number;
  lineChannelId: string;
  lineWebhookUrl: string;
  confirmerName: string;
}

export interface Session {
  role: Role;
  partnerId?: string;
  shareholderId?: string;
  tenantId?: string;
}

export interface BootstrapPayload {
  session: Session;
  today: string;
  settings: Settings;
  partners: Partner[];
  buildings: Building[];
  shareholders: Shareholder[];
  ownership: Ownership[];
  rooms: Room[];
  tenants: Tenant[];
  leases: Lease[];
  screenings: Screening[];
  inspections: Inspection[];
  contracts: Contract[];
  bills: Bill[];
  proofs: PaymentProof[];
  utilities: UtilityBill[];
  deposits: Deposit[];
  settlements: Settlement[];
  vendors: Vendor[];
  repairs: Repair[];
  expenses: Expense[];
  messages: Message[];
  announcements: Announcement[];
  lineTemplates: LineTemplate[];
}
