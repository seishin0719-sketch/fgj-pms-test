import Database from "better-sqlite3";
import fs from "fs";
import path from "path";
import { seedDatabase } from "./seed";

const DATA_DIR = path.join(process.cwd(), "data");
const DB_PATH = path.join(DATA_DIR, "fangguanjia.db");

declare global {
  var __fgjDb: Database.Database | undefined;
}

export function getDb(): Database.Database {
  if (global.__fgjDb) return global.__fgjDb;
  if (!fs.existsSync(DATA_DIR)) fs.mkdirSync(DATA_DIR, { recursive: true });
  const db = new Database(DB_PATH);
  db.pragma("journal_mode = WAL");
  db.pragma("foreign_keys = ON");
  initSchema(db);
  const count = db.prepare("SELECT COUNT(*) AS c FROM buildings").get() as { c: number };
  if (count.c === 0) seedDatabase(db);
  global.__fgjDb = db;
  return db;
}

export function resetDatabase(): void {
  const db = getDb();
  db.exec(`
    DELETE FROM audit_logs;
    DELETE FROM line_templates;
    DELETE FROM settings;
    DELETE FROM announcements;
    DELETE FROM messages;
    DELETE FROM expenses;
    DELETE FROM repairs;
    DELETE FROM vendors;
    DELETE FROM settlements;
    DELETE FROM deposits;
    DELETE FROM utilities;
    DELETE FROM payment_proofs;
    DELETE FROM bills;
    DELETE FROM contracts;
    DELETE FROM inspections;
    DELETE FROM screenings;
    DELETE FROM leases;
    DELETE FROM tenants;
    DELETE FROM rooms;
    DELETE FROM ownership;
    DELETE FROM shareholders;
    DELETE FROM buildings;
    DELETE FROM partners;
  `);
  seedDatabase(db);
}

function initSchema(db: Database.Database) {
  db.exec(`
    CREATE TABLE IF NOT EXISTS partners (
      id TEXT PRIMARY KEY,
      name TEXT NOT NULL,
      phone TEXT,
      email TEXT
    );
    CREATE TABLE IF NOT EXISTS buildings (
      id TEXT PRIMARY KEY,
      name TEXT NOT NULL,
      address TEXT,
      district TEXT,
      partner_id TEXT,
      contract_template TEXT,
      notes TEXT
    );
    CREATE TABLE IF NOT EXISTS shareholders (
      id TEXT PRIMARY KEY,
      name TEXT NOT NULL,
      phone TEXT,
      viewing_code TEXT UNIQUE
    );
    CREATE TABLE IF NOT EXISTS ownership (
      building_id TEXT,
      shareholder_id TEXT,
      percent REAL,
      PRIMARY KEY (building_id, shareholder_id)
    );
    CREATE TABLE IF NOT EXISTS rooms (
      id TEXT PRIMARY KEY,
      building_id TEXT,
      room_no TEXT,
      room_type TEXT,
      monthly_rent INTEGER,
      payment_cycle TEXT,
      status TEXT,
      partner_id TEXT
    );
    CREATE TABLE IF NOT EXISTS tenants (
      id TEXT PRIMARY KEY,
      name TEXT NOT NULL,
      phone TEXT,
      email TEXT,
      nationality TEXT,
      language TEXT,
      access_code TEXT UNIQUE,
      file_code TEXT
    );
    CREATE TABLE IF NOT EXISTS leases (
      id TEXT PRIMARY KEY,
      room_id TEXT,
      tenant_id TEXT,
      start_date TEXT,
      end_date TEXT,
      monthly_rent INTEGER,
      deposit INTEGER,
      payment_cycle TEXT,
      due_day INTEGER,
      status TEXT,
      electric_rate REAL,
      water_mode TEXT,
      water_fixed INTEGER,
      water_unit_price REAL,
      notes TEXT
    );
    CREATE TABLE IF NOT EXISTS screenings (
      lease_id TEXT PRIMARY KEY,
      occupation TEXT,
      company TEXT,
      emergency_name TEXT,
      emergency_phone TEXT,
      credit_score INTEGER,
      notes TEXT
    );
    CREATE TABLE IF NOT EXISTS inspections (
      id TEXT PRIMARY KEY,
      lease_id TEXT,
      kind TEXT,
      date TEXT,
      electric_meter REAL,
      water_meter REAL,
      checklist TEXT,
      photos TEXT
    );
    CREATE TABLE IF NOT EXISTS contracts (
      id TEXT PRIMARY KEY,
      lease_id TEXT,
      building_id TEXT,
      title TEXT,
      body TEXT,
      review_ack INTEGER,
      compliance TEXT,
      tenant_signature TEXT,
      landlord_seal INTEGER,
      signed_at TEXT,
      sealed_at TEXT,
      status TEXT
    );
    CREATE TABLE IF NOT EXISTS bills (
      id TEXT PRIMARY KEY,
      lease_id TEXT,
      room_id TEXT,
      period TEXT,
      amount INTEGER,
      due_date TEXT,
      status TEXT,
      paid_at TEXT
    );
    CREATE TABLE IF NOT EXISTS payment_proofs (
      id TEXT PRIMARY KEY,
      bill_id TEXT,
      last5 TEXT,
      amount INTEGER,
      receipt_data TEXT,
      note TEXT,
      status TEXT,
      submitted_at TEXT,
      confirmed_by TEXT,
      confirmed_at TEXT
    );
    CREATE TABLE IF NOT EXISTS utilities (
      id TEXT PRIMARY KEY,
      room_id TEXT,
      lease_id TEXT,
      period TEXT,
      kind TEXT,
      prev_reading REAL,
      current_reading REAL,
      usage REAL,
      unit_price REAL,
      amount INTEGER,
      taipower_cap REAL,
      over_cap INTEGER,
      status TEXT,
      created_at TEXT
    );
    CREATE TABLE IF NOT EXISTS deposits (
      id TEXT PRIMARY KEY,
      lease_id TEXT,
      amount INTEGER,
      status TEXT,
      received_at TEXT
    );
    CREATE TABLE IF NOT EXISTS settlements (
      id TEXT PRIMARY KEY,
      lease_id TEXT,
      deposit_amount INTEGER,
      unpaid_rent INTEGER,
      electric_charge INTEGER,
      water_charge INTEGER,
      deductions TEXT,
      refund_amount INTEGER,
      created_at TEXT,
      created_by TEXT
    );
    CREATE TABLE IF NOT EXISTS vendors (
      id TEXT PRIMARY KEY,
      name TEXT,
      specialty TEXT,
      phone TEXT
    );
    CREATE TABLE IF NOT EXISTS repairs (
      id TEXT PRIMARY KEY,
      room_id TEXT,
      lease_id TEXT,
      title TEXT,
      description TEXT,
      status TEXT,
      priority TEXT,
      source TEXT,
      vendor_id TEXT,
      quoted_cost INTEGER,
      actual_cost INTEGER,
      cost_bearer TEXT,
      created_at TEXT,
      completed_at TEXT
    );
    CREATE TABLE IF NOT EXISTS expenses (
      id TEXT PRIMARY KEY,
      building_id TEXT,
      category TEXT,
      amount INTEGER,
      date TEXT,
      note TEXT,
      repair_id TEXT,
      bearer TEXT
    );
    CREATE TABLE IF NOT EXISTS messages (
      id TEXT PRIMARY KEY,
      tenant_id TEXT,
      from_role TEXT,
      body TEXT,
      created_at TEXT,
      read INTEGER
    );
    CREATE TABLE IF NOT EXISTS announcements (
      id TEXT PRIMARY KEY,
      building_id TEXT,
      title TEXT,
      body TEXT,
      created_at TEXT
    );
    CREATE TABLE IF NOT EXISTS line_templates (
      id TEXT PRIMARY KEY,
      key TEXT,
      title TEXT,
      content TEXT
    );
    CREATE TABLE IF NOT EXISTS settings (
      key TEXT PRIMARY KEY,
      value TEXT
    );
    CREATE TABLE IF NOT EXISTS audit_logs (
      id TEXT PRIMARY KEY,
      action TEXT,
      detail TEXT,
      created_at TEXT
    );
  `);
}
