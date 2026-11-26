import Database from "better-sqlite3";
import path from "path";
import fs from "fs";

const dataDir = process.env.DATA_DIR || path.join(process.cwd(), "data");
fs.mkdirSync(path.join(dataDir, "uploads"), { recursive: true });

declare global {
  // eslint-disable-next-line no-var
  var __db: Database.Database | undefined;
}

function init(): Database.Database {
  const db = new Database(path.join(dataDir, "wedplan.db"));
  db.pragma("journal_mode = WAL");
  db.pragma("foreign_keys = ON");
  db.exec(`
  CREATE TABLE IF NOT EXISTS users (
    id INTEGER PRIMARY KEY, email TEXT UNIQUE NOT NULL, name TEXT NOT NULL,
    password_hash TEXT NOT NULL, created_at TEXT DEFAULT CURRENT_TIMESTAMP);
  CREATE TABLE IF NOT EXISTS sessions (
    token TEXT PRIMARY KEY, user_id INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    expires_at INTEGER NOT NULL);
  CREATE TABLE IF NOT EXISTS weddings (
    id INTEGER PRIMARY KEY, slug TEXT UNIQUE NOT NULL,
    partner1 TEXT NOT NULL, partner2 TEXT NOT NULL,
    date TEXT, time TEXT, venue TEXT, city TEXT, map_url TEXT,
    budget_total REAL DEFAULT 0, rsvp_deadline TEXT,
    theme TEXT DEFAULT '{}', content TEXT DEFAULT '{}',
    published INTEGER DEFAULT 0, password TEXT,
    photos_enabled INTEGER DEFAULT 1, photos_auto INTEGER DEFAULT 1,
    created_at TEXT DEFAULT CURRENT_TIMESTAMP);
  CREATE TABLE IF NOT EXISTS members (
    wedding_id INTEGER NOT NULL REFERENCES weddings(id) ON DELETE CASCADE,
    user_id INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    role TEXT DEFAULT 'owner', PRIMARY KEY (wedding_id, user_id));
  CREATE TABLE IF NOT EXISTS partner_invites (
    wedding_id INTEGER NOT NULL REFERENCES weddings(id) ON DELETE CASCADE,
    email TEXT NOT NULL, PRIMARY KEY (wedding_id, email));
  CREATE TABLE IF NOT EXISTS tables (
    id INTEGER PRIMARY KEY, wedding_id INTEGER NOT NULL REFERENCES weddings(id) ON DELETE CASCADE,
    name TEXT NOT NULL, capacity INTEGER DEFAULT 10, shape TEXT DEFAULT 'round');
  CREATE TABLE IF NOT EXISTS guests (
    id INTEGER PRIMARY KEY, wedding_id INTEGER NOT NULL REFERENCES weddings(id) ON DELETE CASCADE,
    name TEXT NOT NULL, group_name TEXT, side TEXT, phone TEXT,
    plus_ones INTEGER DEFAULT 0, family INTEGER DEFAULT 0,
    rsvp TEXT DEFAULT 'pending', rsvp_count INTEGER, rsvp_note TEXT,
    rsvp_locked INTEGER DEFAULT 0, responded_at TEXT, source TEXT DEFAULT 'list',
    token TEXT UNIQUE NOT NULL, table_id INTEGER REFERENCES tables(id) ON DELETE SET NULL,
    opened_at TEXT, tg_chat_id TEXT, tg_username TEXT,
    created_at TEXT DEFAULT CURRENT_TIMESTAMP);
  CREATE TABLE IF NOT EXISTS budget_items (
    id INTEGER PRIMARY KEY, wedding_id INTEGER NOT NULL REFERENCES weddings(id) ON DELETE CASCADE,
    category TEXT NOT NULL, title TEXT NOT NULL, planned REAL DEFAULT 0, actual REAL DEFAULT 0,
    paid INTEGER DEFAULT 0, note TEXT);
  CREATE TABLE IF NOT EXISTS tasks (
    id INTEGER PRIMARY KEY, wedding_id INTEGER NOT NULL REFERENCES weddings(id) ON DELETE CASCADE,
    title TEXT NOT NULL, phase TEXT, due_date TEXT, priority TEXT DEFAULT 'medium', done INTEGER DEFAULT 0);
  CREATE TABLE IF NOT EXISTS wishes (
    id INTEGER PRIMARY KEY, wedding_id INTEGER NOT NULL REFERENCES weddings(id) ON DELETE CASCADE,
    name TEXT NOT NULL, message TEXT NOT NULL, hidden INTEGER DEFAULT 0,
    created_at TEXT DEFAULT CURRENT_TIMESTAMP);
  CREATE TABLE IF NOT EXISTS photos (
    id INTEGER PRIMARY KEY, wedding_id INTEGER NOT NULL REFERENCES weddings(id) ON DELETE CASCADE,
    file TEXT NOT NULL, mime TEXT, kind TEXT DEFAULT 'moment', uploader TEXT,
    approved INTEGER DEFAULT 1, created_at TEXT DEFAULT CURRENT_TIMESTAMP);
  CREATE TABLE IF NOT EXISTS tg_messages (
    id INTEGER PRIMARY KEY, wedding_id INTEGER NOT NULL REFERENCES weddings(id) ON DELETE CASCADE,
    text TEXT NOT NULL, audience TEXT, with_rsvp INTEGER DEFAULT 0, sent INTEGER DEFAULT 0, failed INTEGER DEFAULT 0,
    created_at TEXT DEFAULT CURRENT_TIMESTAMP);
  CREATE TABLE IF NOT EXISTS kv (k TEXT PRIMARY KEY, v TEXT);
  `);
  return db;
}

export const db: Database.Database = global.__db ?? (global.__db = init());
export const UPLOAD_DIR = path.join(dataDir, "uploads");
