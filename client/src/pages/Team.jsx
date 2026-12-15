import { useCallback, useEffect, useState } from 'react';
import { api, fmtTZS, fmtDate } from '../api.js';
import { Icon, Btn, Card, Alert, Pill, Loading, Stat, ProgressBar } from '../ui.jsx';

const TIERS = ['A', 'B', 'C', 'D'];

export default function Team({ me, refresh, t, lang }) {
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);
  const [err, setErr] = useState('');
  const [copied, setCopied] = useState('');

  const load = useCallback(async () => {
    try {
      const d = await api('/team');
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

  const copy = async (text, key) => {
    try {
      await navigator.clipboard.writeText(text);
      setCopied(key);
      setTimeout(() => setCopied(''), 2000);
    } catch {
      setCopied('fail');
      setTimeout(() => setCopied(''), 2000);
    }
  };

  if (loading) return <Loading label={t('Loading team...', 'Inapakia team...')} />;
  if (!data) return <Alert kind="error">{err || t('Could not load team data.', 'Imeshindikana kupakia taarifa za team.')}</Alert>;

  const tiers = data.tiers || { A: 0, B: 0, C: 0, D: 0 };
  const rates = data.rates || [];
  const members = data.members || [];
  const eligible = data.eligibleGroup || null;
  const next = data.nextGroup || null;
  const referralCode = me.user.referralCode || '';
  const link = data.referralLink || `${window.location.origin}/register?ref=${referralCode}`;
  const total = data.total || 0;

  return (
    <div className="page">
      <div className="page-head">
        <div>
          <h1>{t('Invest friend & Team', 'Invest friend na Team')}</h1>
          <p className="muted small">
            {t(
              'Share your link to register new members. When your downline deposits (or invests in a package), you receive your level commission automatically.',
              'Shiriki link yako kusajili wanachama wapya. Wanachama wako wakifanya deposit (au kuwekeza package), unapata komisheni ya levo yako moja kwa moja.'
            )}
          </p>
        </div>
        <span className="pill info">{t('Total members', 'Jumla ya wanachama')}: <b>{total}</b></span>
      </div>

      {err ? <Alert kind="error">{err}</Alert> : null}

      <div className="grid four">
        {TIERS.map((tier) => (
          <Stat
            key={tier}
            label={`${t('Level', 'Levo')} ${tier}`}
            value={String(tiers[tier] || 0)}
            sub={t('members', 'wanachama')}
            tone={tier === 'A' ? 'gold' : tier === 'B' ? 'green' : ''}
            icon="team"
          />
        ))}
      </div>

      <Card title={t('Register a new member with your code', 'Sajili mwanachama mpya kwa code yako')} tone="gold-tone">
        <div className="ref-grid">
          <div className="ref-box">
            <span className="muted small">{t('Your registration code', 'Code yako ya kusajili')}</span>
            <strong className="ref-code">{referralCode}</strong>
            <Btn variant="gold" size="sm" onClick={() => copy(referralCode, 'code')}>
              {copied === 'code' ? t('Copied!', 'Imenakiliwa!') : t('Copy code', 'Nakili code')}
            </Btn>
          </div>
          <div className="ref-box wide">
            <span className="muted small">{t('Your invite link', 'Link yako ya kualika')}</span>
            <strong className="ref-link">{link}</strong>
            <Btn variant="gold" size="sm" onClick={() => copy(link, 'link')}>
              {copied === 'link' ? t('Copied!', 'Imenakiliwa!') : t('Copy link', 'Nakili link')}
            </Btn>
          </div>
        </div>
        {copied === 'fail' ? <Alert kind="warning">{t('Copy failed - select the code or link and copy it manually.', 'Kunakili kumeshindikana - chagua code au link na unakili mwenyewe.')}</Alert> : null}
        <p className="small muted mt">
          {t(
            'A new member must enter your code when registering. Every member who registers with your code joins your team.',
            'Mwanachama mpya lazima aweke code yako akisajili. Kila mwanachama anayejisajili kwa code yako anaingia kwenye team yako.'
          )}
        </p>
      </Card>

      <Card title={t('Commission bonus levels', 'Bonasi za kamisheni kwa levo')} subtitle={t('Commissions enter your profit fund automatically.', 'Kamisheni inaingia kwenye mfuko wako wa faida moja moja.')}>
        <div className="grid four">
          {rates.map((r) => (
            <div className="stat gold" key={r.tier}>
              <div>
                <span className="stat-label">{t('Level', 'Levo')} {r.tier}</span>
                <strong className="stat-value">{Math.round(r.rate * 100)}%</strong>
                <span className="stat-sub">
                  {t('of every deposit / package investment', 'ya kila deposit / uwekezaji wa package')}
                </span>
              </div>
            </div>
          ))}
        </div>
        <Alert kind="success">
          {t('Commission earned so far', 'Kamisheni iliyopatikana hadi sasa')}: <b>{fmtTZS(data.commissionEarned || 0)}</b>
        </Alert>
      </Card>

      <Card
        title={t('Monthly salary groups', 'Mishahara ya wanachama kwa vikundi')}
        subtitle={t(
          'When your team reaches a group target, the group salary is paid automatically once per month.',
          'Team yako inapofikia kiwango cha kundi, mshahara wa kundi unalipwa moja kwa moja mara moja kwa mwezi.'
        )}
      >
        {eligible ? (
          <Alert kind="success">
            {t('You qualify for group', 'Umefikia kundi')} {eligible.id}: {fmtTZS(eligible.salary)} / {t('month', 'mwezi')}
            {me.user.lastSalaryMonth ? ` · ${t('Last paid', 'Ililipwa mwisho')}: ${me.user.lastSalaryMonth}` : ''}
          </Alert>
        ) : (
          <Alert kind="info">{t('No group reached yet. Keep inviting members.', 'Bado hujafikia kundi. Endelea kualika wanachama.')}</Alert>
        )}
        {next ? (
          <div className="mt">
            <ProgressBar
              value={Math.min(total, next.members)}
              max={next.members}
              label={`${t('Group', 'Kundi')} ${next.id}: ${total} / ${next.members} ${t('members', 'wanachama')} = ${fmtTZS(next.salary)} / ${t('month', 'mwezi')}`}
            />
          </div>
        ) : (
          <p className="small muted">{t('You have reached the highest group.', 'Umefikia kundi la juu kabisa.')}</p>
        )}
        <div className="table-wrap mt">
          <table>
            <thead>
              <tr>
                <th>{t('Group', 'Kundi')}</th>
                <th className="right">{t('Members needed', 'Wanachama')}</th>
                <th className="right">{t('Monthly salary', 'Mshahara kwa mwezi')}</th>
                <th>{t('Status', 'Hali')}</th>
              </tr>
            </thead>
            <tbody>
              {(data.groups || []).map((g) => (
                <tr key={g.id}>
                  <td><strong>{g.id}</strong></td>
                  <td className="right">{g.members}</td>
                  <td className="right">{fmtTZS(g.salary)}</td>
                  <td>
                    <Pill status={total >= g.members ? 'completed' : 'pending'}>
                      {total >= g.members ? t('REACHED', 'UMEFIKIA') : t('PENDING', 'PENDING')}
                    </Pill>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </Card>

      <Card title={t('My team members', 'Wanachama wa team yangu')} subtitle={t('Members you registered (direct and indirect) with the level they belong to.', 'Wanachama uliowasajili (wa moja kwa moja na kwa njia) pamoja na levo waliyo).')}>
        {members.length === 0 ? (
          <p className="muted small">
            {t('No team members yet. Share your link so people can register with your code.', 'Bado huna wanachama kwenye team. Shiriki link yako ili watu wajisajili kwa code yako.')}
          </p>
        ) : (
          <div className="table-wrap">
            <table>
              <thead>
                <tr>
                  <th>{t('Member', 'Mwanachama')}</th>
                  <th>{t('Phone', 'Namba')}</th>
                  <th>{t('Level', 'Levo')}</th>
                  <th>{t('VIP', 'VIP')}</th>
                  <th className="right">{t('Profit earned', 'Faida aliyopata')}</th>
                  <th>{t('Joined', 'Alijisajili')}</th>
                </tr>
              </thead>
              <tbody>
                {members.map((m) => (
                  <tr key={m.id}>
                    <td><strong>{m.names}</strong></td>
                    <td className="small">{m.phone}</td>
                    <td>
                      <span className={`pill ${m.tier === 'A' ? 'gold' : 'neutral'}`}>{t('Level', 'Levo')} {m.tier}</span>
                    </td>
                    <td>VIP {m.vipLevel}</td>
                    <td className="right amount-plus">{fmtTZS(m.earned || 0)}</td>
                    <td className="small">{fmtDate(m.joinedAt, lang)}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </Card>
    </div>
  );
}
