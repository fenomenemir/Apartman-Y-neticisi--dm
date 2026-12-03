import fs from 'fs';
import path from 'path';
import initSqlJs, { Database } from 'sql.js';

const DB_PATH = process.env.DB_PATH || path.join(process.cwd(), 'apartman.sqlite');

let db: Database | null = null;

export async function getDb(): Promise<Database> {
  if (db) return db;

  const SQL = await initSqlJs();
  
  if (fs.existsSync(DB_PATH)) {
    const filebuffer = fs.readFileSync(DB_PATH);
    db = new SQL.Database(filebuffer);
  } else {
    db = new SQL.Database();
    saveDb();
  }

  initSchema(db);
  return db;
}

export function saveDb(): void {
  if (!db) return;
  const data = db.export();
  const buffer = Buffer.from(data);
  fs.writeFileSync(DB_PATH, buffer);
}

function initSchema(database: Database) {
  database.run(`
    CREATE TABLE IF NOT EXISTS settings (
      id TEXT PRIMARY KEY,
      building_name TEXT,
      address TEXT,
      total_units INTEGER,
      initial_balance REAL,
      monthly_due REAL,
      due_day INTEGER,
      late_fee_percent REAL,
      bank_name TEXT,
      iban TEXT,
      account_holder TEXT,
      logo_url TEXT,
      voting_rule TEXT,
      doc_permissions TEXT,
      theme TEXT,
      initialized INTEGER
    );

    CREATE TABLE IF NOT EXISTS users (
      id TEXT PRIMARY KEY,
      username TEXT UNIQUE,
      phone TEXT UNIQUE,
      email TEXT,
      full_name TEXT,
      password_hash TEXT,
      role TEXT,
      active INTEGER,
      created_at TEXT
    );

    CREATE TABLE IF NOT EXISTS units (
      id TEXT PRIMARY KEY,
      unit_number INTEGER UNIQUE,
      floor INTEGER,
      resident_type TEXT,
      owner_name TEXT,
      owner_phone TEXT,
      tenant_name TEXT,
      tenant_phone TEXT,
      resident_count INTEGER,
      custom_due REAL,
      active INTEGER,
      notes TEXT
    );

    CREATE TABLE IF NOT EXISTS unit_users (
      id TEXT PRIMARY KEY,
      unit_id TEXT,
      user_id TEXT
    );

    CREATE TABLE IF NOT EXISTS monthly_dues (
      id TEXT PRIMARY KEY,
      month_year TEXT,
      unit_id TEXT,
      amount REAL,
      due_date TEXT,
      status TEXT,
      paid_amount REAL,
      remaining_amount REAL,
      created_at TEXT
    );

    CREATE TABLE IF NOT EXISTS payments (
      id TEXT PRIMARY KEY,
      due_id TEXT,
      unit_id TEXT,
      user_id TEXT,
      amount REAL,
      payment_type TEXT,
      payment_date TEXT,
      note TEXT,
      receipt_url TEXT,
      status TEXT,
      rejection_reason TEXT,
      processed_by TEXT,
      created_at TEXT
    );

    CREATE TABLE IF NOT EXISTS cash_transactions (
      id TEXT PRIMARY KEY,
      transaction_type TEXT,
      category TEXT,
      title TEXT,
      description TEXT,
      amount REAL,
      transaction_date TEXT,
      receipt_url TEXT,
      added_by_user_id TEXT,
      status TEXT,
      cancellation_reason TEXT,
      balance_after REAL,
      created_at TEXT
    );

    CREATE TABLE IF NOT EXISTS expenses (
      id TEXT PRIMARY KEY,
      category TEXT,
      title TEXT,
      description TEXT,
      amount REAL,
      payment_method TEXT,
      vendor TEXT,
      transaction_date TEXT,
      receipt_url TEXT,
      is_recurring INTEGER,
      status TEXT,
      created_at TEXT
    );

    CREATE TABLE IF NOT EXISTS requests (
      id TEXT PRIMARY KEY,
      unit_id TEXT,
      user_id TEXT,
      title TEXT,
      description TEXT,
      category TEXT,
      priority TEXT,
      status TEXT,
      estimated_cost REAL,
      attachment_url TEXT,
      created_at TEXT
    );

    CREATE TABLE IF NOT EXISTS request_offers (
      id TEXT PRIMARY KEY,
      request_id TEXT,
      unit_id TEXT,
      company_name TEXT,
      offer_amount REAL,
      document_url TEXT,
      note TEXT,
      created_at TEXT
    );

    CREATE TABLE IF NOT EXISTS request_comments (
      id TEXT PRIMARY KEY,
      request_id TEXT,
      user_id TEXT,
      comment TEXT,
      created_at TEXT
    );

    CREATE TABLE IF NOT EXISTS polls (
      id TEXT PRIMARY KEY,
      request_id TEXT,
      title TEXT,
      description TEXT,
      estimated_total_cost REAL,
      per_unit_cost REAL,
      end_date TEXT,
      status TEXT,
      decision_note TEXT,
      created_at TEXT
    );

    CREATE TABLE IF NOT EXISTS poll_options (
      id TEXT PRIMARY KEY,
      poll_id TEXT,
      option_text TEXT
    );

    CREATE TABLE IF NOT EXISTS poll_votes (
      id TEXT PRIMARY KEY,
      poll_id TEXT,
      unit_id TEXT,
      user_id TEXT,
      option_id TEXT,
      voted_at TEXT
    );

    CREATE TABLE IF NOT EXISTS announcements (
      id TEXT PRIMARY KEY,
      title TEXT,
      content TEXT,
      priority TEXT,
      target_audience TEXT,
      target_units TEXT,
      attachment_url TEXT,
      publish_date TEXT,
      end_date TEXT,
      created_at TEXT
    );

    CREATE TABLE IF NOT EXISTS notifications (
      id TEXT PRIMARY KEY,
      user_id TEXT,
      unit_id TEXT,
      title TEXT,
      message TEXT,
      type TEXT,
      is_read INTEGER,
      created_at TEXT
    );

    CREATE TABLE IF NOT EXISTS documents (
      id TEXT PRIMARY KEY,
      title TEXT,
      document_type TEXT,
      month_year TEXT,
      unit_id TEXT,
      file_path TEXT,
      file_name TEXT,
      is_public INTEGER,
      uploaded_by_user_id TEXT,
      created_at TEXT
    );

    CREATE TABLE IF NOT EXISTS savings_goals (
      id TEXT PRIMARY KEY,
      title TEXT,
      description TEXT,
      target_amount REAL,
      priority TEXT,
      target_date TEXT,
      offer_amount REAL,
      created_at TEXT
    );

    CREATE TABLE IF NOT EXISTS recurring_expenses (
      id TEXT PRIMARY KEY,
      title TEXT,
      category TEXT,
      expected_amount REAL,
      due_day_of_month INTEGER,
      is_active INTEGER
    );

    CREATE TABLE IF NOT EXISTS audit_logs (
      id TEXT PRIMARY KEY,
      user_id TEXT,
      action TEXT,
      target_type TEXT,
      target_id TEXT,
      details TEXT,
      created_at TEXT
    );

    CREATE TABLE IF NOT EXISTS suggestions (
      id TEXT PRIMARY KEY,
      user_id TEXT,
      user_name TEXT,
      unit_number INTEGER,
      title TEXT,
      content TEXT,
      category TEXT,
      status TEXT,
      created_at TEXT
    );

    CREATE TABLE IF NOT EXISTS suggestion_votes (
      id TEXT PRIMARY KEY,
      suggestion_id TEXT,
      user_id TEXT,
      unit_id TEXT,
      vote_type TEXT,
      voted_at TEXT
    );

    CREATE TABLE IF NOT EXISTS rule_agreements (
      id TEXT PRIMARY KEY,
      unit_id TEXT,
      unit_number INTEGER,
      user_id TEXT,
      user_name TEXT,
      agreed_at TEXT
    );
  `);

  // Safe column additions for units emergency contact
  try { database.run(`ALTER TABLE units ADD COLUMN emergency_contact_name TEXT;`); } catch(e){}
  try { database.run(`ALTER TABLE units ADD COLUMN emergency_contact_phone TEXT;`); } catch(e){}
  try { database.run(`ALTER TABLE units ADD COLUMN emergency_contact_relation TEXT;`); } catch(e){}

  saveDb();
}

export function queryAll<T = any>(sqlStr: string, params: any[] = []): T[] {
  if (!db) throw new Error("Veritabanı başlatılmadı.");
  const stmt = db.prepare(sqlStr);
  stmt.bind(params);
  const result: T[] = [];
  while (stmt.step()) {
    result.push(stmt.getAsObject() as T);
  }
  stmt.free();
  return result;
}

export function queryOne<T = any>(sqlStr: string, params: any[] = []): T | null {
  const rows = queryAll<T>(sqlStr, params);
  return rows.length > 0 ? rows[0] : null;
}

export function runQuery(sqlStr: string, params: any[] = []): void {
  if (!db) throw new Error("Veritabanı başlatılmadı.");
  db.run(sqlStr, params);
  saveDb();
}
