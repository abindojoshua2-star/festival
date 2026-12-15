// JSON file store (no native dependencies, works on any Node >= 20 runtime)
import fs from 'node:fs';
import path from 'node:path';

const DATA_FILE = process.env.DATA_FILE || path.join(process.cwd(), 'data', 'db.json');

const emptyDb = () => ({
  users: [],
  deposits: [],
  withdrawals: [],
  invests: [],
  stakes: [],
  txns: [],
  taskDays: {},
  signals: {},
  taskStarts: {},
  giftCodes: [],
  regCodes: [],
  livePayouts: [],
  seq: 1,
});

let db = null;

export function getDb() {
  if (db) return db;
  try {
    if (fs.existsSync(DATA_FILE)) {
      db = JSON.parse(fs.readFileSync(DATA_FILE, 'utf8'));
    }
  } catch (err) {
    console.error('[store] read failed:', err.message);
  }
  if (!db || typeof db !== 'object') db = emptyDb();
  const base = emptyDb();
  for (const key of Object.keys(base)) {
    if (db[key] === undefined || typeof db[key] !== typeof base[key]) db[key] = base[key];
  }
  return db;
}

export function saveDb() {
  if (!db) return;
  const dir = path.dirname(DATA_FILE);
  fs.mkdirSync(dir, { recursive: true });
  const tmp = `${DATA_FILE}.${process.pid}.tmp`;
  fs.writeFileSync(tmp, JSON.stringify(db));
  fs.renameSync(tmp, DATA_FILE);
}

export function nextId(prefix) {
  const d = getDb();
  d.seq = (d.seq || 1) + 1;
  return `${prefix}-${String(d.seq).padStart(6, '0')}`;
}

export const dataFile = DATA_FILE;
