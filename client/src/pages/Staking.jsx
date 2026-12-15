import { useCallback, useEffect, useState } from 'react';
import { api, fmtTZS, fmtDate, addDays } from '../api.js';
import { Icon, Btn, Card, Alert, Pill, Loading, Modal, Stat, ProgressBar } from '../ui.jsx';

export default function Staking({ me, refresh, t, lang }) {
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);
  const [err, setErr] = useState('');
  const [ok, setOk] = useState('');
  const [busy, setBusy] = useState('');
  const [pick, setPick] = useState(null);

  const load = useCallback(async () => {
    try {
      const d = await api('/staking');
      setData(d);
      setErr('');
    } catch (e) {
      setErr(e.message);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    load();
    refresh();
  }, [load, refresh]);

  const confirm = async () => {
    if (!pick) return;
    setBusy('stake');
    setErr('');
    setOk('');
    try {
      const d = await api('/staking', { method: 'POST', body: { planId: pick.id } });
      setOk(
        d.message ||
          t(
            `Staking ${pick.bank} opened. After ${pick.days} days the capital plus profit enters your profit fund.`,
            `Staking ${pick.bank} imefungwa. Baada ya siku ${pick.days}, mtaji pamoja na faida vinaingia kwenye mfuko wa faida.`
          )
      );
      setPick(null);
      await load();
      await refresh();
    } catch (e2) {
      setErr(e2.message);
      setPick(null);
    } finally {
      setBusy('');
    }
  };

  if (loading) return <Loading label={t('Loading staking...', 'Inapakia staking...')} />;
  if (!data) return <Alert kind="error">{err || t('Could not load staking data.', 'Imeshindikana kupakia taarifa za staking.')}</Alert>;

  const plans = data.plans || [];
  const stakes = data.stakes || [];
  const active = stakes.filter((s) => s.status === 'active');
  const user = data.user || me.user;
  const today = new Date();
  const lockedCapital = active.reduce((s, x) => s + x.capital, 0);
  const pendingProfit = active.reduce((s, x) => s + x.profit, 0);

  return (
    <div className="page">
      <div className="page-head">
        <div>
          <h1>{t('Staking bank', 'Staking bank')}</h1>
          <p className="muted small">
            {t(
              'Stake capital on a bank plan. When the days finish, the capital AND the profit enter your profit fund together, and you can withdraw them.',
              'Weka mtaji kwenye mpango wa benki. Siku zinapoisha, mtaji NA faida vinaingia pamoja kwenye mfuko wa faida, na unaweza kutoa.'
            )}
          </p>
        </div>
        <span className="pill info">
          {t('Capital balance', 'Salio la mtaji')}: <b>{fmtTZS(user.balance)}</b>
        </span>
      </div>

      {ok ? <Alert kind="success">{ok}</Alert> : null}
      {err ? <Alert kind="error">{err}</Alert> : null}

      <div className="grid four">
        <Stat label={t('Capital', 'Mtaji')} value={fmtTZS(user.balance)} sub={t('Available to stake', 'Unaweza kuweka')} icon="deposit" />
        <Stat label={t('Profit fund', 'Mfuko wa faida')} value={fmtTZS(user.profit)} sub={t('Withdrawable profit', 'Faida inayotolewa')} tone="gold" icon="withdraw" />
        <Stat label={t('Active staking', 'Staking hai')} value={String(active.length)} sub={`${t('Capital locked', 'Mtaji umefungwa')}: ${fmtTZS(lockedCapital)}`} tone="green" icon="stake" />
        <Stat label={t('Profit waiting at maturity', 'Faida inayosubiri kukomaa')} value={fmtTZS(pendingProfit)} sub={t('Enters profit fund with capital', 'Inaingia mfuko wa faida na mtaji')} tone="gold" icon="clock" />
      </div>

      <Card
        title={t('Staking plans (banks)', 'Mipango ya staking (benki)')}
        subtitle={t('CRDB, NMB, NBC, PAO, DGP, DRAME, TIME and DORO. The capital is deducted from your capital balance.', 'CRDB, NMB, NBC, PAO, DGP, DRAME, TIME na DORO. Mtaji hutolewa kwenye salio lako la mtaji.')}
      >
        <div className="stake-grid">
          {plans.map((p) => {
            const can = user.balance >= p.capital;
            return (
              <div className={`stake-card ${can ? '' : 'locked'}`} key={p.id}>
                <div className="stake-top">
                  <span className="bank-badge">{p.bank}</span>
                  <span className="pill gold">{p.days} {t('days', 'siku')}</span>
                </div>
                <div className="stake-line">
                  <span>{t('Capital (mtaji)', 'Mtaji')}</span>
                  <strong>{fmtTZS(p.capital)}</strong>
                </div>
                <div className="stake-line">
                  <span>{t('Profit', 'Faida')}</span>
                  <strong className="amount-plus">{fmtTZS(p.profit)}</strong>
                </div>
                <div className="stake-line total">
                  <span>{t('You receive at maturity', 'Unapokea baada ya kukomaa')}</span>
                  <strong>{fmtTZS(p.totalReturn)}</strong>
                </div>
                <Btn variant={can ? 'gold' : 'ghost'} disabled={!can || busy === 'stake'} onClick={() => setPick(p)}>
                  {can ? t('Stake now', 'Weka staking') : t('Insufficient capital', 'Mtaji hautoshi')}
                </Btn>
              </div>
            );
          })}
        </div>
      </Card>

      <Card
        title={t('My staking', 'Staking yangu')}
        subtitle={t('At maturity, capital + profit are all released into your profit fund.', 'Unapokomaa, mtaji + faida yote inaingia kwenye mfuko wa faida.')}
      >
        {stakes.length === 0 ? (
          <p className="muted small">{t('No staking yet. Choose a bank plan above.', 'Bado huna staking. Chagua mpango wa benki hapo juu.')}</p>
        ) : (
          <div className="table-wrap">
            <table>
              <thead>
                <tr>
                  <th>{t('Bank', 'Benki')}</th>
                  <th className="right">{t('Capital', 'Mtaji')}</th>
                  <th className="right">{t('Profit', 'Faida')}</th>
                  <th className="right">{t('Days', 'Siku')}</th>
                  <th>{t('Progress', 'Maendeleo')}</th>
                  <th>{t('Matures', 'Inakomaa')}</th>
                  <th>{t('Status', 'Hali')}</th>
                </tr>
              </thead>
              <tbody>
                {stakes.map((s) => {
                  const left = s.daysLeft !== undefined ? s.daysLeft : 0;
                  const done = Math.max(0, s.days - left);
                  return (
                    <tr key={s.id}>
                      <td><strong>{s.bank}</strong></td>
                      <td className="right">{fmtTZS(s.capital)}</td>
                      <td className="right amount-plus">{fmtTZS(s.profit)}</td>
                      <td className="right">{s.days}</td>
                      <td className="progress-cell">
                        <ProgressBar value={done} max={s.days} label={s.status === 'active' ? `${left} ${t('days left', 'siku zimesalia')}` : t('Matured', 'Imekomaa')} />
                      </td>
                      <td className="small">{fmtDate(addDays(s.startDate, s.days), lang)}</td>
                      <td>
                        <Pill status={s.status === 'matured' ? 'matured' : 'active'}>
                          {s.status === 'matured' ? t('MATURED', 'IMEKOMAA') : t('ACTIVE', 'HAI')}
                        </Pill>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
      </Card>

      {pick ? (
        <Modal title={t('Confirm staking', 'Thibitisha staking')} onClose={() => busy !== 'stake' && setPick(null)}>
          <div className="summary">
            <div className="row between"><span>{t('Bank', 'Benki')}</span><b>{pick.bank}</b></div>
            <div className="row between"><span>{t('Capital from balance', 'Mtaji kutoka salio')}</span><b>{fmtTZS(pick.capital)}</b></div>
            <div className="row between"><span>{t('Profit', 'Faida')}</span><b className="amount-plus">{fmtTZS(pick.profit)}</b></div>
            <div className="row between"><span>{t('Duration', 'Muda')}</span><b>{pick.days} {t('days', 'siku')}</b></div>
            <div className="row between"><span>{t('You receive at maturity', 'Unapokea baada ya kukomaa')}</span><b>{fmtTZS(pick.totalReturn)}</b></div>
          </div>
          <Alert kind="info">
            {t(
              'While staking the capital is locked. When the days finish, capital + profit enter your profit fund automatically.',
              'Wakati wa staking mtaji umefungwa. Siku zikisha, mtaji + faida vinaingia mfuko wa faida moja kwa moja.'
            )}
          </Alert>
          <div className="row mt">
            <Btn variant="gold" onClick={confirm} loading={busy === 'stake'}>
              <Icon name="stake" size={16} /> {t('Confirm staking', 'Thibitisha staking')}
            </Btn>
            <Btn variant="ghost" onClick={() => setPick(null)} disabled={busy === 'stake'}>
              {t('Cancel', 'Ghairi')}
            </Btn>
          </div>
        </Modal>
      ) : null}
    </div>
  );
}
