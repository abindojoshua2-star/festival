// Business logic for FESTIVAL REPUBLIC UK
import { getDb, saveDb, nextId } from './store.js';
import { maskName, normalizePhone, normalizeEmail, hashSecret } from './auth.js';
import {
  INVEST_PACKAGES,
  INVEST_CYCLE_DAYS,
  STAKING_PLANS,
  VIP_LEVELS,
  VIP_BY_LEVEL,
  TEAM_COMMISSION,
  SALARY_GROUPS,
  WITHDRAW_RULES,
  CLIPS,
  CLIP_SECONDS,
  SYSTEM_REG_CODES,
  DEMO_GIFT_CODES,
  SEED_PAYOUTS,
  DEPOSIT_NETWORKS,
  WALLET_NETWORKS,
} from './config.js';

const DAY_MS = 86400000;
const EAT_OFFSET_MS = 3 * 3600000;

// --- time helpers -----------------------------------------------------------
// FRUK_CLOCK_ISO is an optional deterministic clock used only by automated tests.
export function realNow() {
  return new Date();
}

export function nowDate() {
  const iso = process.env.FRUK_CLOCK_ISO;
  if (iso) {
    const d = new Date(iso);
    if (!Number.isNaN(d.getTime())) return d;
  }
  return new Date();
}

export function eatParts(d = nowDate()) {
  const dt = new Date(d.getTime() + EAT_OFFSET_MS);
  const iso = dt.toISOString();
  return {
    date: iso.slice(0, 10),
    weekday: dt.getUTCDay(), // 0 = Sunday
    hour: dt.getUTCHours(),
    minutes: dt.getUTCHours() * 60 + dt.getUTCMinutes(),
    month: iso.slice(0, 7),
  };
}

export function dayNumber(dateStr) {
  return Math.floor(Date.parse(`${dateStr}T00:00:00Z`) / DAY_MS);
}

export function daysBetween(from, to) {
  return dayNumber(to) - dayNumber(from);
}

export function isWeekend(parts = eatParts()) {
  return parts.weekday === 0 || parts.weekday === 6;
}

const DAY_NAMES_SW = ['Jumapili', 'Jumatatu', 'Jumanne', 'Jumatano', 'Alhamisi', 'Ijumaa', 'Jumamosi'];

// --- users ------------------------------------------------------------------
export function findUserById(id) {
  return getDb().users.find((u) => u.id === id) || null;
}

export function findUserByLogin(login) {
  const db = getDb();
  const phone = normalizePhone(login);
  const email = normalizeEmail(login);
  return (
    db.users.find((u) => (phone && u.phone === phone) || (email && u.email === email)) || null
  );
}

export function publicUser(user) {
  const vip = VIP_BY_LEVEL[user.vipLevel] || VIP_LEVELS[0];
  const next = VIP_BY_LEVEL[(user.vipLevel || 1) + 1] || null;
  return {
    id: user.id,
    role: user.role,
    names: user.names,
    phone: user.phone,
    email: user.email,
    avatar: user.avatar || '/media/avatar-member.svg',
    referralCode: user.code,
    vipLevel: user.vipLevel,
    vip: vip,
    nextVip: next,
    balance: user.balance,
    profit: user.profit,
    walletSet: Boolean(user.wallet),
    wallet: user.wallet
      ? { network: user.wallet.network, number: user.wallet.number, names: user.wallet.names }
      : null,
    referredBy: user.referredBy || null,
    createdAt: user.createdAt,
    lastSalaryMonth: user.lastSalaryMonth || null,
  };
}

// --- ledger -----------------------------------------------------------------
export function addTxn(user, { type, amount, bucket, note, status = 'completed', meta = {} }) {
  const db = getDb();
  const txn = {
    id: nextId('TX'),
    userId: user.id,
    type,
    amount,
    bucket,
    note,
    status,
    meta,
    ts: nowDate().toISOString(),
  };
  db.txns.push(txn);
  return txn;
}

export function creditProfit(user, amount, type, note, meta = {}) {
  if (!Number.isFinite(amount) || amount <= 0) return null;
  user.profit += amount;
  return addTxn(user, { type, amount, bucket: 'profit', note, meta });
}

export function creditMain(user, amount, type, note, meta = {}) {
  if (!Number.isFinite(amount) || amount <= 0) return null;
  user.balance += amount;
  return addTxn(user, { type, amount, bucket: 'main', note, meta });
}

// --- seeding ----------------------------------------------------------------
export function seedDatabase() {
  const db = getDb();
  let changed = false;

  if (!db.users.some((u) => u.role === 'admin')) {
    db.users.push({
      id: 'admin-000001',
      role: 'admin',
      names: 'Festival Republic Admin',
      phone: '0700000001',
      email: 'admin@festivalrepublic.uk',
      passwordHash: hashSecret(process.env.ADMIN_PASSWORD || 'Admin@2026'),
      code: 'ADMINUK',
      vipLevel: 1,
      balance: 0,
      profit: 0,
      wallet: null,
      referredBy: null,
      createdAt: nowDate().toISOString(),
      lastSalaryMonth: null,
      avatar: '/media/avatar-member.svg',
    });
    changed = true;
  }

  for (const rc of SYSTEM_REG_CODES) {
    if (!db.regCodes.some((r) => r.code === rc.code)) {
      db.regCodes.push({ code: rc.code, note: rc.note, maxUses: rc.maxUses, used: 0, active: true });
      changed = true;
    }
  }

  for (const gc of DEMO_GIFT_CODES) {
    if (!db.giftCodes.some((g) => g.code === gc.code)) {
      db.giftCodes.push({
        code: gc.code,
        amount: gc.amount,
        maxUses: gc.maxUses,
        used: 0,
        usedBy: [],
        active: true,
        createdAt: nowDate().toISOString(),
      });
      changed = true;
    }
  }

  if (!db.livePayouts.length) {
    const base = nowDate().getTime();
    db.livePayouts = SEED_PAYOUTS.map((p, i) => ({
      id: `LP-${i + 1}`,
      name: p.name,
      network: p.network,
      amount: p.amount,
      status: 'successful',
      ts: new Date(base - p.minutesAgo * 60000).toISOString(),
    }));
    changed = true;
  }

  if (changed) saveDb();
}

// --- team -------------------------------------------------------------------
export function allDescendants(userId) {
  const db = getDb();
  const children = new Map();
  for (const u of db.users) {
    if (!u.referredBy) continue;
    if (!children.has(u.referredBy)) children.set(u.referredBy, []);
    children.get(u.referredBy).push(u);
  }
  const out = [];
  const queue = [{ id: userId, depth: 0 }];
  const seen = new Set();
  while (queue.length) {
    const cur = queue.shift();
    for (const child of children.get(cur.id) || []) {
      if (seen.has(child.id)) continue;
      seen.add(child.id);
      out.push({ user: child, depth: cur.depth + 1 });
      queue.push({ id: child.id, depth: cur.depth + 1 });
    }
  }
  return out;
}

export function countTeam(userId) {
  return allDescendants(userId).length;
}

export function teamStats(user) {
  const db = getDb();
  const descendants = allDescendants(user.id);
  const tiers = { A: [], B: [], C: [], D: [] };
  const tierOf = ['A', 'B', 'C', 'D'];
  for (const d of descendants) {
    const tier = tierOf[Math.min(d.depth, 4) - 1];
    tiers[tier].push(d.user);
  }
  const commissionEarned = db.txns
    .filter((t) => t.userId === user.id && t.type === 'commission')
    .reduce((s, t) => s + t.amount, 0);

  const teamSize = descendants.length;
  const eligibleGroup = [...SALARY_GROUPS].reverse().find((g) => teamSize >= g.members) || null;

  const members = descendants.map((d) => {
    const earned = db.txns
      .filter((t) => t.userId === d.user.id && t.bucket === 'profit')
      .reduce((s, t) => s + t.amount, 0);
    return {
      id: d.user.id,
      names: maskName(d.user.names),
      phone: maskName(d.user.phone),
      tier: tierOf[Math.min(d.depth, 4) - 1],
      depth: d.depth,
      vipLevel: d.user.vipLevel,
      earned,
      joinedAt: d.user.createdAt,
    };
  });

  return {
    tiers: {
      A: tiers.A.length,
      B: tiers.B.length,
      C: tiers.C.length,
      D: tiers.D.length,
    },
    total: teamSize,
    commissionEarned,
    rates: TEAM_COMMISSION,
    eligibleGroup,
    nextGroup: SALARY_GROUPS.find((g) => teamSize < g.members) || null,
    members: members.sort((a, b) => (a.joinedAt < b.joinedAt ? 1 : -1)),
    referralLink: `#/register?ref=${user.code}`,
  };
}

export function payTeamCommissions(user, baseAmount, sourceLabel) {
  const db = getDb();
  const paid = [];
  let uplineId = user.referredBy;
  for (const tier of TEAM_COMMISSION) {
    if (!uplineId) break;
    const upline = findUserById(uplineId);
    if (!upline) break;
    const amount = Math.round((baseAmount * tier.rate) / 1);
    if (amount > 0) {
      creditProfit(upline, amount, 'commission', `Commission ${tier.tier} (${Math.round(tier.rate * 100)}%) from ${maskName(user.names)} - ${sourceLabel}`);
      paid.push({ userId: upline.id, tier: tier.tier, amount });
    }
    uplineId = upline.referredBy;
  }
  if (paid.length) saveDb();
  return paid;
}

// --- accruals ---------------------------------------------------------------
export function processUser(user) {
  const db = getDb();
  const parts = eatParts();
  let touched = false;

  // 1. Investment packages: daily profit for the 30 day cycle, then capital returns to main balance
  for (const inv of db.invests) {
    if (inv.userId !== user.id || inv.status !== 'active') continue;
    const elapsed = daysBetween(inv.startDate, parts.date);
    const payableDays = Math.min(inv.days, Math.max(0, elapsed + 1));
    const due = payableDays - inv.accruedDays;
    if (due > 0) {
      creditProfit(user, due * inv.dailyProfit, 'invest_profit', `Investment profit ${inv.packageName} (${due} day(s))`, { investId: inv.id });
      inv.accruedDays += due;
      touched = true;
    }
    if (inv.accruedDays >= inv.days) {
      inv.status = 'completed';
      inv.completedAt = nowDate().toISOString();
      creditMain(user, inv.capital, 'invest_capital_return', `Capital returned ${inv.packageName}`, { investId: inv.id });
      touched = true;
    }
  }

  // 2. Staking: at maturity capital + profit move to the withdrawable profit fund
  for (const st of db.stakes) {
    if (st.userId !== user.id || st.status !== 'active') continue;
    if (daysBetween(st.startDate, parts.date) >= st.days) {
      st.status = 'matured';
      st.maturedAt = nowDate().toISOString();
      creditProfit(user, st.profit, 'staking_profit', `Staking profit ${st.bank} (${st.days} days)`, { stakeId: st.id });
      creditProfit(user, st.capital, 'staking_capital', `Staking capital ${st.bank} released to profit fund`, { stakeId: st.id });
      touched = true;
    }
  }

  // 3. Monthly group salary
  const teamSize = countTeam(user.id);
  const group = [...SALARY_GROUPS].reverse().find((g) => teamSize >= g.members);
  if (group && user.lastSalaryMonth !== parts.month) {
    creditProfit(user, group.salary, 'salary', `Monthly group ${group.id} salary (${group.members} members)`, { group: group.id });
    user.lastSalaryMonth = parts.month;
    touched = true;
  }

  if (touched) saveDb();
  return touched;
}

// --- tasks ------------------------------------------------------------------
function hash32(str) {
  let h = 2166136261;
  for (let i = 0; i < str.length; i++) {
    h ^= str.charCodeAt(i);
    h = Math.imul(h, 16777619);
  }
  return h >>> 0;
}

export function taskDayKey(userId, date) {
  return `${userId}|${date}`;
}

export function taskSetFor(user, date = eatParts().date) {
  const db = getDb();
  const vip = VIP_BY_LEVEL[user.vipLevel] || VIP_LEVELS[0];
  const startIdx = hash32(`${user.id}|${date}`) % CLIPS.length;
  const items = [];
  for (let i = 0; i < vip.clips; i++) {
    const clip = CLIPS[(startIdx + i * 5) % CLIPS.length];
    items.push({
      key: `${date}#${i}`,
      index: i + 1,
      clipId: clip.id,
      kind: clip.kind,
      artist: clip.artist,
      title: clip.title,
      city: clip.city,
      src: clip.src,
      poster: clip.poster,
      seconds: CLIP_SECONDS,
      reward: vip.perClip,
      vipLevel: vip.level,
    });
  }
  const day = db.taskDays[taskDayKey(user.id, date)] || { done: {}, reward: 0 };
  return {
    date,
    level: vip.level,
    perClip: vip.perClip,
    clipsToday: vip.clips,
    items: items.map((it) => ({ ...it, done: Boolean(day.done[it.clipId]), ts: day.done[it.clipId]?.ts || null })),
    earned: day.reward || 0,
    completedCount: Object.keys(day.done).length,
  };
}

export function signalStatus(user, parts = eatParts()) {
  const db = getDb();
  const ts = db.signals[taskDayKey(user.id, parts.date)] || null;
  return { signed: Boolean(ts), ts };
}

export function workAvailability(user, parts = eatParts()) {
  const weekend = isWeekend(parts);
  const signal = signalStatus(user, parts);
  const tasks = taskSetFor(user, parts.date);
  return {
    weekend,
    dayName: DAY_NAMES_SW[parts.weekday],
    date: parts.date,
    signal,
    canWork: !weekend && signal.signed,
    reason: weekend ? 'weekend' : !signal.signed ? 'signal_required' : null,
    tasks,
  };
}

// --- withdrawals ------------------------------------------------------------
export function withdrawalWindow(d = nowDate()) {
  const parts = eatParts(d);
  const dayOk = WITHDRAW_RULES.openDays.includes(parts.weekday);
  const timeOk = parts.hour >= WITHDRAW_RULES.openHour && parts.hour < WITHDRAW_RULES.closeHour;
  return {
    ok: dayOk && timeOk,
    dayOk,
    timeOk,
    weekday: parts.weekday,
    hour: parts.hour,
    minute: parts.minutes % 60,
    dayName: DAY_NAMES_SW[parts.weekday],
    date: parts.date,
  };
}

export function withdrawalWindowText() {
  return 'Jumatatu - Ijumaa, 11:00 - 18:00';
}

export function computeWithdrawal(amount) {
  const fee = Math.round((amount * WITHDRAW_RULES.feeRate) / 1);
  return { fee, net: amount - fee };
}

export function validateWithdrawal(user, amount) {
  const w = withdrawalWindow();
  if (!user.wallet) return { error: 'Lazima ufungue wallet account kwanza kabla ya kutoa hela.', code: 'WALLET_REQUIRED' };
  if (!Number.isFinite(amount) || amount < WITHDRAW_RULES.min) {
    return { error: `Kiwango cha chini cha kutoa ni TZS ${WITHDRAW_RULES.min.toLocaleString()}.`, code: 'MIN_AMOUNT' };
  }
  if (!w.dayOk) return { error: `Uondoaji unafanyika Jumatatu hadi Ijumaa tu. Leo ni ${w.dayName}, hakuna uondoaji wala kazi.`, code: 'WEEKEND' };
  if (!w.timeOk) return { error: 'Uondoaji unafanyika kuanzia saa 11:00 asubuhi hadi saa 6:00 jioni (18:00).', code: 'TIME_WINDOW' };
  if (amount > user.profit) {
    return { error: 'Unaweza kutoa faida tu (mfuko wa faida) ulio na salio la kutosha. Mtaji hauwezi kutolewa.', code: 'INSUFFICIENT_PROFIT' };
  }
  return { ok: true, ...computeWithdrawal(amount), window: w };
}

// --- misc -------------------------------------------------------------------
export function maskPublicPayouts() {
  const db = getDb();
  const real = db.withdrawals
    .slice(-40)
    .reverse()
    .map((w) => ({
      id: w.id,
      name: maskName(w.memberName || 'Member'),
      network: w.network,
      amount: w.amount,
      status: w.status,
      ts: w.createdAt,
    }));
  const seeded = db.livePayouts || [];
  return [...real, ...seeded].sort((a, b) => (a.ts < b.ts ? 1 : -1)).slice(0, 40);
}

export function makeReferralCode(seed) {
  const db = getDb();
  const base = String(seed || '')
    .toUpperCase()
    .replace(/[^A-Z0-9]/g, '');
  let code = '';
  for (let i = 0; i < 6; i++) {
    const pool = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
    code += pool[Math.floor(Math.random() * pool.length)];
  }
  code = `${base}${code}`.slice(0, 8);
  while (db.users.some((u) => u.code === code)) {
    code = `${base}${Math.random().toString(36).slice(2, 8).toUpperCase()}`.slice(0, 8);
  }
  return code;
}

export function getNetwork(idOrName) {
  const q = String(idOrName || '').toLowerCase();
  return DEPOSIT_NETWORKS.find((n) => n.id === q || n.name.toLowerCase() === q) || null;
}

export function isWalletNetwork(name) {
  return WALLET_NETWORKS.includes(name);
}

export function vipUpgradeInfo(user) {
  const next = VIP_BY_LEVEL[(user.vipLevel || 1) + 1] || null;
  return { current: VIP_BY_LEVEL[user.vipLevel], next };
}

export function listPackages() {
  return INVEST_PACKAGES.map((p) => ({
    ...p,
    cycleDays: INVEST_CYCLE_DAYS,
    totalProfit: p.profit * INVEST_CYCLE_DAYS,
  }));
}

export function listStaking() {
  return STAKING_PLANS.map((s) => ({ ...s, totalReturn: s.capital + s.profit }));
}
