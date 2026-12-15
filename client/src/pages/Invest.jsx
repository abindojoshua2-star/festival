import { useCallback, useEffect, useState } from 'react';
import { api, fmtTZS, fmtDate, addDays } from '../api.js';
import { Icon, Btn, Card, Alert, Pill, Loading, Modal, Stat } from '../ui.jsx';

export default function Invest({ me, refresh, t, lang }) {
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);
  const [err, setErr] = useState('');
  const [ok, setOk] = useState('');
  const [busy, setBusy] = useState('');
  const [pick, setPick] = useState(null);

  const load = useCallback(async () => {
    try {
      const d = await api('/invest');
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
    setBusy('invest');
    setErr('');
    setOk('');
    try {
      const d = await api('/invest', { method: 'POST', body: { packageId: pick.id } });
      setOk(
        d.message ||
          t(
            `Investment ${pick.name} activated. Daily profit ${fmtTZS(pick.profit)} enters your profit fund.`,
            `Uwekezaji ${pick.name} umeanzishwa. Faida ya ${fmtTZS(pick.profit)} kwa siku inaingia kwenye mfuko wa faida.`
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

  if (loading) return <Loading label={t('Loading packages...', 'Inapakia packages...')} />;

  const packages = (data && data.packages) || [];
  const invests = (data && data.invests) || [];
  const active = invests.filter((i) => i.status === 'active');
  const user = (data && data.user) || me.user;
  const cycleDays = (packages[0] && packages[0].cycleDays) || 30;
  const totalEarned = invests.reduce((s, i) => s + (i.accruedDays || 0) * i.dailyProfit, 0);

  return (
    <div className="page">
      <div className="page-head">
        <div>
          <h1>{t('Investment packages', 'Packages za uwekezaji')}</h1>
          <p className="muted small">
            {t(
              `Capital (mtaji) stays in your account. Profit is paid into your profit fund every day for ${cycleDays} days, and only profit can be withdrawn.`,
              `Mtaji unabaki kwenye akaunti yako. Faida huingia kwenye mfuko wa faida kila siku kwa siku ${cycleDays}, na kinachotolewa ni faida tu.`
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
        <Stat label={t('Capital', 'Mtaji')} value={fmtTZS(user.balance)} sub={t('In account', 'Kwenye akaunti')} icon="deposit" />
        <Stat label={t('Profit fund', 'Mfuko wa faida')} value={fmtTZS(user.profit)} sub={t('Withdrawable profit', 'Faida inayotolewa')} tone="gold" icon="withdraw" />
        <Stat label={t('Active investments', 'Uwekezaji hai')} value={String(active.length)} sub={`${invests.length} ${t('total', 'jumla')}`} tone="green" icon="invest" />
        <Stat label={t('Daily profit (active)', 'Faida ya siku (hai)')} value={fmtTZS(active.reduce((s, i) => s + i.dailyProfit, 0))} sub={t('Paid every day', 'Hulipwa kila siku')} tone="gold" icon="coin" />
      </div>

      <Card
        title={t('Choose a package', 'Chagua package')}
        subtitle={t(
          'The capital is deducted from your capital balance and returned to the capital balance at the end of the cycle. Profit is paid into your profit fund.',
          'Mtaji hutolewa kwenye salio la mtaji na kurudishwa kwenye salio la mtaji mwisho wa mzunguko. Faida hulipwa kwenye mfuko wa faida.'
        )}
      >
        <div className="pkg-grid">
          {packages.map((p) => {
            const can = user.balance >= p.capital;
            return (
              <div className={`pkg-card ${can ? '' : 'locked'}`} key={p.id}>
                <div className="pkg-head">
                  <span className="pkg-name">{p.name}</span>
                  <span className="pill gold">{p.cycleDays} {t('days', 'siku')}</span>
                </div>
                <div className="pkg-price">{fmtTZS(p.capital)}</div>
                <div className="pkg-row">
                  <span>{t('Daily profit', 'Faida kwa siku')}</span>
                  <b className="amount-plus">{fmtTZS(p.profit)}</b>
                </div>
                <div className="pkg-row">
                  <span>{t('Per week', 'Kwa wiki')}</span>
                  <b>{fmtTZS(p.profit * 7)}</b>
                </div>
                <div className="pkg-row">
                  <span>{t('Total profit', 'Jumla ya faida')}</span>
                  <b>{fmtTZS(p.totalProfit)}</b>
                </div>
                <Btn variant={can ? 'gold' : 'ghost'} disabled={!can || busy === 'invest'} onClick={() => setPick(p)}>
                  {can ? t('Invest now', 'Wekeza sasa') : t('Insufficient capital', 'Mtaji haitoshi')}
                </Btn>
              </div>
            );
          })}
        </div>
        <p className="small muted">
          {t('Total profit already earned from packages', 'Jumla ya faida iliyopatikana kwenye packages')}: <b>{fmtTZS(totalEarned)}</b>
        </p>
      </Card>

      <Card
        title={t('My investments', 'Uwekezaji wangu')}
        subtitle={t(
          'Profit enters your profit fund automatically. When the cycle ends the capital returns to your capital balance.',
          'Faida inaingia kwenye mfuko wa faida moja kwa moja. Mzunguko ukisha, mtaji unarudi kwenye salio la mtaji.'
        )}
      >
        {invests.length === 0 ? (
          <p className="muted small">{t('No investments yet. Choose a package above to start earning daily profit.', 'Bado huna uwekezaji. Chagua package hapo juu kuanza kupata faida ya kila siku.')}</p>
        ) : (
          <div className="table-wrap">
            <table>
              <thead>
                <tr>
                  <th>{t('Package', 'Package')}</th>
                  <th className="right">{t('Capital', 'Mtaji')}</th>
                  <th className="right">{t('Daily', 'Kwa siku')}</th>
                  <th className="right">{t('Earned', 'Faida iliyopatikana')}</th>
                  <th className="right">{t('Days paid', 'Siku zilizolipwa')}</th>
                  <th>{t('Ends', 'Inaisha')}</th>
                  <th>{t('Status', 'Hali')}</th>
                </tr>
              </thead>
              <tbody>
                {invests.map((i) => (
                  <tr key={i.id}>
                    <td><strong>{i.packageName}</strong></td>
                    <td className="right">{fmtTZS(i.capital)}</td>
                    <td className="right amount-plus">{fmtTZS(i.dailyProfit)}</td>
                    <td className="right">{fmtTZS((i.accruedDays || 0) * i.dailyProfit)}</td>
                    <td className="right">{i.accruedDays || 0} / {i.days}</td>
                    <td className="small">{fmtDate(addDays(i.startDate, i.days), lang)}</td>
                    <td>
                      <Pill status={i.status === 'active' ? 'completed' : 'pending'}>
                        {i.status === 'active' ? t('ACTIVE', 'HAI') : t('COMPLETED', 'IMEKAMILIKA')}
                      </Pill>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </Card>

      {pick ? (
        <Modal title={t('Confirm investment', 'Thibitisha uwekezaji')} onClose={() => busy !== 'invest' && setPick(null)}>
          <div className="summary">
            <div className="row between"><span>{t('Package', 'Package')}</span><b>{pick.name}</b></div>
            <div className="row between"><span>{t('Capital from your balance', 'Mtaji kutoka salio lako')}</span><b>{fmtTZS(pick.capital)}</b></div>
            <div className="row between"><span>{t('Daily profit', 'Faida kwa siku')}</span><b className="amount-plus">{fmtTZS(pick.profit)}</b></div>
            <div className="row between"><span>{t('Total profit', 'Jumla ya faida')}</span><b>{fmtTZS(pick.totalProfit)}</b></div>
            <div className="row between"><span>{t('Your capital after paying', 'Mtaji wako baada ya kulipa')}</span><b>{fmtTZS(user.balance - pick.capital)}</b></div>
          </div>
          <Alert kind="info">
            {t(
              'The capital stays in the system for the whole cycle and returns to your capital balance when the cycle ends. Only profit can be withdrawn.',
              'Mtaji unabaki kwenye mfumo kwa mzunguko mzima na unarudi kwenye salio la mtaji mzunguko ukisha. Kinachotolewa ni faida tu.'
            )}
          </Alert>
          <div className="row mt">
            <Btn variant="gold" onClick={confirm} loading={busy === 'invest'}>
              <Icon name="invest" size={16} /> {t('Confirm and invest', 'Thibitisha na wekeza')}
            </Btn>
            <Btn variant="ghost" onClick={() => setPick(null)} disabled={busy === 'invest'}>
              {t('Cancel', 'Ghairi')}
            </Btn>
          </div>
        </Modal>
      ) : null}
    </div>
  );
}
