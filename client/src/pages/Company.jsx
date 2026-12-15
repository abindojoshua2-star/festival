import { useEffect, useState } from 'react';
import { api, fmtTZS } from '../api.js';
import { Icon, Btn, Card, Alert, Loading, Stat } from '../ui.jsx';

const COMPANY_FACTS = {
  sw: [
    ['Jina la kampuni', 'FESTIVAL REPUBLIC UK'],
    ['Sekta', 'Muziki, video na burudani ya wasanii wa Uingereza'],
    ['Makao makuu', 'London, Uingereza'],
    ['Ofisi ya wanachama', 'Dar es Salaam, Tanzania'],
    ['Mitandao ya deposit', 'M-Pesa, Tigo Pesa, Airtel Money, Halopesa'],
    ['Benki za staking', 'CRDB, NMB, NBC, PAO, DGP, DRAME, TIME, DORO'],
    ['Uondoaji', 'Jumatatu - Ijumaa, 11:00 - 18:00 · kiwango cha chini TZS 5,000 · makato 8%'],
  ],
  en: [
    ['Company name', 'FESTIVAL REPUBLIC UK'],
    ['Industry', 'Music, video and entertainment of British artists'],
    ['Head office', 'London, United Kingdom'],
    ['Member office', 'Dar es Salaam, Tanzania'],
    ['Deposit networks', 'M-Pesa, Tigo Pesa, Airtel Money, Halopesa'],
    ['Staking banks', 'CRDB, NMB, NBC, PAO, DGP, DRAME, TIME, DORO'],
    ['Withdrawals', 'Monday - Friday, 11:00 - 18:00 · minimum TZS 5,000 · 8% fee'],
  ],
};

export default function Company({ t, lang, go }) {
  const [history, setHistory] = useState(null);
  const [loading, setLoading] = useState(true);
  const [err, setErr] = useState('');

  useEffect(() => {
    let alive = true;
    api('/public/company')
      .then((d) => {
        if (alive) setHistory(d.history || []);
      })
      .catch((e) => {
        if (alive) setErr(e.message);
      })
      .finally(() => {
        if (alive) setLoading(false);
      });
    return () => {
      alive = false;
    };
  }, []);

  if (loading) return <Loading label={t('Loading company history...', 'Inapakia historia ya kampuni...')} />;

  const facts = COMPANY_FACTS[lang === 'en' ? 'en' : 'sw'];

  return (
    <div className="page">
      <div className="page-head">
        <div>
          <h1>{t('Company history', 'Historia ya kampuni')}</h1>
          <p className="muted small">
            {t(
              'The true story of FESTIVAL REPUBLIC UK, from London to thousands of members earning from British music and video.',
              'Historia halisi ya FESTIVAL REPUBLIC UK, kutoka London hadi maelfu ya wanachama wanaopata faida kutoka muziki na video za Uingereza.'
            )}
          </p>
        </div>
        <div className="btn-row">
          <Btn variant="gold" size="sm" onClick={() => go('/register')}>
            {t('Register', 'Jisajili')}
          </Btn>
        </div>
      </div>

      {err ? <Alert kind="error">{err}</Alert> : null}

      <div className="grid four">
        <Stat label={t('Founded', 'Ilianzishwa')} value="2018" sub={t('London, UK', 'London, Uingereza')} tone="gold" icon="building" />
        <Stat label={t('VIP levels', 'Viwango vya VIP')} value="12" sub={t('Clips per level', 'Kazi kwa kila levo')} tone="green" icon="vip" />
        <Stat label={t('Withdraw fee', 'Makato ya uondoaji')} value="8%" sub={t('Minimum TZS 5,000', 'Kiwango cha chini TZS 5,000')} icon="withdraw" />
        <Stat label={t('Team bonus levels', 'Levo za bonasi ya team')} value="A B C D" sub="10% · 5% · 3% · 2%" tone="gold" icon="team" />
      </div>

      <div className="split">
        <Card title={t('Company facts', 'Taarifa za kampuni')} tone="gold-tone">
          <div className="fact-list">
            {facts.map(([k, v]) => (
              <div className="fact-row" key={k}>
                <span className="muted">{k}</span>
                <strong>{v}</strong>
              </div>
            ))}
          </div>
          <p className="small muted mt">
            {t(
              'Members earn only from listening to and watching 10 second British artist clips after signing the daily signal. No work or profit is added on Saturday and Sunday.',
              'Wanachama wanapata faida kwa kusikiliza na kutazama nyimbo na video za sekunde 10 za wasanii wa Uingereza tu baada ya kusaini signal ya kila siku. Jumamosi na Jumapili hakuna kazi wala faida.'
            )}
          </p>
        </Card>

        <Card title={t('How the company pays members', 'Jinsi kampuni inavyolipa wanachama')}>
          <ol className="steps">
            <li>
              <strong>{t('Daily tasks', 'Kazi za kila siku')}</strong>
              <span className="muted small">
                {t('Listen to or watch 10 second British clips. Profit enters your profit fund when the clip finishes.', 'Sikiliza au tazama nyimbo/video za sekunde 10 za Uingereza. Faida inaingia mfuko wa faida kipande kikisha.)')}
              </span>
            </li>
            <li>
              <strong>{t('Investment packages', 'Packages za uwekezaji')}</strong>
              <span className="muted small">
                {t('Capital stays in your account while daily profit is paid for 30 days.', 'Mtaji unabaki kwenye akaunti yako wakati faida ya kila siku inalipwa kwa siku 30.')}
              </span>
            </li>
            <li>
              <strong>{t('Staking banks', 'Benki za staking')}</strong>
              <span className="muted small">
                {t('Stake capital for 5 to 85 days; at maturity capital and profit enter your profit fund.', 'Weka mtaji kwa siku 5 hadi 85; unapokomaa mtaji na faida vinaingia mfuko wa faida.')}
              </span>
            </li>
            <li>
              <strong>{t('Team & salaries', 'Team na mishahara')}</strong>
              <span className="muted small">
                {t('Invite friends: A 10%, B 5%, C 3%, D 2%, plus group salaries up to TZS 2,000,000 per month.', 'Alika marafiki: A 10%, B 5%, C 3%, D 2%, pamoja na mishahara ya vikundi hadi TZS 2,000,000 kwa mwezi.')}
              </span>
            </li>
          </ol>
        </Card>
      </div>

      <Card title={t('Our history timeline', 'Historia yetu kwa muda')} subtitle={t('Official milestones of FESTIVAL REPUBLIC UK.', 'Hatua muhimu rasmi za FESTIVAL REPUBLIC UK.')}>
        {!history || history.length === 0 ? (
          <p className="muted small">{t('No history records available.', 'Hakuna kumbukumbu za historia.')}</p>
        ) : (
          <div className="timeline">
            {history.map((h) => (
              <div className="timeline-item" key={h.year}>
                <span className="timeline-year">{h.year}</span>
                <div className="timeline-body">
                  <p>{lang === 'en' ? h.en : h.sw}</p>
                </div>
              </div>
            ))}
          </div>
        )}
      </Card>
    </div>
  );
}
