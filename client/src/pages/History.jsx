import { useCallback, useEffect, useState } from 'react';
import { api, fmtTZS, fmtDate } from '../api.js';
import { Card, Alert, Pill, Loading, Btn } from '../ui.jsx';

const TYPE_LABEL = {
  deposit: ['Deposit', 'Deposit'],
  invest: ['Package investment', 'Uwekezaji wa package'],
  staking: ['Staking', 'Staking'],
  task: ['Task listening reward', 'Malipo ya kazi ya kusikiliza'],
  invest_profit: ['Package profit', 'Faida ya package'],
  stake_maturity: ['Staking capital + profit', 'Staking mtaji + faida'],
  commission: ['Team commission', 'Komisheni ya team'],
  salary: ['Monthly group salary', 'Mshahara wa group'],
  gift: ['Gift code bonus', 'Bonasi ya gift code'],
  vip_upgrade: ['VIP upgrade', 'Kupandisha VIP'],
  withdrawal: ['Withdrawal', 'Uondoaji'],
  signal: ['Daily signal', 'Signal ya kila siku'],
  bonus: ['Bonus', 'Bonasi'],
};

const BUCKET_LABEL = {
  main: ['Capital', 'Mtaji'],
  profit: ['Profit', 'Faida'],
  info: ['Info', 'Taarifa'],
};

export default function History({ me, tab, t, lang, refresh }) {
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);
  const [err, setErr] = useState('');
  const [filter, setFilter] = useState(tab || 'all');

  const load = useCallback(async () => {
    try {
      const d = await api('/history');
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

  useEffect(() => {
    if (tab) setFilter(tab);
  }, [tab]);

  if (loading) return <Loading label={t('Loading history...', 'Inapakia historia...')} />;
  if (err) return <Alert kind="error">{err}</Alert>;
  if (!data) return null;

  const txns = data.txns || [];
  const deposits = data.deposits || [];
  const withdrawals = data.withdrawals || [];

  const filtered = txns.filter((tx) => {
    if (filter === 'all') return true;
    if (filter === 'profit' || filter === 'withdrawals') return tx.bucket === 'profit' || tx.type === 'withdrawal';
    if (filter === 'deposits') return tx.type === 'deposit';
    if (filter === 'bonus') return ['commission', 'salary', 'gift', 'bonus'].includes(tx.type);
    if (filter === 'tasks') return ['task', 'invest_profit', 'stake_maturity'].includes(tx.type);
    return tx.type === filter;
  });

  const filters = [
    ['all', t('All', 'Zote')],
    ['profit', t('Profit & withdrawals', 'Faida na uondoaji')],
    ['deposits', t('Deposits', 'Deposit')],
    ['bonus', t('Bonuses & salaries', 'Bonasi na mishahara')],
    ['tasks', t('Task rewards', 'Malipo ya kazi')],
  ];

  const profitGain = txns
    .filter((x) => x.bucket === 'profit' && x.status !== 'failed' && x.status !== 'rejected')
    .reduce((s, x) => s + (x.type === 'withdrawal' ? -x.amount : x.amount), 0);

  return (
    <div className="page">
      <div className="page-head">
        <div>
          <h1>{t('History', 'Historia')}</h1>
          <p className="muted small">
            {t('All withdrawals, deposits, profit, bonuses and task rewards on your account.', 'Uondoaji wote, deposit, faida, bonasi na malipo ya kazi kwenye akaunti yako.')}
          </p>
        </div>
        <div className="row">
          <span className="pill info">{t('Profit fund', 'Mfuko wa faida')}: {fmtTZS(data.user.profit)}</span>
          <Btn variant="ghost" size="sm" onClick={load}>
            {t('Refresh', 'Sasisha')}
          </Btn>
        </div>
      </div>

      <div className="grid four">
        <div className="stat">
          <div>
            <span className="stat-label">{t('Withdrawals', 'Uondoaji')}</span>
            <strong className="stat-value">{fmtTZS(withdrawals.filter((w) => w.status === 'successful').reduce((s, w) => s + w.amount, 0))}</strong>
            <span className="stat-sub">{withdrawals.length} {t('requests', 'maombi')}</span>
          </div>
        </div>
        <div className="stat gold">
          <div>
            <span className="stat-label">{t('Profit gained', 'Faida iliyopatikana')}</span>
            <strong className="stat-value">{fmtTZS(profitGain)}</strong>
            <span className="stat-sub">{t('Net of withdrawn profit', 'Ukiondoa faida iliyotolewa')}</span>
          </div>
        </div>
        <div className="stat green">
          <div>
            <span className="stat-label">{t('Deposits', 'Deposit')}</span>
            <strong className="stat-value">{fmtTZS(deposits.filter((d) => d.status === 'approved').reduce((s, d) => s + d.amount, 0))}</strong>
            <span className="stat-sub">{deposits.length} {t('requests', 'maombi')}</span>
          </div>
        </div>
        <div className="stat">
          <div>
            <span className="stat-label">{t('Bonuses', 'Bonasi')}</span>
            <strong className="stat-value">
              {fmtTZS(txns.filter((x) => ['commission', 'salary', 'gift', 'bonus'].includes(x.type)).reduce((s, x) => s + x.amount, 0))}
            </strong>
            <span className="stat-sub">{t('Team, salary, gift & bonus', 'Team, mshahara, gift na bonasi')}</span>
          </div>
        </div>
      </div>

      <Card title={t('Profit fund ledger', 'Daftari la mfuko wa faida')}>
        <div className="row wrap" style={{ gap: '.5rem', marginBottom: '1rem' }}>
          {filters.map(([key, label]) => (
            <button key={key} type="button" className={`tab ${filter === key ? 'on' : ''}`} onClick={() => setFilter(key)}>
              {label}
            </button>
          ))}
        </div>
        {filtered.length === 0 ? (
          <p className="muted small">{t('No records yet.', 'Bado hakuna kumbukumbu.')}</p>
        ) : (
          <div className="table-wrap">
            <table>
              <thead>
                <tr>
                  <th>{t('Date', 'Tarehe')}</th>
                  <th>{t('Type', 'Aina')}</th>
                  <th>{t('Details', 'Maelezo')}</th>
                  <th>{t('Account', 'Akaunti')}</th>
                  <th className="right">{t('Amount', 'Kiasi')}</th>
                  <th>{t('Status', 'Hali')}</th>
                </tr>
              </thead>
              <tbody>
                {filtered.slice(0, 80).map((x) => {
                  const lbl = TYPE_LABEL[x.type] || [x.type, x.type];
                  const bkt = BUCKET_LABEL[x.bucket] || [x.bucket || '-', x.bucket || '-'];
                  const isOut = ['withdrawal', 'invest', 'staking', 'vip_upgrade'].includes(x.type);
                  return (
                    <tr key={x.id}>
                      <td className="nowrap small">{fmtDate(x.ts, lang)}</td>
                      <td>
                        <strong>{lang === 'en' ? lbl[0] : lbl[1]}</strong>
                      </td>
                      <td className="small muted">{x.note}</td>
                      <td>
                        <span className="pill neutral">{lang === 'en' ? bkt[0] : bkt[1]}</span>
                      </td>
                      <td className={`right ${isOut ? 'amount-minus' : x.bucket === 'profit' ? 'amount-plus' : ''}`}>
                        {x.type === 'signal' ? '-' : `${isOut ? '-' : '+'}${fmtTZS(x.amount)}`}
                      </td>
                      <td>
                        <Pill status={x.status}>
                          {x.status === 'pending'
                            ? t('PENDING', 'PENDING')
                            : x.status === 'completed'
                              ? t('SUCCESSFUL', 'SUCCESSFUL')
                              : String(x.status).toUpperCase()}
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

      <div className="split">
        <Card title={t('Withdrawals (pending & successful)', 'Uondoaji (pending na successful)')}>
          {withdrawals.length === 0 ? (
            <p className="muted small">{t('No withdrawals yet.', 'Bado hakuna uondoaji.')}</p>
          ) : (
            <div className="table-wrap">
              <table>
                <thead>
                  <tr>
                    <th>{t('Date', 'Tarehe')}</th>
                    <th>{t('Amount', 'Kiasi')}</th>
                    <th>{t('Fee 8%', 'Makato 8%')}</th>
                    <th>{t('Net', 'Anapokea')}</th>
                    <th>{t('Wallet', 'Wallet')}</th>
                    <th>{t('Status', 'Hali')}</th>
                  </tr>
                </thead>
                <tbody>
                  {withdrawals.map((w) => (
                    <tr key={w.id}>
                      <td className="small nowrap">{fmtDate(w.createdAt, lang)}</td>
                      <td>{fmtTZS(w.amount)}</td>
                      <td className="amount-minus">-{fmtTZS(w.fee)}</td>
                      <td className="amount-plus">{fmtTZS(w.net)}</td>
                      <td className="small">
                        {w.network} {w.accountNumber}
                      </td>
                      <td>
                        <Pill status={w.status}>
                          {w.status === 'pending'
                            ? t('PENDING', 'PENDING')
                            : w.status === 'successful'
                              ? t('SUCCESSFUL', 'SUCCESSFUL')
                              : t('REJECTED', 'REJECTED')}
                        </Pill>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </Card>
        <Card title={t('Deposits', 'Deposit')}>
          {deposits.length === 0 ? (
            <p className="muted small">{t('No deposits yet.', 'Bado hakuna deposit.')}</p>
          ) : (
            <div className="table-wrap">
              <table>
                <thead>
                  <tr>
                    <th>{t('Date', 'Tarehe')}</th>
                    <th>{t('Amount', 'Kiasi')}</th>
                    <th>{t('Network', 'Mtandao')}</th>
                    <th>{t('Reference', 'Reference')}</th>
                    <th>{t('Status', 'Hali')}</th>
                  </tr>
                </thead>
                <tbody>
                  {deposits.map((d) => (
                    <tr key={d.id}>
                      <td className="small nowrap">{fmtDate(d.createdAt, lang)}</td>
                      <td>{fmtTZS(d.amount)}</td>
                      <td className="small">{d.network}</td>
                      <td className="small">{d.reference}</td>
                      <td>
                        <Pill status={d.status}>
                          {d.status === 'pending'
                            ? t('PENDING', 'PENDING')
                            : d.status === 'approved'
                              ? t('SUCCESSFUL', 'SUCCESSFUL')
                              : t('REJECTED', 'REJECTED')}
                        </Pill>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </Card>
      </div>
    </div>
  );
}
