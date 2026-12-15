import express from 'express';
import path from 'node:path';
import fs from 'node:fs';
import { fileURLToPath } from 'node:url';
import { getDb, saveDb, nextId } from './store.js';
import {
  hashSecret,
  verifySecret,
  signToken,
  verifyToken,
  maskName,
  normalizePhone,
  normalizeEmail,
  isValidPhone,
  isValidEmail,
} from './auth.js';
import {
  INVEST_PACKAGES,
  STAKING_PLANS,
  VIP_LEVELS,
  VIP_BY_LEVEL,
  SALARY_GROUPS,
  TEAM_COMMISSION,
  DEPOSIT_NETWORKS,
  WALLET_NETWORKS,
  WITHDRAW_RULES,
  CLIPS,
  CLIP_SECONDS,
  SLIDES,
  COMPANY_HISTORY,
} from './config.js';
import {
  realNow,
  nowDate,
  eatParts,
  findUserById,
  findUserByLogin,
  publicUser,
  addTxn,
  creditProfit,
  creditMain,
  seedDatabase,
  teamStats,
  countTeam,
  processUser,
  taskSetFor,
  signalStatus,
  workAvailability,
  isWeekend,
  withdrawalWindow,
  validateWithdrawal,
  computeWithdrawal,
  maskPublicPayouts,
  makeReferralCode,
  getNetwork,
  isWalletNetwork,
  listPackages,
  listStaking,
  taskDayKey,
} from './engine.js';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const ROOT = path.join(__dirname, '..');
const DIST = path.join(ROOT, 'client', 'dist');
const PORT = Number(process.env.PORT) || 3000;

seedDatabase();

const app = express();
app.disable('x-powered-by');
app.set('trust proxy', true);
app.use(express.json({ limit: '256kb' }));

const ok = (res, data, status = 200) => res.status(status).json(data);
const fail = (res, status, error, code) => res.status(status).json({ error, code });

function auth(required = true) {
  return (req, res, next) => {
    const header = req.headers.authorization || '';
    const token = header.startsWith('Bearer ') ? header.slice(7) : null;
    const payload = token ? verifyToken(token) : null;
    if (!payload) {
      if (required) return fail(res, 401, 'Tafadhali ingia kwenye akaunti yako kwanza.', 'UNAUTHENTICATED');
      req.user = null;
      return next();
    }
    const user = findUserById(payload.uid);
    if (!user) {
      if (required) return fail(res, 401, 'Akaunti haipo. Tafadhali ingia tena.', 'UNAUTHENTICATED');
      req.user = null;
      return next();
    }
    req.user = user;
    next();
  };
}

const adminOnly = (req, res, next) => {
  if (req.user?.role !== 'admin') {
    return fail(res, 403, 'Ruhusa ya admin inahitajika.', 'ADMIN_ONLY');
  }
  next();
};

const wrap = (fn) => (req, res) => {
  try {
    const out = fn(req, res);
    if (out && typeof out.then === 'function') out.catch((err) => handleErr(res, err));
  } catch (err) {
    handleErr(res, err);
  }
};

function handleErr(res, err) {
  console.error('[api]', err);
  if (!res.headersSent) res.status(500).json({ error: 'Hitilafu ya mfumo. Jaribu tena.', code: 'SERVER_ERROR' });
}

// ---------------------------------------------------------------------------
// Public API
// ---------------------------------------------------------------------------
app.get('/api/health', (req, res) => ok(res, { ok: true, name: 'FESTIVAL REPUBLIC UK', time: nowDate().toISOString() }));

app.get(
  '/api/public/config',
  wrap((req, res) => {
    const parts = eatParts();
    ok(res, {
      brand: 'FESTIVAL REPUBLIC UK',
      currency: 'TZS',
      packages: listPackages(),
      staking: listStaking(),
      vipLevels: VIP_LEVELS,
      salaryGroups: SALARY_GROUPS,
      commission: TEAM_COMMISSION,
      networks: DEPOSIT_NETWORKS,
      walletNetworks: WALLET_NETWORKS,
      withdrawRules: WITHDRAW_RULES,
      clipSeconds: CLIP_SECONDS,
      clips: CLIPS,
      slides: SLIDES,
      companyHistory: COMPANY_HISTORY,
      eat: parts,
    });
  })
);

app.get(
  '/api/public/payouts',
  wrap((req, res) => {
    ok(res, { payouts: maskPublicPayouts() });
  })
);

app.get(
  '/api/public/company',
  wrap((req, res) => {
    ok(res, { history: COMPANY_HISTORY });
  })
);

// ---------------------------------------------------------------------------
// Auth
// ---------------------------------------------------------------------------
app.post(
  '/api/auth/register',
  wrap((req, res) => {
    const { names, phone, email, password, confirmPassword, regCode } = req.body || {};
    const db = getDb();

    if (!names || String(names).trim().length < 3) return fail(res, 400, 'Weka majina yako kamili.', 'NAMES');
    const cleanPhone = normalizePhone(phone);
    if (!isValidPhone(cleanPhone)) return fail(res, 400, 'Namba ya simu si sahihi. Tumia mfano 0712345678.', 'PHONE');
    const cleanEmail = normalizeEmail(email);
    if (!isValidEmail(cleanEmail)) return fail(res, 400, 'Barua pepe (email) si sahihi.', 'EMAIL');
    if (!password || String(password).length < 6) return fail(res, 400, 'Password iwe na herufi/namba 6 au zaidi.', 'PASSWORD');
    if (String(password) !== String(confirmPassword)) {
      return fail(res, 400, 'Password na confirm password hazilingani.', 'PASSWORD_MISMATCH');
    }
    if (db.users.some((u) => u.phone === cleanPhone)) {
      return fail(res, 409, 'Namba hii ya simu imesajiliwa tayari. Ingia kwenye akaunti yako.', 'PHONE_TAKEN');
    }
    if (db.users.some((u) => u.email === cleanEmail)) {
      return fail(res, 409, 'Email hii imesajiliwa tayari. Ingia kwenye akaunti yako.', 'EMAIL_TAKEN');
    }

    const code = String(regCode || '').trim().toUpperCase();
    if (!code) return fail(res, 400, 'Weka usajiri wa code (registration code).', 'REG_CODE_REQUIRED');

    const referrer = db.users.find((u) => u.role === 'member' && u.code === code) || null;
    const systemCode = db.regCodes.find((r) => r.code === code && r.active) || null;
    if (!referrer && !systemCode) {
      return fail(res, 400, 'Usajiri wa code si sahihi. Hakikisha umeandika code sahihi.', 'REG_CODE_INVALID');
    }
    if (systemCode && systemCode.used >= systemCode.maxUses) {
      return fail(res, 400, 'Usajiri code hii imekwisha kutumika.', 'REG_CODE_EXHAUSTED');
    }

    const user = {
      id: nextId('FR'),
      role: 'member',
      names: String(names).trim(),
      phone: cleanPhone,
      email: cleanEmail,
      passwordHash: hashSecret(password),
      code: makeReferralCode('FR'),
      vipLevel: 1,
      balance: 0,
      profit: 0,
      wallet: null,
      referredBy: referrer ? referrer.id : null,
      createdAt: nowDate().toISOString(),
      lastSalaryMonth: null,
      avatar: '/media/avatar-member.svg',
    };
    db.users.push(user);
    if (systemCode) systemCode.used += 1;
    addTxn(user, {
      type: 'welcome',
      amount: 0,
      bucket: 'info',
      note: referrer ? `Member registered with invite code ${referrer.code}` : 'Member registered',
    });
    saveDb();

    ok(res, {
      token: signToken({ uid: user.id, role: user.role }),
      user: publicUser(user),
      message: 'Karibu FESTIVAL REPUBLIC UK! Akaunti yako imefunguliwa.',
    }, 201);
  })
);

app.post(
  '/api/auth/login',
  wrap((req, res) => {
    const { login, phone, email, password } = req.body || {};
    const id = login || phone || email;
    if (!id || !password) return fail(res, 400, 'Weka namba ya simu/email na password.', 'CREDENTIALS');
    const user = findUserByLogin(id);
    if (!user || !verifySecret(password, user.passwordHash)) {
      return fail(res, 401, 'Namba ya simu/email au password si sahihi.', 'BAD_CREDENTIALS');
    }
    if (user.role === 'member') processUser(user);
    else saveDb();
    ok(res, {
      token: signToken({ uid: user.id, role: user.role }),
      user: publicUser(user),
    });
  })
);

// ---------------------------------------------------------------------------
// Member API
// ---------------------------------------------------------------------------
app.get(
  '/api/me',
  auth(),
  wrap((req, res) => {
    const user = req.user;
    const db = getDb();
    if (user.role === 'member') processUser(user);
    const availability = workAvailability(user);
    const stats = user.role === 'member' ? teamStats(user) : null;
    ok(res, {
      user: publicUser(user),
      window: withdrawalWindow(),
      availability: {
        weekend: availability.weekend,
        dayName: availability.dayName,
        date: availability.date,
        canWork: availability.canWork,
        reason: availability.reason,
        signal: availability.signal,
        clipsToday: availability.tasks.clipsToday,
        earnedToday: availability.tasks.earned,
        completedToday: availability.tasks.completedCount,
        perClip: availability.tasks.perClip,
        level: availability.tasks.level,
      },
      team: stats ? { total: stats.total, tiers: stats.tiers, commissionEarned: stats.commissionEarned, eligibleGroup: stats.eligibleGroup, nextGroup: stats.nextGroup } : null,
      pendingDeposits: db.deposits.filter((d) => d.userId === user.id && d.status === 'pending').map((d) => ({ id: d.id, amount: d.amount, network: d.network, createdAt: d.createdAt })),
      pendingWithdrawals: db.withdrawals.filter((w) => w.userId === user.id && w.status === 'pending').map((w) => ({ id: w.id, amount: w.amount, net: w.net, network: w.network, createdAt: w.createdAt })),
      activeInvests: db.invests.filter((i) => i.userId === user.id && i.status === 'active').length,
      activeStakes: db.stakes.filter((s) => s.userId === user.id && s.status === 'active').length,
    });
  })
);

// Wallet (one time, immutable)
app.post(
  '/api/wallet/setup',
  auth(),
  wrap((req, res) => {
    const user = req.user;
    if (user.role !== 'member') return fail(res, 403, 'Admin haendi kwenye wallet.', 'ROLE');
    if (user.wallet) {
      return fail(res, 409, 'Wallet account yako imefunguliwa tayari. Namba na majina hayabadiliki wala hayabadilishwi.', 'WALLET_LOCKED');
    }
    const { network, number, names, password } = req.body || {};
    if (!isWalletNetwork(network)) {
      return fail(res, 400, `Chagua mtandao sahihi: ${WALLET_NETWORKS.join(', ')}.`, 'NETWORK');
    }
    const cleanNumber = normalizePhone(number);
    if (!isValidPhone(cleanNumber)) return fail(res, 400, 'Namba ya wallet si sahihi. Tumia mfano 0712345678.', 'NUMBER');
    if (!names || String(names).trim().length < 3) return fail(res, 400, 'Weka majina kamili yaliyosajiliwa kwenye mtandao.', 'NAMES');
    if (!password || String(password).length < 6) return fail(res, 400, 'Weka password ya wallet yenye herufi/namba 6 au zaidi.', 'PASSWORD');

    user.wallet = {
      network,
      number: cleanNumber,
      names: String(names).trim(),
      passwordHash: hashSecret(password),
      setAt: nowDate().toISOString(),
    };
    saveDb();
    ok(res, { user: publicUser(user), message: 'Wallet account imefunguliwa. Namba na majina haya hayabadiliki tena.' });
  })
);

// Daily signal (check in) - required before tasks
app.post(
  '/api/signal',
  auth(),
  wrap((req, res) => {
    const user = req.user;
    const parts = eatParts();
    const db = getDb();
    const key = taskDayKey(user.id, parts.date);
    if (!db.signals[key]) {
      db.signals[key] = nowDate().toISOString();
      addTxn(user, { type: 'signal', amount: 0, bucket: 'info', note: `Daily signal signed ${parts.date}` });
      saveDb();
    }
    ok(res, { signed: true, ts: db.signals[key], availability: workAvailability(user), weekend: isWeekend(parts) });
  })
);

// Tasks
app.get(
  '/api/tasks',
  auth(),
  wrap((req, res) => {
    const user = req.user;
    processUser(user);
    const avail = workAvailability(user);
    ok(res, {
      weekend: avail.weekend,
      dayName: avail.dayName,
      date: avail.date,
      signal: avail.signal,
      canWork: avail.canWork,
      reason: avail.reason,
      tasks: avail.tasks,
    });
  })
);

app.post(
  '/api/tasks/start',
  auth(),
  wrap((req, res) => {
    const user = req.user;
    const { clipId } = req.body || {};
    const parts = eatParts();
    if (isWeekend(parts)) {
      return fail(res, 403, `Leo ni ${workAvailability(user).dayName}: hakuna kazi wala uondoaji wikendi.`, 'WEEKEND');
    }
    if (!signalStatus(user, parts).signed) {
      return fail(res, 403, 'Lazima usaini signal ya tarehe ya leo kwanza kabla ya kuanza kazi.', 'SIGNAL_REQUIRED');
    }
    const set = taskSetFor(user, parts.date);
    const item = set.items.find((i) => i.clipId === clipId);
    if (!item) return fail(res, 404, 'Kipande hiki hakipo kwenye task zako za leo.', 'CLIP_NOT_FOUND');
    if (item.done) return fail(res, 409, 'Tayari umemaliza kipande hiki leo.', 'ALREADY_DONE');

    const db = getDb();
    const nonce = `${nextId('TK')}-${Math.random().toString(36).slice(2, 10)}`;
    db.taskStarts[`${user.id}|${nonce}`] = {
      clipId,
      date: parts.date,
      startedAt: realNow().toISOString(),
      realStart: Date.now(),
    };
    saveDb();
    ok(res, { token: nonce, clipId, seconds: CLIP_SECONDS, reward: item.reward, vipLevel: set.level });
  })
);

app.post(
  '/api/tasks/complete',
  auth(),
  wrap((req, res) => {
    const user = req.user;
    const { clipId, token } = req.body || {};
    const db = getDb();
    const parts = eatParts();
    if (isWeekend(parts)) return fail(res, 403, 'Leo ni wikendi: hakuna kazi wala faida.', 'WEEKEND');

    const key = `${user.id}|${token}`;
    const start = db.taskStarts[key];
    if (!start || start.clipId !== clipId) {
      return fail(res, 400, 'Kipande hakikuanza vizuri. Anza upya.', 'BAD_TOKEN');
    }
    const elapsed = Date.now() - start.realStart;
    if (elapsed < CLIP_SECONDS * 1000 - 400) {
      return fail(res, 400, 'Lazima kusikiliza/kutazama kipande kwa sekunde 10 kamili kabla ya kupata faida.', 'TOO_SHORT');
    }

    const set = taskSetFor(user, parts.date);
    const item = set.items.find((i) => i.clipId === clipId);
    if (!item) return fail(res, 404, 'Kipande hakipo kwenye task zako za leo.', 'CLIP_NOT_FOUND');
    if (item.done) {
      delete db.taskStarts[key];
      saveDb();
      return fail(res, 409, 'Tayari umemaliza kipande hiki leo.', 'ALREADY_DONE');
    }

    const dayKey = taskDayKey(user.id, parts.date);
    if (!db.taskDays[dayKey]) db.taskDays[dayKey] = { done: {}, reward: 0 };
    db.taskDays[dayKey].done[clipId] = { ts: nowDate().toISOString(), reward: item.reward };
    db.taskDays[dayKey].reward += item.reward;
    delete db.taskStarts[key];

    creditProfit(user, item.reward, 'task_reward', `Task ${item.kind}: ${item.artist} - ${item.title} (VIP ${set.level})`, { clipId });
    saveDb();

    const after = taskSetFor(user, parts.date);
    ok(res, {
      reward: item.reward,
      profit: user.profit,
      tasks: after,
      message: `Hongera! Umepata TZS ${item.reward.toLocaleString()} kwenye mfuko wa faida.`,
    });
  })
);

// Deposits
app.get(
  '/api/deposits',
  auth(),
  wrap((req, res) => {
    const db = getDb();
    const list = db.deposits.filter((d) => d.userId === req.user.id).sort((a, b) => (a.createdAt < b.createdAt ? 1 : -1));
    ok(res, { deposits: list, networks: DEPOSIT_NETWORKS, user: publicUser(req.user) });
  })
);

app.post(
  '/api/deposits',
  auth(),
  wrap((req, res) => {
    const user = req.user;
    if (user.role !== 'member') return fail(res, 403, 'Admin haweki deposit.', 'ROLE');
    const db = getDb();
    const { network, amount, reference } = req.body || {};
    const net = getNetwork(network);
    if (!net) return fail(res, 400, 'Chagua mtandao wa deposit: M-Pesa, Tigo Pesa, Airtel Money au Halopesa.', 'NETWORK');
    const amt = Math.round(Number(amount));
    if (!Number.isFinite(amt) || amt < 1000) return fail(res, 400, 'Kiwango cha chini cha deposit ni TZS 1,000.', 'AMOUNT');
    if (!reference || String(reference).trim().length < 3) {
      return fail(res, 400, 'Weka namba ya muamala (reference) uliyopokea kwenye simu.', 'REFERENCE');
    }
    const deposit = {
      id: nextId('DP'),
      userId: user.id,
      memberName: user.names,
      network: net.name,
      networkId: net.id,
      amount: amt,
      reference: String(reference).trim(),
      status: 'pending',
      createdAt: nowDate().toISOString(),
    };
    db.deposits.push(deposit);
    addTxn(user, { type: 'deposit', amount: amt, bucket: 'main', note: `Deposit ${net.name} (${deposit.reference})`, status: 'pending', meta: { depositId: deposit.id } });
    saveDb();
    ok(res, { deposit, message: 'Deposit imetumwa. Itaonyeshwa pending hadi admin aithibitishe.' }, 201);
  })
);

// Withdrawals
app.get(
  '/api/withdrawals',
  auth(),
  wrap((req, res) => {
    const db = getDb();
    const list = db.withdrawals.filter((w) => w.userId === req.user.id).sort((a, b) => (a.createdAt < b.createdAt ? 1 : -1));
    ok(res, {
      withdrawals: list,
      window: withdrawalWindow(),
      rules: WITHDRAW_RULES,
      wallet: req.user.wallet ? { network: req.user.wallet.network, number: req.user.wallet.number, names: req.user.wallet.names } : null,
      profit: req.user.profit,
    });
  })
);

app.post(
  '/api/withdrawals',
  auth(),
  wrap((req, res) => {
    const user = req.user;
    const db = getDb();
    const { amount, walletPassword } = req.body || {};
    if (user.role !== 'member') return fail(res, 403, 'Admin hawezi kutoa hela.', 'ROLE');
    if (!user.wallet) return fail(res, 403, 'Lazima ufungue wallet account kwanza kabla ya kutoa hela.', 'WALLET_REQUIRED');
    if (!walletPassword || !verifySecret(walletPassword, user.wallet.passwordHash)) {
      return fail(res, 403, 'Password ya wallet si sahihi.', 'WALLET_PASSWORD');
    }
    const amt = Math.round(Number(amount));
    const check = validateWithdrawal(user, amt);
    if (check.error) return fail(res, 400, check.error, check.code);

    user.profit -= amt;
    const withdrawal = {
      id: nextId('WD'),
      userId: user.id,
      memberName: user.names,
      network: user.wallet.network,
      accountNumber: user.wallet.number,
      accountNames: user.wallet.names,
      amount: amt,
      fee: check.fee,
      net: check.net,
      status: 'pending',
      createdAt: nowDate().toISOString(),
    };
    db.withdrawals.push(withdrawal);
    const txn = addTxn(user, {
      type: 'withdrawal',
      amount: amt,
      bucket: 'profit',
      note: `Withdrawal to ${user.wallet.network} ${user.wallet.number} (fee 8%)`,
      status: 'pending',
      meta: { withdrawalId: withdrawal.id, fee: check.fee, net: check.net },
    });
    withdrawal.txnId = txn.id;
    saveDb();
    ok(
      res,
      {
        withdrawal,
        message: `Ombi la kutoa TZS ${amt.toLocaleString()} limepokelewa. Makato 8% = TZS ${check.fee.toLocaleString()}, utapokea TZS ${check.net.toLocaleString()}. Hali: PENDING.`,
        profit: user.profit,
      },
      201
    );
  })
);

// History
app.get(
  '/api/history',
  auth(),
  wrap((req, res) => {
    const db = getDb();
    const user = req.user;
    const txns = db.txns.filter((t) => t.userId === user.id).sort((a, b) => (a.ts < b.ts ? 1 : -1));
    ok(res, {
      txns: txns.slice(0, 300),
      withdrawals: db.withdrawals.filter((w) => w.userId === user.id).sort((a, b) => (a.createdAt < b.createdAt ? 1 : -1)),
      deposits: db.deposits.filter((d) => d.userId === user.id).sort((a, b) => (a.createdAt < b.createdAt ? 1 : -1)),
      user: publicUser(user),
    });
  })
);

// Packages (investment)
app.get(
  '/api/invest',
  auth(),
  wrap((req, res) => {
    const db = getDb();
    processUser(req.user);
    ok(res, {
      packages: listPackages(),
      invests: db.invests.filter((i) => i.userId === req.user.id).sort((a, b) => (a.createdAt < b.createdAt ? 1 : -1)),
      user: publicUser(req.user),
    });
  })
);

app.post(
  '/api/invest',
  auth(),
  wrap((req, res) => {
    const user = req.user;
    const db = getDb();
    if (user.role !== 'member') return fail(res, 403, 'Admin hawezi kuwekeza.', 'ROLE');
    const pkg = INVEST_PACKAGES.find((p) => p.id === req.body?.packageId);
    if (!pkg) return fail(res, 400, 'Chagua package sahihi ya uwekezaji.', 'PACKAGE');
    if (user.balance < pkg.capital) {
      return fail(res, 400, `Salio lako la mtaji halitoshi. Unahitaji TZS ${pkg.capital.toLocaleString()} (una TZS ${user.balance.toLocaleString()}).`, 'INSUFFICIENT_BALANCE');
    }
    user.balance -= pkg.capital;
    const parts = eatParts();
    const invest = {
      id: nextId('IV'),
      userId: user.id,
      packageId: pkg.id,
      packageName: pkg.name,
      capital: pkg.capital,
      dailyProfit: pkg.profit,
      days: 30,
      startDate: parts.date,
      accruedDays: 0,
      status: 'active',
      createdAt: nowDate().toISOString(),
    };
    db.invests.push(invest);
    addTxn(user, { type: 'invest', amount: pkg.capital, bucket: 'main', note: `Package ${pkg.name} (TZS ${pkg.capital.toLocaleString()})`, meta: { investId: invest.id } });
    processUser(user); // accrue day 1 profit
    payCommissionsSafe(user, pkg.capital, `package ${pkg.name}`);
    saveDb();
    ok(res, { invest, user: publicUser(user), message: `Uwekezaji ${pkg.name} umefanikiwa. Faida ya TZS ${pkg.profit.toLocaleString()} kwa siku itaingia kwenye mfuko wa faida.` }, 201);
  })
);

// Staking
app.get(
  '/api/staking',
  auth(),
  wrap((req, res) => {
    const db = getDb();
    processUser(req.user);
    const plans = listStaking();
    const stakes = db.stakes
      .filter((s) => s.userId === req.user.id)
      .map((s) => ({ ...s, daysLeft: Math.max(0, s.days - (daysSince(s.startDate) || 0)) }))
      .sort((a, b) => (a.createdAt < b.createdAt ? 1 : -1));
    ok(res, { plans, stakes, user: publicUser(req.user) });
  })
);

app.post(
  '/api/staking',
  auth(),
  wrap((req, res) => {
    const user = req.user;
    const db = getDb();
    if (user.role !== 'member') return fail(res, 403, 'Admin hawezi kuweka staking.', 'ROLE');
    const plan = STAKING_PLANS.find((p) => p.id === req.body?.planId);
    if (!plan) return fail(res, 400, 'Chagua mpango sahihi wa staking.', 'PLAN');
    if (user.balance < plan.capital) {
      return fail(res, 400, `Salio lako la mtaji halitoshi. Unahitaji TZS ${plan.capital.toLocaleString()}.`, 'INSUFFICIENT_BALANCE');
    }
    user.balance -= plan.capital;
    const parts = eatParts();
    const stake = {
      id: nextId('ST'),
      userId: user.id,
      planId: plan.id,
      bank: plan.bank,
      capital: plan.capital,
      profit: plan.profit,
      days: plan.days,
      startDate: parts.date,
      status: 'active',
      createdAt: nowDate().toISOString(),
    };
    db.stakes.push(stake);
    addTxn(user, { type: 'staking', amount: plan.capital, bucket: 'main', note: `Staking ${plan.bank} (${plan.days} siku)`, meta: { stakeId: stake.id } });
    saveDb();
    ok(res, { stake, user: publicUser(user), message: `Staking ${plan.bank} imefungwa. Baada ya siku ${plan.days}, mtaji TZS ${plan.capital.toLocaleString()} + faida TZS ${plan.profit.toLocaleString()} zitaingia kwenye mfuko wa faida.` }, 201);
  })
);

// VIP
app.get(
  '/api/vip',
  auth(),
  wrap((req, res) => {
    const user = req.user;
    processUser(user);
    const next = VIP_BY_LEVEL[(user.vipLevel || 1) + 1] || null;
    ok(res, { levels: VIP_LEVELS, current: VIP_BY_LEVEL[user.vipLevel], next, user: publicUser(user), clipSeconds: CLIP_SECONDS });
  })
);

app.post(
  '/api/vip/upgrade',
  auth(),
  wrap((req, res) => {
    const user = req.user;
    if (user.role !== 'member') return fail(res, 403, 'Admin hawezi kubadilisha VIP.', 'ROLE');
    const next = VIP_BY_LEVEL[(user.vipLevel || 1) + 1];
    if (!next) return fail(res, 400, 'Upana wa VIP umefikia kiwango cha juu kabisa (VIP 12).', 'MAX_LEVEL');
    const total = user.balance + user.profit;
    if (total < next.upgradeCost) {
      return fail(res, 400, `Salio halitoshi. VIP ${next.level} inagharimu TZS ${next.upgradeCost.toLocaleString()}; una TZS ${total.toLocaleString()} (mtaji + faida).`, 'INSUFFICIENT_BALANCE');
    }
    let remaining = next.upgradeCost;
    const fromMain = Math.min(user.balance, remaining);
    user.balance -= fromMain;
    remaining -= fromMain;
    if (remaining > 0) user.profit -= remaining;
    user.vipLevel = next.level;
    addTxn(user, {
      type: 'vip_upgrade',
      amount: next.upgradeCost,
      bucket: 'main',
      note: `VIP ${next.level} upgrade (${next.clips} clips/day, TZS ${next.perClip.toLocaleString()} per clip)`,
    });
    saveDb();
    ok(res, { user: publicUser(user), level: next, message: `Hongera! Sasa uko VIP ${next.level}: vipande ${next.clips} kwa siku, TZS ${next.perClip.toLocaleString()} kwa kila kipande.` });
  })
);

// Team
app.get(
  '/api/team',
  auth(),
  wrap((req, res) => {
    const user = req.user;
    processUser(user);
    const stats = teamStats(user);
    ok(res, { ...stats, user: publicUser(user) });
  })
);

// Gift code
app.post(
  '/api/gift/redeem',
  auth(),
  wrap((req, res) => {
    const user = req.user;
    const db = getDb();
    if (user.role !== 'member') return fail(res, 403, 'Admin hawezi kutumia gift code.', 'ROLE');
    const code = String(req.body?.code || '').trim().toUpperCase();
    if (!code) return fail(res, 400, 'Weka gift code.', 'CODE');
    const gift = db.giftCodes.find((g) => g.code === code);
    if (!gift || !gift.active) return fail(res, 404, 'Gift code hii haipo au imezimwa.', 'GIFT_NOT_FOUND');
    if (gift.usedBy?.includes(user.id)) return fail(res, 409, 'Tayari umetumia gift code hii.', 'GIFT_USED');
    if (gift.used >= gift.maxUses) return fail(res, 400, 'Gift code hii imekwisha kutumika.', 'GIFT_EXHAUSTED');
    gift.used += 1;
    gift.usedBy = [...(gift.usedBy || []), user.id];
    creditProfit(user, gift.amount, 'gift', `Gift code ${gift.code}`);
    saveDb();
    ok(res, { amount: gift.amount, profit: user.profit, message: `Hongera! Umepata TZS ${gift.amount.toLocaleString()} kwenye mfuko wa faida.` });
  })
);

// ---------------------------------------------------------------------------
// Admin API
// ---------------------------------------------------------------------------
app.get(
  '/api/admin/summary',
  auth(),
  adminOnly,
  wrap((req, res) => {
    const db = getDb();
    const members = db.users.filter((u) => u.role === 'member');
    ok(res, {
      members: members.length,
      pendingDeposits: db.deposits.filter((d) => d.status === 'pending').length,
      pendingWithdrawals: db.withdrawals.filter((w) => w.status === 'pending').length,
      totalDeposits: db.deposits.filter((d) => d.status === 'approved').reduce((s, d) => s + d.amount, 0),
      totalWithdrawals: db.withdrawals.filter((w) => w.status === 'successful').reduce((s, w) => s + w.amount, 0),
      totalProfitPaid: db.txns.filter((t) => t.bucket === 'profit' && t.amount > 0 && t.type !== 'withdrawal').reduce((s, t) => s + t.amount, 0),
      giftCodes: db.giftCodes.length,
    });
  })
);

app.get(
  '/api/admin/deposits',
  auth(),
  adminOnly,
  wrap((req, res) => {
    const db = getDb();
    ok(res, { deposits: [...db.deposits].sort((a, b) => (a.createdAt < b.createdAt ? 1 : -1)) });
  })
);

app.post(
  '/api/admin/deposits/:id/:action',
  auth(),
  adminOnly,
  wrap((req, res) => {
    const db = getDb();
    const { id, action } = req.params;
    if (!['approve', 'reject'].includes(action)) return fail(res, 400, 'Action si sahihi.', 'ACTION');
    const deposit = db.deposits.find((d) => d.id === id);
    if (!deposit) return fail(res, 404, 'Deposit haipo.', 'NOT_FOUND');
    if (deposit.status !== 'pending') return fail(res, 409, `Deposit hii tayari ni ${deposit.status}.`, 'ALREADY_PROCESSED');
    const member = findUserById(deposit.userId);
    if (!member) return fail(res, 404, 'Mwanachama haipo.', 'NOT_FOUND');
    deposit.processedAt = nowDate().toISOString();
    deposit.processedBy = req.user.id;
    if (action === 'approve') {
      deposit.status = 'approved';
    } else {
      deposit.status = 'rejected';
    }
    const txn = db.txns.find((t) => t.meta?.depositId === deposit.id);
    if (txn) txn.status = deposit.status;
    if (action === 'approve') {
      creditMain(member, deposit.amount, 'deposit_confirmed', `Deposit imethibitishwa (${deposit.network} ${deposit.reference})`, { depositId: deposit.id });
      payCommissionsSafe(member, deposit.amount, `deposit ${deposit.network}`, deposit.amount);
    }
    saveDb();
    ok(res, { deposit, message: action === 'approve' ? 'Deposit imethibitishwa na salio limeongezwa.' : 'Deposit imekataliwa.' });
  })
);

app.get(
  '/api/admin/withdrawals',
  auth(),
  adminOnly,
  wrap((req, res) => {
    const db = getDb();
    ok(res, { withdrawals: [...db.withdrawals].sort((a, b) => (a.createdAt < b.createdAt ? 1 : -1)), window: withdrawalWindow() });
  })
);

app.post(
  '/api/admin/withdrawals/:id/:action',
  auth(),
  adminOnly,
  wrap((req, res) => {
    const db = getDb();
    const { id, action } = req.params;
    if (!['approve', 'reject'].includes(action)) return fail(res, 400, 'Action si sahihi.', 'ACTION');
    const wd = db.withdrawals.find((w) => w.id === id);
    if (!wd) return fail(res, 404, 'Ombi la uondoaji halipo.', 'NOT_FOUND');
    if (wd.status !== 'pending') return fail(res, 409, `Ombi hili tayari ni ${wd.status}.`, 'ALREADY_PROCESSED');
    const member = findUserById(wd.userId);
    if (!member) return fail(res, 404, 'Mwanachama haipo.', 'NOT_FOUND');
    wd.processedAt = nowDate().toISOString();
    wd.processedBy = req.user.id;
    const txn = db.txns.find((t) => t.id === wd.txnId);
    if (action === 'approve') {
      wd.status = 'successful';
      if (txn) txn.status = 'successful';
      addTxn(member, { type: 'withdrawal_fee', amount: wd.fee, bucket: 'info', note: `Makato ya uondoaji 8% (${wd.id})`, meta: { withdrawalId: wd.id } });
    } else {
      wd.status = 'rejected';
      if (txn) txn.status = 'rejected';
      member.profit += wd.amount;
      addTxn(member, { type: 'withdrawal_refund', amount: wd.amount, bucket: 'profit', note: `Ombi la uondoaji ${wd.id} limekataliwa, hela imerudishwa.`, meta: { withdrawalId: wd.id } });
    }
    saveDb();
    ok(res, { withdrawal: wd, message: action === 'approve' ? 'Uondoaji umefanikiwa (successful).' : 'Uondoaji umekataliwa na hela imerudishwa kwenye faida.' });
  })
);

app.get(
  '/api/admin/users',
  auth(),
  adminOnly,
  wrap((req, res) => {
    const db = getDb();
    const members = db.users
      .filter((u) => u.role === 'member')
      .sort((a, b) => (a.createdAt < b.createdAt ? 1 : -1))
      .map((u) => ({ ...publicUser(u), teamSize: countTeam(u.id) }));
    ok(res, { users: members });
  })
);

app.get(
  '/api/admin/giftcodes',
  auth(),
  adminOnly,
  wrap((req, res) => {
    const db = getDb();
    ok(res, { giftCodes: db.giftCodes });
  })
);

app.post(
  '/api/admin/giftcodes',
  auth(),
  adminOnly,
  wrap((req, res) => {
    const db = getDb();
    const code = String(req.body?.code || '').trim().toUpperCase();
    const amount = Math.round(Number(req.body?.amount));
    const maxUses = Math.max(1, Math.round(Number(req.body?.maxUses) || 1));
    if (!code || code.length < 4) return fail(res, 400, 'Gift code iwe na herufi 4 au zaidi.', 'CODE');
    if (!Number.isFinite(amount) || amount <= 0) return fail(res, 400, 'Weka kiasi sahihi cha gift code.', 'AMOUNT');
    if (db.giftCodes.some((g) => g.code === code)) return fail(res, 409, 'Gift code hii ipo tayari.', 'DUPLICATE');
    const gift = { code, amount, maxUses, used: 0, usedBy: [], active: true, createdAt: nowDate().toISOString() };
    db.giftCodes.push(gift);
    saveDb();
    ok(res, { gift }, 201);
  })
);

app.get(
  '/api/admin/regcodes',
  auth(),
  adminOnly,
  wrap((req, res) => {
    const db = getDb();
    ok(res, { regCodes: db.regCodes });
  })
);

app.post(
  '/api/admin/regcodes',
  auth(),
  adminOnly,
  wrap((req, res) => {
    const db = getDb();
    const code = String(req.body?.code || '').trim().toUpperCase();
    const maxUses = Math.max(1, Math.round(Number(req.body?.maxUses) || 100));
    const note = String(req.body?.note || 'Admin code');
    if (!code || code.length < 4) return fail(res, 400, 'Registration code iwe na herufi 4 au zaidi.', 'CODE');
    if (db.regCodes.some((r) => r.code === code)) return fail(res, 409, 'Code hii ipo tayari.', 'DUPLICATE');
    const rc = { code, note, maxUses, used: 0, active: true };
    db.regCodes.push(rc);
    saveDb();
    ok(res, { regCode: rc }, 201);
  })
);

// ---------------------------------------------------------------------------
// Static frontend (Vite build output)
// ---------------------------------------------------------------------------
if (fs.existsSync(DIST)) {
  app.use(express.static(DIST, { index: false, maxAge: '1h' }));
}

app.use((req, res, next) => {
  if (req.method !== 'GET') return next();
  if (req.path.startsWith('/api')) return fail(res, 404, 'API haipo.', 'NOT_FOUND');
  const indexFile = path.join(DIST, 'index.html');
  if (fs.existsSync(indexFile)) return res.sendFile(indexFile);
  return res.status(404).type('text/plain').send('Frontend haijajengwa bado. Run: npm run build');
});

app.use((err, req, res, next) => {
  handleErr(res, err);
});

app.listen(PORT, '0.0.0.0', () => {
  console.log(`FESTIVAL REPUBLIC UK running on http://0.0.0.0:${PORT}`);
});

// helpers used above -------------------------------------------------------
function daysSince(dateStr) {
  const today = eatParts().date;
  return Math.floor(Date.parse(`${today}T00:00:00Z`) / 86400000) - Math.floor(Date.parse(`${dateStr}T00:00:00Z`) / 86400000);
}

function payCommissionsSafe(user, amount, label) {
  try {
    const db = getDb();
    let uplineId = user.referredBy;
    for (const tier of TEAM_COMMISSION) {
      if (!uplineId) break;
      const upline = findUserById(uplineId);
      if (!upline) break;
      const bonus = Math.round(amount * tier.rate);
      if (bonus > 0) {
        creditProfit(upline, bonus, 'commission', `Komisheni ${tier.tier} (${Math.round(tier.rate * 100)}%) kutoka kwa ${maskName(user.names)} - ${label}`);
      }
      uplineId = upline.referredBy;
    }
    if (db.users.length) saveDb();
  } catch (err) {
    console.error('[commission]', err);
  }
}
