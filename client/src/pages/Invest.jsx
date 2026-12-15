import { useCallback, useEffect, useState } from 'react';
import { api, fmtTZS, fmtDate } from '../api.js';
import { Icon, Btn, Card, Alert, Pill, Loading, Modal, Stat } from '../ui.jsx';

export default function Invest({ me, refresh, t, lang, go }) {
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
      setOk(d.message || t(`Investment of ${fmtTZS(pick.amount)} activated. Daily profit ${fmtTZS(pick.daily)}.`, `Uwekezaji wa ${fmtTZS(pick.amount)} umeanzishwa. Faida ya kila siku ${fmtTZS(pick.daily)}.`));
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
  const active = invests.filter((i) => i.active);
  const cycleDays = (data && data.cycleDays) || 30;
  const user = (data && data.user) || me.user;

  return (
    <div className="page">
      <div className="page-head">
        <div>
          <h1>{t('Investment packages', 'Packages za uwekezaji')}</h1>
          <p className="muted small">
            {t(
              `Capital (mtaji) stays in your account. Profit is paid every working day for ${cycleDays} days, and only profit can be withdrawn.`,
              `Mtaji unabaki kwenye akaunti yako. Faida hulipwa kila siku ya kazi kwa siku ${cycleDays}, na kinachotolewa ni faida tu.`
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
        <Stat label={t('Capital', 'Mtaji')} value={fmtTZS(user.balance)} sub={t('In account', 'Kwenye akaunti')} />
        <Stat label={t('Profit fund', 'Mfuko wa faida')} value={fmtTZS(user.profit)} sub={t('Withdrawable profit', 'Faida inayotolewa')} tone="gold" icon="withdraw" />
        <Stat label={t('Active investments', 'Uwekezaji hai')} value={String(active.length)} sub={`${invests.length} ${t('total', 'jumla')}`} tone="green" icon="invest" />
        <Stat label={t('Daily profit (active)', 'Faida ya siku (hai)')} value={fmtTZS(active.reduce((s, i) => s + i.daily, 0))} sub={t('Working days only', 'Siku za kazi tu')} tone="gold" icon="coin" />
      </div>

      <Card
        title={t('Choose a package', 'Chagua package')}
        subtitle={t('The amount is charged from your capital balance. Each package pays its profit for 30 working days.', 'Kiasi hutolewa kwenye salio la mtaji. Kila package hulipa faida yake kwa siku 30 za kazi.')}
      >
        <div className="pkg-grid">
          {packages.map((p) => {
            const can = user.balance >= p.amount;
            return (
              <div className={`pkg-card ${can ? '' : 'locked'}`} key={p.id}>
                <div className="pkg-head">
                  <span className="pkg-name">{p.name}</span>
                  <span className="pill gold">{p.tag}</span>
                </div>
                <div className="pkg-price">{fmtTZS(p.amount)}</div>
                <div className="pkg-row">
                  <span>{t('Daily profit', 'Faida kwa siku')}</span>
                  <b className="amount-plus">{fmtTZS(p.daily)}</b>
                </div>
                <div className="pkg-row">
                  <span>{t('Per week', 'Kwa wiki')}</span>
                  <b>{fmtTZS(p.daily * 5)}</b>
                </div>
                <div className="pkg-row">
                  <span>{t('Total profit (30 days)', 'Jumla ya faida (siku 30)')}</span>
                  <b>{fmtTZS(p.daily * 25)}</b>
                </div>
                <Btn variant={can ? 'gold' : 'ghost'} disabled={!can || busy === 'invest'} onClick={() => setPick(p)}>
                  {can ? t('Invest now', 'Wekeza sasa') : t('Insufficient capital', 'Mtaji haitoshi')}
                </Btn>
              </div>
            );
          })}
        </div>
      </Card>

      <Card title={t('My investments', 'Uwekezaji wangu')} subtitle={t('Profit enters your profit fund automatically at the end of every working day (Monday - Friday).', 'Faida inaingia kwenye mfuko wa faida moja kwa moja mwisho wa kila siku ya kazi (Jumatatu - Ijumaa).')}>
        {invests.length === 0 ? (
          <p className="muted small">{t('No investments yet. Choose a package above to start earning daily profit.', 'Bado huna uwekezaji. Chagua package hapo juu kuanza kupata faida ya kila siku.')}</p>
        ) : (
          <div className="table-wrap">
            <table>
              <thead>
                <tr>
                  <th>{t('Package', 'Package')}</th>
                  <th className="right">{t('Amount', 'Kiasi')}</th>
                  <th className="right">{t('Daily', 'Kwa siku')}</th>
                  <th className="right">{t('Earned', 'Faida iliyopatikana')}</th>
                  <th className="right">{t('Days paid', 'Siku zilizolipwa')}</th>
                  <th>{t('Expires', 'Inaisha')}</th>
                  <th>{t('Status', 'Hali')}</th>
                </tr>
              </thead>
              <tbody>
                {invests.map((i) => (
                  <tr key={i.id}>
                    <td><strong>{i.name}</strong></td>
                    <td className="right">{fmtTZS(i.amount)}</td>
                    <td className="right amount-plus">{fmtTZS(i.daily)}</td>
                    <td className="right">{fmtTZS(i.earned)}</td>
                    <td className="right">{i.daysPaid} / {i.cycleDays}</td>
                    <td className="small">{fmtDate(i.expiresAt, lang)}</td>
                    <td><Pill status={i.active ? 'completed' : 'pending'}>{i.active ? t('ACTIVE', 'HAI') : t('COMPLETED', 'IMEKAMILIKA')}</Pill></td>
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
            <div className="row between"><span>{t('Amount from capital', 'Kiasi kutoka mtaji')}</span><b>{fmtTZS(pick.amount)}</b></div>
            <div className="row between"><span>{t('Daily profit', 'Faida kwa siku')}</span><b className="amount-plus">{fmtTZS(pick.daily)}</b></div>
            <div className="row between"><span>{t('Total profit (30 days)', 'Jumla ya faida (siku 30)')}</span><b>{fmtTZS(pick.daily * 25)}</b></div>
          </div>
          <Alert kind="info">
            {t('Capital is not withdrawn; profit is paid out automatically on working days.', 'Mtaji hautolewa; faida hulipwa moja moja kwenye siku za kazi.')}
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
