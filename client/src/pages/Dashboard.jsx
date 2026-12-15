import { useState } from 'react';
import { api, fmtDate, fmtTZS } from '../api.js';
import { Icon, Btn, Card, Alert, Stat, BalanceStrip, Pill, ProgressBar, Field } from '../ui.jsx';
import { Slideshow } from './Landing.jsx';

export default function Dashboard({ me, refresh, config, go, t, lang }) {
  const [busy, setBusy] = useState('');
  const [msg, setMsg] = useState('');
  const [err, setErr] = useState('');
  const [gift, setGift] = useState('');
  const [giftMsg, setGiftMsg] = useState('');
  const [giftErr, setGiftErr] = useState('');

  if (!me) return null;
  const u = me.user;
  const av = me.availability;
  const win = me.window;
  const team = me.team || { total: 0, tiers: { A: 0, B: 0, C: 0, D: 0 }, commissionEarned: 0 };

  const sign = async () => {
    setErr('');
    setMsg('');
    setBusy('sign');
    try {
      const d = await api('/signal', { method: 'POST', body: {} });
      setMsg(t('Daily signal signed. You can now start your tasks.', 'Signal ya tarehe imesainiwa. Sasa unaweza kuanza kazi zako.'));
      await refresh();
      return d;
    } catch (e) {
      setErr(e.message);
    } finally {
      setBusy('');
    }
  };

  const redeem = async (e) => {
    e.preventDefault();
    setGiftErr('');
    setGiftMsg('');
    setBusy('gift');
    try {
      const d = await api('/gift/redeem', { method: 'POST', body: { code: gift } });
      setGiftMsg(t(`Gift code accepted: TZS ${d.amount.toLocaleString()} added to your profit fund.`, `Gift code imekubaliwa: TZS ${d.amount.toLocaleString()} imeongezwa kwenye mfuko wako wa faida.`));
      setGift('');
      await refresh();
    } catch (e2) {
      setGiftErr(e2.message);
    } finally {
      setBusy('');
    }
  };

  const quick = [
    { icon: 'deposit', label: t('Deposit', 'Weka hela'), route: '/deposit', tone: 'red' },
    { icon: 'withdraw', label: t('Withdraw', 'Toa hela'), route: '/withdraw', tone: 'gold' },
    { icon: 'play', label: t('Tasks', 'Task za kazi'), route: '/tasks', tone: 'blue' },
    { icon: 'invest', label: t('Package', 'Package'), route: '/invest', tone: 'green' },
    { icon: 'stake', label: t('Staking', 'Staking'), route: '/staking', tone: 'purple' },
    { icon: 'vip', label: t('VIP levels', 'Levo za VIP'), route: '/vip', tone: 'gold' },
    { icon: 'team', label: t('Invest friend', 'Karibisha rafiki'), route: '/team', tone: 'blue' },
    { icon: 'history', label: t('History', 'Historia'), route: '/history', tone: 'neutral' },
  ];

  return (
    <div className="page">
      <div className="page-head">
        <div className="row" style={{ gap: '1rem' }}>
          <img className="avatar" src={u.avatar} alt={u.names} />
          <div>
            <h1>
              {t('Welcome', 'Karibu')}, {u.names.split(' ')[0]}
            </h1>
            <p className="muted small">
              {t('Member ID', 'Namba ya mwanachama')}: <b>{u.referralCode}</b> · {av.dayName} {av.date}
            </p>
          </div>
        </div>
        <div className="row">
          <span className="vip-badge">
            <Icon name="vip" size={16} /> VIP {u.vipLevel}
          </span>
          <Pill status={win.ok ? 'active' : 'pending'}>
            {win.ok ? t('Withdrawal open', 'Uondoaji umefunguliwa') : t('Withdrawal closed', 'Uondoaji umefungwa')}
          </Pill>
        </div>
      </div>

      <BalanceStrip user={u} t={t} onDeposit={() => go('/deposit')} onWithdraw={() => go('/withdraw')} />

      {av.weekend ? (
        <Alert kind="error">
          {t(
            `${av.dayName} is a weekend: no tasks and no withdrawals today. Tasks and withdrawals resume Monday to Friday.`,
            `Leo ni ${av.dayName}: wikendi hakuna kazi wala uondoaji. Kazi na uondoaji zinaendelea Jumatatu - Ijumaa.`
          )}
        </Alert>
      ) : null}
      {msg ? <Alert kind="success">{msg}</Alert> : null}
      {err ? <Alert kind="error">{err}</Alert> : null}

      <div className="grid four">
        <Stat
          icon="play"
          label={t('Clips today', 'Vipande leo')}
          value={`${av.completedToday}/${av.clipsToday}`}
          sub={`${t('Reward per clip', 'Malipo kwa kipande')}: ${fmtTZS(av.perClip)}`}
        />
        <Stat
          icon="history"
          label={t('Earned today', 'Ulichopata leo')}
          value={fmtTZS(av.earnedToday)}
          sub={`VIP ${av.level}`}
          tone="gold"
        />
        <Stat
          icon="team"
          label={t('My team', 'Team yangu')}
          value={team.total}
          sub={`${t('Commission', 'Komisheni')}: ${fmtTZS(team.commissionEarned)}`}
        />
        <Stat
          icon="invest"
          label={t('Active plans', 'Mipango hai')}
          value={`${me.activeInvests} / ${me.activeStakes}`}
          sub={t('Packages / staking', 'Package / staking')}
          tone="green"
        />
      </div>

      <div className="split">
        <Card
          title={t('Daily signal', 'Signal ya kila siku')}
          subtitle={t(
            'Sign the signal to keep the date stamp on your account before starting any task.',
            'Saini signal ili tarehe ihifadhiwe kwenye akaunti yako kabla ya kuanza kazi yoyote.'
          )}
        >
          {av.signal && av.signal.signed ? (
            <Alert kind="success">
              <Icon name="check" size={16} /> {t('Signal signed for', 'Signal imesainiwa tarehe')} {av.date}.{' '}
              {t('You can work now.', 'Sasa unaweza kufanya kazi.')}
            </Alert>
          ) : (
            <div className="signal-box">
              <div className="row">
                <span className="signal-dot" />
                <div>
                  <strong>{t('Signal not signed', 'Signal haijasainiwa')}</strong>
                  <p className="muted small">
                    {t('Tasks stay locked until you sign today.', 'Kazi hazifunguki mpaka usaini leo.')}
                  </p>
                </div>
                <Btn variant="gold" onClick={sign} loading={busy === 'sign'}>
                  <Icon name="check" size={16} /> {t('Sign signal', 'Saini signal')}
                </Btn>
              </div>
            </div>
          )}
          <div className="note">
            {t(
              'Every listening session is saved with the date and time inside your account history.',
              'Kila kazi ya kusikiliza huhifadhiwa na tarehe na muda ndani ya historia ya akaunti yako.'
            )}
          </div>
        </Card>

        <Card
          title={t('Today\'s tasks', 'Kazi za leo')}
          subtitle={`${t('Level VIP', 'Levo ya VIP')} ${u.vipLevel} · ${av.completedToday}/${av.clipsToday} ${t('completed', 'zimekamilika')}`}
          action={
            <Btn variant="ghost" size="sm" onClick={() => go('/tasks')}>
              {t('Open tasks', 'Fungua kazi')} <Icon name="arrow" size={14} />
            </Btn>
          }
        >
          <ProgressBar
            value={av.completedToday}
            max={av.clipsToday}
            label={`${t('Daily progress', 'Maendeleo ya leo')}`}
          />
          <div className="row mt">
            <a className="chip-link" href="#/withdraw">
              <Icon name="clock" size={16} /> {t('Withdrawal hours: Mon - Fri 11:00 - 18:00', 'Uondoaji: Jumatatu - Ijumaa 11:00 - 18:00')}
            </a>
          </div>
        </Card>
      </div>

      <Card title={t('Quick actions', 'Vitendanishi')}>
        <div className="quick-grid">
          {quick.map((q) => (
            <button key={q.route} type="button" className={`quick ${q.tone}`} onClick={() => go(q.route)}>
              <span className="q-icon">
                <Icon name={q.icon} size={22} />
              </span>
              <span>{q.label}</span>
            </button>
          ))}
        </div>
      </Card>

      <div className="split">
        <Card
          title={t('Team summary', 'Muhtasari wa team')}
          subtitle={t('Your invited members and their tiers', 'Wanachama uliowakaribisha na levo zao')}
          action={
            <Btn variant="ghost" size="sm" onClick={() => go('/team')}>
              {t('Open team', 'Fungua team')} <Icon name="arrow" size={14} />
            </Btn>
          }
        >
          <div className="tier-row">
            {['A', 'B', 'C', 'D'].map((k) => (
              <div className="tier-box" key={k}>
                <span>TIER {k}</span>
                <strong>{team.tiers[k] || 0}</strong>
                <small>{Math.round(((team.tiers[k] || 0) / Math.max(1, team.total)) * 100) || 0}%</small>
              </div>
            ))}
          </div>
          <p className="muted small mt">
            {team.nextGroup
              ? t(
                  `Next group salary: ${fmtTZS(team.nextGroup.salary)} at ${team.nextGroup.members} members.`,
                  `Mshahara unaofuata: ${fmtTZS(team.nextGroup.salary)} ukiwa na wanachama ${team.nextGroup.members}.`
                )
              : t('You qualify for the highest group salary!', 'Umefikia mshahara wa group ya juu kabisa!')}
          </p>
        </Card>

        <Card
          title={t('Gift code', 'Kitufe cha gift code')}
          subtitle={t('Enter a gift code to add a bonus to your profit fund.', 'Weka gift code upate bonasi kwenye mfuko wa faida.')}
        >
          {giftMsg ? <Alert kind="success">{giftMsg}</Alert> : null}
          {giftErr ? <Alert kind="error">{giftErr}</Alert> : null}
          <form className="row" onSubmit={redeem}>
            <Field className="grow">
              <input value={gift} onChange={(e) => setGift(e.target.value)} placeholder="FRUKGIFT..." autoCapitalize="characters" />
            </Field>
            <Btn type="submit" variant="gold" loading={busy === 'gift'}>
              <Icon name="gift" size={16} /> {t('Redeem', 'Tumia')}
            </Btn>
          </form>
        </Card>
      </div>

      <div className="split">
        <Card
          title={t('Pending requests', 'Maombi yanayosubiri')}
          subtitle={t('Pending withdrawals are marked PENDING then SUCCESSFUL once paid.', 'Maombi ya uondoaji yanaonyeshwa PENDING kisha SUCCESSFUL yakipokelewa.')}
        >
          {me.pendingDeposits.length === 0 && me.pendingWithdrawals.length === 0 ? (
            <p className="muted small">{t('No pending requests.', 'Hakuna maombi yanayosubiri.')}</p>
          ) : (
            <div className="list">
              {me.pendingDeposits.map((d) => (
                <div className="list-row" key={d.id}>
                  <span className="row">
                    <Icon name="deposit" size={16} /> {t('Deposit', 'Deposit')} · {d.network}
                  </span>
                  <span className="row">
                    <b>{fmtTZS(d.amount)}</b> <Pill status="pending">{t('PENDING', 'PENDING')}</Pill>
                  </span>
                </div>
              ))}
              {me.pendingWithdrawals.map((w) => (
                <div className="list-row" key={w.id}>
                  <span className="row">
                    <Icon name="withdraw" size={16} /> {t('Withdraw', 'Uondoaji')} · {w.network}
                  </span>
                  <span className="row">
                    <b>{fmtTZS(w.net)}</b> <Pill status="pending">{t('PENDING', 'PENDING')}</Pill>
                  </span>
                </div>
              ))}
            </div>
          )}
        </Card>
        <Card title={t('Support hours', 'Saa za kazi')}>
          <p className="small muted">
            {t('Member account created:', 'Akaunti ya mwanachama ilifunguliwa:')} {fmtDate(u.createdAt, lang)}
          </p>
          <p className="small muted">
            {t('Official registration code', 'Usajiri code rasmi')}: <b>FRUK2026</b> ·{' '}
            {t('share your own referral code', 'sambaza code yako ya mwaliko')}: <b>{u.referralCode}</b>
          </p>
        </Card>
      </div>

      {config ? (
        <Card title={t('British flag & artists slideshow', 'Slideshow ya bendera na wasanii wa Uingereza')}>
          <Slideshow slides={config.slides} lang={lang} className="slideshow compact" />
        </Card>
      ) : null}
    </div>
  );
}
