import crypto from 'node:crypto';

const SECRET = process.env.SESSION_SECRET || 'fruk-local-secret-change-in-production';
const TOKEN_TTL_SECONDS = 60 * 60 * 24 * 30;

export function hashSecret(value) {
  const salt = crypto.randomBytes(16).toString('hex');
  const hash = crypto.scryptSync(String(value), salt, 32).toString('hex');
  return `scrypt$${salt}$${hash}`;
}

export function verifySecret(value, stored) {
  if (!stored || typeof stored !== 'string') return false;
  const parts = stored.split('$');
  if (parts.length !== 3 || parts[0] !== 'scrypt') return false;
  const [, salt, hash] = parts;
  const calc = crypto.scryptSync(String(value), salt, 32).toString('hex');
  const a = Buffer.from(hash, 'hex');
  const b = Buffer.from(calc, 'hex');
  if (a.length !== b.length) return false;
  return crypto.timingSafeEqual(a, b);
}

const b64 = (obj) => Buffer.from(JSON.stringify(obj)).toString('base64url');

function signature(data) {
  return crypto.createHmac('sha256', SECRET).update(data).digest('base64url');
}

export function signToken(payload, ttlSeconds = TOKEN_TTL_SECONDS) {
  const body = { ...payload, exp: Math.floor(Date.now() / 1000) + ttlSeconds };
  const data = b64(body);
  return `${data}.${signature(data)}`;
}

export function verifyToken(token) {
  if (!token || typeof token !== 'string') return null;
  const [data, sig] = token.split('.');
  if (!data || !sig) return null;
  const expected = signature(data);
  if (expected.length !== sig.length) return null;
  if (!crypto.timingSafeEqual(Buffer.from(expected), Buffer.from(sig))) return null;
  try {
    const body = JSON.parse(Buffer.from(data, 'base64url').toString('utf8'));
    if (!body.exp || body.exp < Math.floor(Date.now() / 1000)) return null;
    return body;
  } catch {
    return null;
  }
}

export function maskName(name) {
  if (!name) return 'Member';
  return String(name)
    .trim()
    .split(/\s+/)
    .map((p) => (p.length <= 1 ? p : `${p[0]}${'*'.repeat(Math.min(4, p.length - 1))}`))
    .join(' ');
}

export function normalizePhone(phone) {
  let digits = String(phone || '').replace(/[^\d]/g, '');
  if (digits.startsWith('255') && digits.length === 12) digits = `0${digits.slice(3)}`;
  if (digits.length === 9) digits = `0${digits}`;
  return digits;
}

export function normalizeEmail(email) {
  return String(email || '').trim().toLowerCase();
}

export function isValidPhone(phone) {
  const p = normalizePhone(phone);
  return /^0[67]\d{8}$/.test(p) || /^0\d{9}$/.test(p);
}

export function isValidEmail(email) {
  return /^[^\s@]+@[^\s@]+\.[a-zA-Z]{2,}$/.test(normalizeEmail(email));
}
