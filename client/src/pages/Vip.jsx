import { useCallback, useEffect, useState } from 'react';
import { api, fmtTZS } from '../api.js';
import { Icon, Btn, Card, Alert, Pill, Loading, Modal, Stat, ProgressBar } from '../ui.jsx';

export default function Vip({ me, refresh, t, lang, go }) {
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);
  const [err, setErr] = useState('');
  const [ok, setOk] = useState('');
  const [busy, setBusy] = useState(false);
  const [confirm, setConfirm] = useState(false);

  const load = useCallback(async () => {
    try {
      const d = await api('/vip');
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

  const upgrade = async () => {
    setBusy(true);
    setErr('');
    setOk('');
    try {
      const d = await api('/vip/upgrade', { method: 'POST', body: {} });
      setOk(d.message || t('VIP level upgraded successfully.', 'VIP imepandishwa kwa mafanikio.'));
      setConfirm(false);
      await load();
      await refresh();
    } catch (e2) {
      setErr(e2.message);
      setConfirm(false);
    } finally {
      setBusy(false);
    }
  };

  if (loading) return <Loading label={t('Loading VIP levels...', 'Inapakia viwango vya VIP...')} />;
  if (!data) return <Alert kind="error">{err || t('Could not load VIP data.', 'Imeshindikana kupakia taarifa za VIP.')}</Alert>;

  const current = data.current || (me.user && me.user.vip);
  const next = data.next || null;
  const levels = data.levels || [];
  const user = data.user || me.user;
  const clipSeconds = data.clipSeconds || 10;
  const total = (user.balance || 0) + (user.profit || 0);
  const canAfford = next && total >= next.upgradeCost;
  const pct = next ? Math.min(100, Math.round((total / next.upgradeCost) * 100)) : 100;
  const upgradeFromBalance = next ? Math.min(user.balance || 0, next.upgradeCost) : 0;
  const upgradeFromProfit = next ? Math.max(0, next.upgradeCost - upgradeFromBalance) : 0;

  return (
    <div className="page">
      <div className="page-head">
        <div>
          <h1>{t('VIP levels', 'Viwango vya VIP')}</h1>
          <p className="muted small">
            {t(
              `Each VIP level gives you different clips to listen to and watch. Every clip lasts ${clipSeconds} seconds, and profit enters your account the moment you finish it.`,
              `Kila levo ya VIP inakupa nyimbo na video tofauti. Kila kipande ni sekunde ${clipSeconds}, na faida inaingia akaunti yako unapomaliza.`
            )}
          </p>
        </div>
        <div className="btn-row">
          <button className="ghost sm" type="button" onClick={() => go('/tasks')}>
            <Icon name="task" size={16} /> {t('Go to tasks', 'Nenda kwenye kazi')}
          </button>
        </div>
      </div>

      {ok ? <Alert kind="success">{ok}</Alert> : null}
      {err ? <Alert kind="error">{err}</Alert> : null}

      <div className="grid four">
        <Stat
          label={t('My VIP level', 'Levo yangu ya VIP')}
          value={`VIP ${current ? current.level : user.vipLevel}`}
          sub={current ? `${current.clips} ${t('clips per day', 'kazi kwa siku')}` : ''}
          tone="gold"
          icon="crown"
        />
        <Stat
          label={t('Pay per clip', 'Malipo kwa kipande')}
          value={fmtTZS(current ? current.perClip : 0)}
          sub={`${clipSeconds} ${t('seconds', 'sekunde')} ${t('per clip', 'kwa kipande')}`}
          tone="green"
          icon="coin"
        />
        <Stat
          label={t('Clips per day', 'Kazi kwa siku')}
          value={String(current ? current.clips : 0)}
          sub={t('Different clips per level', 'Nyimbo na video tofauti kwa levo')}
          icon="task"
        />
        <Stat
          label={t('Possible daily profit', 'Faida inayowezekana kwa siku')}
          value={fmtTZS(current ? current.clips * current.perClip : 0)}
          sub={t('If you finish all clips', 'Ukimaliza kazi zote')}
          tone="gold"
          icon="invest"
        />
      </div>

      {next ? (
        <Card title={t('Upgrade to VIP level', 'Panda hadi VIP') + ` ${next.level}`} subtitle={t('Upgrade is paid from your capital balance first, then from your profit fund.', 'Malipo ya kupandisha hutolewa kwenye mtaji kwanza, kisha mfuko wa faida.')} tone="gold-tone">
          <div className="row between wrap mb-sm">
            <div>
              <strong className="big">VIP {next.level}</strong>
              <div className="muted small">
                {next.clips} {t('clips per day', 'kazi kwa siku')} · {fmtTZS(next.perClip)} {t('per clip', 'kwa kipande')} · {fmtTZS(next.clips * next.perClip)} {t('per day max', 'kwa siku kiwango cha juu')}
              </div>
            </div>
            <span className="pill gold">
              {t('Upgrade cost', 'Gharama ya kupandisha')}: <b>{fmtTZS(next.upgradeCost)}</b>
            </span>
          </div>
          <ProgressBar
            value={Math.min(total, next.upgradeCost)}
            max={next.upgradeCost}
            label={`${t('Your balance', 'Salio lako')}: ${fmtTZS(total)} / ${fmtTZS(next.upgradeCost)} (${pct}%)`}
          />
          {!canAfford ? (
            <Alert kind="warning">
              {t(
                `You need ${fmtTZS(next.upgradeCost - total)} more in capital + profit to upgrade to VIP ${next.level}.`,
                `Unahitaji ${fmtTZS(next.upgradeCost - total)} zaidi kwenye mtaji + faida ili kupandisha VIP ${next.level}.`
              )}
            </Alert>
          ) : null}
          <div className="btn-row mt">
            <Btn variant="gold" size="lg" disabled={!canAfford || busy} onClick={() => setConfirm(true)}>
              <Icon name="crown" size={18} /> {t('Upgrade to VIP', 'Pandisha hadi VIP')} {next.level}
            </Btn>
            <Btn variant="ghost" onClick={() => go('/deposit')}>
              <Icon name="deposit" size={16} /> {t('Add capital', 'Ongeza mtaji')}
            </Btn>
          </div>
        </Card>
      ) : (
        <Card title={t('Highest VIP level reached', 'Umefikia kiwango cha juu cha VIP')} tone="gold-tone">
          <Alert kind="success">
            {t(
              `Congratulations! You are at the highest VIP level (${current ? current.level : 12}) with the highest clips and pay per clip.`,
              `Hongera! Uko kwenye levo ya juu kabisa ya VIP (${current ? current.level : 12}) yenye kazi nyingi na malipo ya juu kwa kipande.`
            )}
          </Alert>
        </Card>
      )}

      <Card title={t('All VIP levels', 'Viwango vyote vya VIP')} subtitle={t('Different clips for every level. No work on Saturday and Sunday.', 'Nyimbo na video tofauti kwa kila levo. Hakuna kazi Jumamosi na Jumapili.')}>
        <div className="vip-grid">
          {levels.map((l) => {
            const isMe = current && l.level === current.level;
            const passed = current && l.level < current.level;
            return (
              <div key={l.level} className={`vip-card ${isMe ? 'on' : ''} ${passed ? 'passed' : ''}`}>
                <div className="vip-top">
                  <span className="vip-level">VIP {l.level}</span>
                  {isMe ? <span className="pill ok">{t('YOUR LEVEL', 'LEVO YAKO')}</span> : null}
                  {passed ? <span className="pill neutral">{t('PASSED', 'UMEPITA')}</span> : null}
                </div>
                <div className="vip-line">
                  <span>{t('Clips per day', 'Kazi kwa siku')}</span>
                  <b>{l.clips}</b>
                </div>
                <div className="vip-line">
                  <span>{t('Pay per clip', 'Malipo kwa kipande')}</span>
                  <b className="amount-plus">{fmtTZS(l.perClip)}</b>
                </div>
                <div className="vip-line">
                  <span>{t('Daily max', 'Kiwango cha juu kwa siku')}</span>
                  <b>{fmtTZS(l.clips * l.perClip)}</b>
                </div>
                <div className="vip-cost">
                  {l.upgradeCost === 0 ? t('Free on registration', 'Bure kwa kusajiliwa') : `${t('Cost', 'Gharama')}: ${fmtTZS(l.upgradeCost)}`}
                </div>
              </div>
            );
          })}
        </div>
      </Card>

      {confirm && next ? (
        <Modal title={t('Confirm VIP upgrade', 'Thibitisha kupandisha VIP')} onClose={() => !busy && setConfirm(false)}>
          <div className="summary">
            <div className="row between"><span>{t('New level', 'Levo mpya')}</span><b>VIP {next.level}</b></div>
            <div className="row between"><span>{t('Clips per day', 'Kazi kwa siku')}</span><b>{next.clips}</b></div>
            <div className="row between"><span>{t('Pay per clip', 'Malipo kwa kipande')}</span><b className="amount-plus">{fmtTZS(next.perClip)}</b></div>
            <div className="row between"><span>{t('Cost', 'Gharama')}</span><b>{fmtTZS(next.upgradeCost)}</b></div>
            <div className="row between"><span>{t('From capital', 'Kutoka mtaji')}</span><b>{fmtTZS(upgradeFromBalance)}</b></div>
            <div className="row between"><span>{t('From profit fund', 'Kutoka mfuko wa faida')}</span><b>{fmtTZS(upgradeFromProfit)}</b></div>
          </div>
          <Alert kind="info">
            {t('The upgrade cost is not refunded.', 'Gharama ya kupandisha hairudishwi.')}
          </Alert>
          <div className="row mt">
            <Btn variant="gold" loading={busy} onClick={upgrade}>
              <Icon name="crown" size={16} /> {t('Yes, upgrade', 'Ndio, pandisha')}
            </Btn>
            <Btn variant="ghost" disabled={busy} onClick={() => setConfirm(false)}>
              {t('Cancel', 'Ghairi')}
            </Btn>
          </div>
        </Modal>
      ) : null}
    </div>
  );
}
