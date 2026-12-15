import { useCallback, useEffect, useState } from 'react';
import { api, fmtTZS, fmtDate } from '../api.js';
import { Icon, Btn, Card, Field, Alert, Pill, Loading, Modal } from '../ui.jsx';

const ERR_EN = {
  NETWORK: 'Choose a valid network.',
  NUMBER: 'Enter a valid phone number.',
  NAMES: 'Enter your account names.',
  PASSWORD: 'Password must be at least 6 characters.',
  WALLET_EXISTS: 'Your wallet is already open and can never be changed.',
  MIN_AMOUNT: 'Minimum withdrawal is TZS 5,000.',
  INSUFFICIENT_PROFIT: 'Your profit fund is not enough for this withdrawal.',
  WITHDRAW_CLOSED: 'Withdrawals are open Monday to Friday 11:00 - 18:00 only.',
  WALLET_REQUIRED: 'Open your wallet account first.',
  WALLET_PASSWORD: 'Wallet password is not correct.',
  AMOUNT: 'Enter a valid amount.',
  REFERENCE: 'Enter the transaction reference you received by SMS.',
  WEEKEND: 'No withdrawals on Saturday and Sunday.',
};

function msgOf(e, lang) {
  if (lang === 'en' && e.code && ERR_EN[e.code]) return ERR_EN[e.code];
  return e.message;
}

export default function Wallet({ tab = 'deposit', me, refresh, config, t, lang, go }) {
  const currentTab = tab === 'withdraw' ? 'withdraw' : 'deposit';
  const [loading, setLoading] = useState(true);
  const [err, setErr] = useState('');
  const [ok, setOk] = useState('');
  const [busy, setBusy] = useState('');
  const [deposits, setDeposits] = useState([]);
  const [wd, setWd] = useState(null); // withdrawals payload
  const [depForm, setDepForm] = useState({ network: '', amount: '', reference: '' });
  const [walletForm, setWalletForm] = useState({ network: '', number: '', names: '', password: '' });
  const [wdForm, setWdForm] = useState({ amount: '', walletPassword: '' });
  const [confirmWallet, setConfirmWallet] = useState(false);

  const networks = (config && config.networks) || [];
  const walletNetworks = (config && config.walletNetworks) || [];
  const rules = (config && config.withdrawRules) || { min: 5000, feeRate: 0.08, openHour: 11, closeHour: 18 };

  const load = useCallback(async () => {
    try {
      if (currentTab === 'deposit') {
        const d = await api('/deposits');
        setDeposits(d.deposits || []);
      } else {
        const d = await api('/withdrawals');
        setWd(d);
      }
    } catch (e) {
      setErr(msgOf(e, lang));
    } finally {
      setLoading(false);
    }
  }, [currentTab, lang]);

  useEffect(() => {
    setLoading(true);
    setErr('');
    setOk('');
    load();
  }, [load]);

  useEffect(() => {
    if (!depForm.network && networks.length) {
      setDepForm((f) => ({ ...f, network: networks[0].id }));
    }
  }, [networks, depForm.network]);

  useEffect(() => {
    if (wd && !wd.wallet && !walletForm.network && walletNetworks.length) {
      setWalletForm((f) => ({ ...f, network: walletNetworks[0] }));
    }
  }, [wd, walletNetworks, walletForm.network]);

  const submitDeposit = async (e) => {
    e.preventDefault();
    setErr('');
    setOk('');
    setBusy('deposit');
    try {
      const d = await api('/deposits', {
        method: 'POST',
        body: { network: depForm.network, amount: Number(depForm.amount), reference: depForm.reference },
      });
      setOk(
        t(
          `Deposit request submitted. Status: PENDING. It will be approved by the admin after payment is confirmed.`,
          `Ombi la deposit limetumwa. Hali: PENDING. Litathibitishwa na admin baada ya malipo kuthibitishwa.`
        )
      );
      setDepForm((f) => ({ ...f, amount: '', reference: '' }));
      await load();
      await refresh();
      return d;
    } catch (e2) {
      setErr(msgOf(e2, lang));
    } finally {
      setBusy('');
    }
  };

  const submitWallet = async (e) => {
    e.preventDefault();
    setErr('');
    setOk('');
    setBusy('wallet');
    try {
      await api('/wallet/setup', {
        method: 'POST',
        body: {
          network: walletForm.network,
          number: walletForm.number,
          names: walletForm.names,
          password: walletForm.password,
        },
      });
      setConfirmWallet(false);
      setOk(
        t(
          'Wallet account opened. Your network, number, names and password are locked for withdrawals and can never be changed.',
          'Wallet account imefunguliwa. Mtandao, namba, majina na password yako vimefungwa kwa uondoaji na havitabadilishwa tena.'
        )
      );
      await load();
      await refresh();
    } catch (e2) {
      setConfirmWallet(false);
      setErr(msgOf(e2, lang));
    } finally {
      setBusy('');
    }
  };

  const submitWithdraw = async (e) => {
    e.preventDefault();
    setErr('');
    setOk('');
    setBusy('withdraw');
    try {
      const d = await api('/withdrawals', {
        method: 'POST',
        body: { amount: Number(wdForm.amount), walletPassword: wdForm.walletPassword },
      });
      setOk(
        d.message ||
          t(
            'Withdrawal request submitted. Status: PENDING. It becomes SUCCESSFUL once paid.',
            'Ombi la uondoaji limetumwa. Hali: PENDING. Inakuwa SUCCESSFUL yakipokelewa.'
          )
      );
      setWdForm({ amount: '', walletPassword: '' });
      await load();
      await refresh();
    } catch (e2) {
      setErr(msgOf(e2, lang));
    } finally {
      setBusy('');
    }
  };

  const amountNum = Number(wdForm.amount) || 0;
  const fee = Math.round(amountNum * rules.feeRate);
  const net = amountNum - fee;
  const selectedNetwork = networks.find((n) => n.id === depForm.network);

  if (loading) return <Loading label={t('Loading wallet...', 'Inapakia wallet...')} />;

  return (
    <div className="page">
      <div className="page-head">
        <div>
          <h1>{currentTab === 'deposit' ? t('Deposit', 'Weka hela') : t('Withdraw', 'Toa hela')}</h1>
          <p className="muted small">
            {t('Capital balance', 'Salio la mtaji')}: <b>{fmtTZS(me.user.balance)}</b> · {t('Profit fund', 'Mfuko wa faida')}:{' '}
            <b className="amount-plus">{fmtTZS(me.user.profit)}</b>
          </p>
        </div>
        <div className="row">
          <Btn variant={currentTab === 'deposit' ? 'gold' : 'ghost'} size="sm" onClick={() => go('/deposit')}>
            <Icon name="deposit" size={16} /> {t('Deposit', 'Deposit')}
          </Btn>
          <Btn variant={currentTab === 'withdraw' ? 'gold' : 'ghost'} size="sm" onClick={() => go('/withdraw')}>
            <Icon name="withdraw" size={16} /> {t('Withdraw', 'Withdraw')}
          </Btn>
        </div>
      </div>

      {ok ? <Alert kind="success">{ok}</Alert> : null}
      {err ? <Alert kind="error">{err}</Alert> : null}

      {currentTab === 'deposit' ? (
        <div className="split">
          <Card
            title={t('Deposit via mobile money', 'Weka hela kwa mitandao')}
            subtitle={t(
              'Send the amount to the number below, then submit the transaction reference.',
              'Tuma kiasi kwa namba iliyo chini, kisha weka namba ya muamala (reference).'
            )}
          >
            <div className="net-grid">
              {networks.map((n) => (
                <button
                  type="button"
                  key={n.id}
                  className={`net-card ${depForm.network === n.id ? 'on' : ''}`}
                  onClick={() => setDepForm((f) => ({ ...f, network: n.id }))}
                >
                  <span className="net-name">{n.name}</span>
                  <strong>{n.number}</strong>
                </button>
              ))}
            </div>
            <form className="form-grid mt" onSubmit={submitDeposit}>
              <Field
                label={t('Amount (TZS)', 'Kiasi (TZS)')}
                hint={selectedNetwork ? `${t('Network', 'Mtandao')}: ${selectedNetwork.name}` : ''}
              >
                <input
                  type="number"
                  min="1000"
                  step="500"
                  value={depForm.amount}
                  onChange={(e) => setDepForm((f) => ({ ...f, amount: e.target.value }))}
                  placeholder="25000"
                  required
                />
              </Field>
              <Field
                label={t('Transaction reference', 'Namba ya muamala (reference)')}
                hint={t('The code you received by SMS after sending the money.', 'Namba uliyopokea kwa SMS baada ya kutuma hela.')}
              >
                <input
                  value={depForm.reference}
                  onChange={(e) => setDepForm((f) => ({ ...f, reference: e.target.value }))}
                  placeholder="e.g. 9F7H2K1QW"
                  required
                />
              </Field>
              <Btn type="submit" variant="gold" size="lg" loading={busy === 'deposit'}>
                {t('Submit deposit', 'Tuma deposit')}
              </Btn>
            </form>
            <p className="small muted mt">
              {t(
                'Deposits are reviewed by the admin. Pending deposits are shown below and turn SUCCESSFUL after approval: the amount enters your capital balance, and your inviter receives a team bonus automatically.',
                'Deposit hupitiwa na admin. Deposit zilizosubiri zinaonyeshwa chini na zinakuwa SUCCESSFUL zikithibitishwa: kiasi kinaingia kwenye salio la mtaji, na mwalikaji wako anapata bonasi ya team moja kwa moja.'
              )}
            </p>
          </Card>

          <Card title={t('My deposits', 'Deposit zangu')}>
            {deposits.length === 0 ? (
              <p className="muted small">{t('No deposits yet.', 'Bado hakuna deposit.')}</p>
            ) : (
              <div className="list">
                {deposits.map((d) => (
                  <div className="list-row" key={d.id}>
                    <div>
                      <strong>{fmtTZS(d.amount)}</strong>
                      <div className="muted small">
                        {d.network} · {d.reference} · {fmtDate(d.createdAt, lang)}
                      </div>
                    </div>
                    <Pill status={d.status}>
                      {d.status === 'pending'
                        ? t('PENDING', 'PENDING')
                        : d.status === 'approved'
                          ? t('SUCCESSFUL', 'SUCCESSFUL')
                          : t('REJECTED', 'REJECTED')}
                    </Pill>
                  </div>
                ))}
              </div>
            )}
          </Card>
        </div>
      ) : (
        <>
          {wd && !wd.wallet ? (
            <div className="split">
              <Card
                title={t('Open your wallet account', 'Fungua akaunti yako ya wallet')}
                subtitle={t(
                  'You must open a wallet account once before withdrawing. Network, number, names and password are locked forever and used for withdrawals only.',
                  'Lazima ufungue akaunti ya wallet mara moja kabla ya kutoa. Mtandao, namba, majina na password vinafungwa milele na vinatumika kwa uondoaji tu.'
                )}
                tone="gold-tone"
              >
                <Alert kind="warning">
                  {t(
                    'Important: after saving you cannot change or edit these details again.',
                    'Muhimu: baada ya kuhifadhi hutaweza kubadilisha au kuhariri taarifa hizi tena.'
                  )}
                </Alert>
                <form className="form-grid mt" onSubmit={(e) => { e.preventDefault(); setConfirmWallet(true); }}>
                  <Field label={t('Network', 'Aina ya mtandao')}>
                    <select value={walletForm.network} onChange={(e) => setWalletForm((f) => ({ ...f, network: e.target.value }))} required>
                      {walletNetworks.map((n) => (
                        <option key={n} value={n}>
                          {n}
                        </option>
                      ))}
                    </select>
                  </Field>
                  <Field label={t('Phone number', 'Namba ya simu')}>
                    <input
                      value={walletForm.number}
                      onChange={(e) => setWalletForm((f) => ({ ...f, number: e.target.value }))}
                      placeholder="07XXXXXXXX"
                      inputMode="tel"
                      required
                    />
                  </Field>
                  <Field label={t('Account names', 'Majina ya akaunti')}>
                    <input
                      value={walletForm.names}
                      onChange={(e) => setWalletForm((f) => ({ ...f, names: e.target.value }))}
                      placeholder={t('Names as registered on the network', 'Majina kama yalivyosajiliwa kwenye mtandao')}
                      required
                    />
                  </Field>
                  <Field label={t('Wallet password', 'Password ya wallet')} hint={t('At least 6 characters. Needed for every withdrawal.', 'Angalau herufi 6. Inahitajika kwa kila uondoaji.')}>
                    <input
                      type="password"
                      value={walletForm.password}
                      onChange={(e) => setWalletForm((f) => ({ ...f, password: e.target.value }))}
                      minLength={6}
                      required
                    />
                  </Field>
                  <Btn type="submit" variant="gold" size="lg" loading={busy === 'wallet' && confirmWallet}>
                    <Icon name="shield" size={16} /> {t('Open wallet account (permanent)', 'Fungua wallet account (ya kudumu)')}
                  </Btn>
                </form>
              </Card>
              <Card title={t('Deposit networks', 'Mitandao ya deposit')}>
                <p className="muted small">
                  {t('Deposit is done through these networks:', 'Deposit hufanywa kupitia mitandao hii:')}{' '}
                  {networks.map((n) => n.name).join(', ')}
                </p>
                <p className="small muted">
                  {t(
                    'The wallet account is only for receiving your withdrawn profit. It does not change the deposit networks.',
                    'Akaunti ya wallet ni ya kupokea faida yako tu. Haibadilishi mitandao ya deposit.'
                  )}
                </p>
              </Card>
            </div>
          ) : (
            <div className="split">
              <Card
                title={t('Withdraw profit', 'Toa faida')}
                subtitle={t(
                  `Minimum TZS ${rules.min.toLocaleString()} · Fee 8% · Monday - Friday 11:00 - 18:00 (East Africa Time)`,
                  `Kiwango cha chini TZS ${rules.min.toLocaleString()} · Makato 8% · Jumatatu - Ijumaa 11:00 - 18:00`
                )}
                tone="gold-tone"
              >
                {wd && wd.wallet ? (
                  <div className="wallet-lock">
                    <div className="row between wrap">
                      <div>
                        <span className="muted small">{t('Locked wallet (withdrawals only)', 'Wallet iliyofungwa (uondoaji tu)')}</span>
                        <strong>
                          {wd.wallet.network} · {wd.wallet.number}
                        </strong>
                        <div className="muted small">{wd.wallet.names}</div>
                      </div>
                      <span className="pill ok">
                        <Icon name="shield" size={14} /> {t('Locked', 'Imefungwa')}
                      </span>
                    </div>
                  </div>
                ) : null}
                <div className="note mt">
                  {t(
                    'Only profit can be withdrawn. Capital (mtaji) stays in your account and cannot be withdrawn.',
                    'Kinachotolewa ni faida tu. Mtaji unabaki kwenye akaunti yako na hauwezi kutolewa.'
                  )}
                </div>
                {wd && !wd.window.ok ? (
                  <Alert kind="warning">
                    {wd.window.timeOk
                      ? t(
                          `${wd.window.dayName}: withdrawals are open Monday to Friday only. Today no withdrawal can be made.`,
                          `${wd.window.dayName}: uondoaji unafanywa Jumatatu - Ijumaa tu. Leo hakuwezi kutoa.`
                        )
                      : t(
                          `Withdrawals open at 11:00 and close at 18:00. Now it is ${String(wd.window.hour).padStart(2, '0')}:${String(wd.window.minute).padStart(2, '0')}.`,
                          `Uondoaji unafunguliwa saa 11:00 na kufungwa saa 18:00. Sasa ni ${String(wd.window.hour).padStart(2, '0')}:${String(wd.window.minute).padStart(2, '0')}.`
                        )}
                  </Alert>
                ) : (
                  <Alert kind="success">
                    {t('Withdrawal window is open now. You can withdraw up to', 'Dirisha la uondoaji limefunguka sasa. Unaweza kutoa hadi')}{' '}
                    {fmtTZS(wd ? wd.profit : me.user.profit)}.
                  </Alert>
                )}
                <form className="form-grid mt" onSubmit={submitWithdraw}>
                  <Field label={t('Amount to withdraw (TZS)', 'Kiasi cha kutoa (TZS)')} hint={`${t('Minimum', 'Kiwango cha chini')} ${rules.min.toLocaleString()}`}>
                    <input
                      type="number"
                      min={rules.min}
                      step="100"
                      value={wdForm.amount}
                      onChange={(e) => setWdForm((f) => ({ ...f, amount: e.target.value }))}
                      placeholder={String(rules.min)}
                      required
                    />
                  </Field>
                  <Field label={t('Wallet password', 'Password ya wallet')}>
                    <input
                      type="password"
                      value={wdForm.walletPassword}
                      onChange={(e) => setWdForm((f) => ({ ...f, walletPassword: e.target.value }))}
                      required
                    />
                  </Field>
                  <div className="fee-box">
                    <div className="row between">
                      <span>{t('Amount', 'Kiasi')}</span>
                      <b>{fmtTZS(amountNum)}</b>
                    </div>
                    <div className="row between">
                      <span>{t('Fee 8%', 'Makato 8%')}</span>
                      <b className="amount-minus">-{fmtTZS(fee)}</b>
                    </div>
                    <div className="row between total">
                      <span>{t('You receive', 'Utapokea')}</span>
                      <b className="amount-plus">{fmtTZS(net)}</b>
                    </div>
                  </div>
                  <Btn
                    type="submit"
                    variant="gold"
                    size="lg"
                    loading={busy === 'withdraw'}
                    disabled={!wd || !wd.window.ok || amountNum < rules.min || amountNum > (wd ? wd.profit : me.user.profit)}
                  >
                    <Icon name="withdraw" size={16} /> {t('Request withdrawal', 'Tuma ombi la kutoa')}
                  </Btn>
                </form>
              </Card>

              <Card
                title={t('Withdrawal history', 'Historia ya uondoaji')}
                subtitle={t('PENDING while processing, SUCCESSFUL once paid.', 'PENDING wakati wa kushughulikia, SUCCESSFUL yakipokelewa.')}
              >
                {!wd || wd.withdrawals.length === 0 ? (
                  <p className="muted small">{t('No withdrawals yet.', 'Bado hakuna uondoaji.')}</p>
                ) : (
                  <div className="list">
                    {wd.withdrawals.map((w) => (
                      <div className="list-row" key={w.id}>
                        <div>
                          <strong>{fmtTZS(w.amount)}</strong>
                          <div className="muted small">
                            {w.network} · {w.accountNumber} · {t('fee', 'makato')} {fmtTZS(w.fee)} · {t('net', 'utaPokea')} {fmtTZS(w.net)}
                          </div>
                          <div className="muted small">{fmtDate(w.createdAt, lang)}</div>
                        </div>
                        <Pill status={w.status}>
                          {w.status === 'pending'
                            ? t('PENDING', 'PENDING')
                            : w.status === 'successful'
                              ? t('SUCCESSFUL', 'SUCCESSFUL')
                              : t('REJECTED', 'REJECTED')}
                        </Pill>
                      </div>
                    ))}
                  </div>
                )}
              </Card>
            </div>
          )}
        </>
      )}

      {confirmWallet ? (
        <Modal title={t('Confirm wallet details', 'Thibitisha taarifa za wallet')} onClose={() => !busy && setConfirmWallet(false)}>
          <Alert kind="warning">
            {t(
              'Once saved these details cannot be changed. They will be used for every withdrawal.',
              'Zikihifadhiwa taarifa hizi hazitabadilishwa. Zitatumika kwa kila uondoaji.'
            )}
          </Alert>
          <div className="summary mt">
            <div className="row between">
              <span>{t('Network', 'Mtandao')}</span>
              <b>{walletForm.network}</b>
            </div>
            <div className="row between">
              <span>{t('Number', 'Namba')}</span>
              <b>{walletForm.number}</b>
            </div>
            <div className="row between">
              <span>{t('Names', 'Majina')}</span>
              <b>{walletForm.names}</b>
            </div>
          </div>
          <div className="row mt">
            <Btn variant="gold" onClick={submitWallet} loading={busy === 'wallet'}>
              {t('Yes, save permanently', 'Ndio, hifadhi kudumu')}
            </Btn>
            <Btn variant="ghost" onClick={() => setConfirmWallet(false)} disabled={busy === 'wallet'}>
              {t('Cancel', 'Ghairi')}
            </Btn>
          </div>
        </Modal>
      ) : null}
    </div>
  );
}
