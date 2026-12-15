import { useEffect, useState } from 'react';
import { api, fmtTZS } from '../api.js';
import { Icon, Logo, Btn, Loading } from '../ui.jsx';
import { useLang, LangSwitch } from '../i18n.jsx';

export function Slideshow({ slides, lang, className = 'slideshow' }) {
  const [i, setI] = useState(0);
  useEffect(() => {
    if (!slides || slides.length < 2) return undefined;
    const id = setInterval(() => setI((v) => (v + 1) % slides.length), 4200);
    return () => clearInterval(id);
  }, [slides]);
  if (!slides || !slides.length) return null;
  const cur = slides[i % slides.length];
  return (
    <div className={className}>
      {slides.map((s, idx) => (
        <img
          key={s.id}
          src={s.image}
          alt={lang === 'en' ? s.titleEn : s.titleSw}
          className={idx === i ? 'on' : ''}
          loading={idx < 2 ? 'eager' : 'lazy'}
        />
      ))}
      <div className="slideshow-dots">
        {slides.map((s, idx) => (
          <i key={s.id} className={idx === i ? 'on' : ''} />
        ))}
      </div>
      <div className="slideshow-caption">
        <strong>{lang === 'en' ? cur.titleEn : cur.titleSw}</strong>
        <span>{lang === 'en' ? cur.textEn : cur.textSw}</span>
      </div>
    </div>
  );
}

export function PayoutTicker({ payouts, t, lang }) {
  if (!payouts || !payouts.length) return null;
  const items = [...payouts, ...payouts];
  return (
    <div className="ticker">
      <span className="ticker-title">
        <span className="badge-live">{t('Live', 'Moja kwa moja')}</span>
      </span>
      <div className="ticker-track">
        <div className="ticker-items">
          {items.map((p, idx) => (
            <span key={`${p.id}-${idx}`}>
              <b>{p.name}</b> · {p.network} · <em>{fmtTZS(p.amount)}</em>
            </span>
          ))}
        </div>
      </div>
    </div>
  );
}

export default function Landing({ config, go }) {
  const { t, lang } = useLang();
  const [payouts, setPayouts] = useState([]);

  useEffect(() => {
    api('/public/payouts')
      .then((d) => setPayouts(d.payouts || []))
      .catch(() => {});
  }, []);

  if (!config) return <Loading label={t('Loading...', 'Inapakia...')} />;
  const rules = config.withdrawRules;

  const features = [
    {
      icon: 'play',
      title: t('10 second UK clips', 'Vipande vya sekunde 10 vya Uingereza'),
      text: t(
        'Listen to 10 second music clips and watch 10 second videos from British artists only.',
        'Sikiliza nyimbo za sekunde 10 na tazama video za sekunde 10 za wasanii wa Uingereza tu.'
      ),
    },
    {
      icon: 'vip',
      title: t('VIP levels 1 - 12', 'Levo za VIP 1 - 12'),
      text: t(
        'Every VIP level unlocks more clips per day and a higher reward for each clip.',
        'Kila levo ya VIP inakupa vipande zaidi kwa siku na malipo makubwa kwa kila kipande.'
      ),
    },
    {
      icon: 'clock',
      title: t('Daily signal', 'Signal ya kila siku'),
      text: t(
        'Sign the daily signal to save the date on your account before starting any task.',
        'Saini signal ya tarehe ya leo kwenye akaunti yako kabla ya kuanza kazi yoyote.'
      ),
    },
    {
      icon: 'invest',
      title: t('Packages 25K - 4M', 'Package 25,000 - 4,000,000'),
      text: t(
        '12 investment packages with daily profit credited to your profit fund.',
        'Package 12 za uwekezaji zenye faida ya kila siku inayoingia kwenye mfuko wa faida.'
      ),
    },
    {
      icon: 'stake',
      title: t('Staking banks', 'Benki za staking'),
      text: t(
        'CRDB, NMB, PAO, NBC, DRAME, DGP, TIME and DORO. Capital + profit enter your profit fund at maturity.',
        'CRDB, NMB, PAO, NBC, DRAME, DGP, TIME na DORO. Mtaji + faida zinaingia kwenye mfuko wa faida.'
      ),
    },
    {
      icon: 'team',
      title: t('Team bonus 10/5/3/2%', 'Bonasi ya team 10/5/3/2%'),
      text: t(
        'Invite friends: tier A 10%, B 5%, C 3%, D 2% automatic bonus plus monthly group salary.',
        'Karibisha marafiki: levo A 10%, B 5%, C 3%, D 2% bonasi ya moja kwa moja na mshahara wa group.'
      ),
    },
    {
      icon: 'withdraw',
      title: t('Fast withdrawals', 'Uondoaji wa haraka'),
      text: t(
        `Minimum TZS ${rules.min.toLocaleString()}, fee 8%, Monday to Friday 11:00 - 18:00. Weekends: no work, no withdrawals.`,
        `Kiwango cha chini TZS ${rules.min.toLocaleString()}, makato 8%, Jumatatu - Ijumaa 11:00 - 18:00. Wikendi: hakuna kazi wala uondoaji.`
      ),
    },
    {
      icon: 'shield',
      title: t('Locked wallet', 'Wallet isiyobadilika'),
      text: t(
        'Open your wallet once with network, number, names and password. It can never be changed.',
        'Fungua wallet mara moja kwa mtandao, namba, majina na password. Haiwezi kubadilishwa tena.'
      ),
    },
  ];

  const steps = [
    { n: '1', t: t('Register with phone, email, password and registration code', 'Jisajili kwa simu, email, password na usajiri code') },
    { n: '2', t('Deposit via M-Pesa, Tigo Pesa, Airtel Money or Halopesa', 'Weka hela kwa M-Pesa, Tigo Pesa, Airtel Money au Halopesa') },
    { n: '3', t('Sign the daily signal, then listen to 10 second UK clips', 'Saini signal ya kila siku, kisha sikiliza vipande vya sekunde 10 vya Uingereza') },
    { n: '4', t('Upgrade VIP, invest in packages, stake in banks, build your team', 'Pandisha VIP, wekeza kwenye package, weka staking benki, jenga team yako') },
    { n: '5', t('Withdraw your profit Monday to Friday 11:00 - 18:00 (8% fee)', 'Toa faida yako Jumatatu - Ijumaa 11:00 - 18:00 (makato 8%)') },
  ];

  return (
    <div className="landing">
      <nav className="nav">
        <Logo />
        <div className="nav-links">
          <a href="#features">{t('Features', 'Huduma')}</a>
          <a href="#packages">{t('Packages', 'Packages')}</a>
          <a href="#staking">{t('Staking', 'Staking')}</a>
          <a href="#vip">{t('VIP', 'VIP')}</a>
          <a href="#team">{t('Team', 'Team')}</a>
          <a href="#company">{t('Company', 'Kampuni')}</a>
        </div>
        <div className="row">
          <LangSwitch />
          <Btn variant="ghost" size="sm" onClick={() => go('/login')}>
            {t('Login', 'Ingia')}
          </Btn>
          <Btn variant="gold" size="sm" onClick={() => go('/register')}>
            {t('Join now', 'Jiunge sasa')}
          </Btn>
        </div>
      </nav>

      <div className="wrap">
        <section className="hero">
          <div>
            <span className="eyebrow">
              <span className="flag-badge" style={{ width: 22, height: 15 }} /> {t('British music reward platform', 'Jukwaa la faida la muziki wa Uingereza')}
            </span>
            <h1>
              {t('Earn from British', 'Pata faida kutoka')} <span>{t('music & video clips', 'nyimbo na video')}</span>{' '}
              {t('every working day.', 'kila siku ya kazi.')}
            </h1>
            <p className="lead">
              {t(
                'FESTIVAL REPUBLIC UK pays members for listening to 10 second clips of British artists, completing VIP tasks, investing in packages, staking in banks and building a team.',
                'FESTIVAL REPUBLIC UK inawalipa wanachama kwa kusikiliza vipande vya sekunde 10 vya wasanii wa Uingereza, kukamilisha task za VIP, kuwekeza kwenye package, staking benki na kujenga team.'
              )}
            </p>
            <div className="hero-cta">
              <Btn variant="gold" size="lg" onClick={() => go('/register')}>
                <Icon name="user" size={18} /> {t('Create free account', 'Fungua akaunti bure')}
              </Btn>
              <Btn variant="ghost" size="lg" onClick={() => go('/login')}>
                <Icon name="arrow" size={18} /> {t('Member login', 'Mwanachama ingia')}
              </Btn>
            </div>
            <div className="hero-mini">
              <div>
                <strong>10s</strong>
                <span>{t('Each clip', 'Kila kipande')}</span>
              </div>
              <div>
                <strong>VIP 1 - 12</strong>
                <span>{t('Task levels', 'Levo za task')}</span>
              </div>
              <div>
                <strong>TZS {rules.min.toLocaleString()}</strong>
                <span>{t('Minimum withdrawal', 'Kiwango cha chini cha kutoa')}</span>
              </div>
              <div>
                <strong>8%</strong>
                <span>{t('Withdrawal fee', 'Makato ya uondoaji')}</span>
              </div>
            </div>
          </div>
          <div>
            <Slideshow slides={config.slides} lang={lang} />
            <p className="small muted mt center">
              {t('Union Jack flags and British artists - live slideshow', 'Bendera za Uingereza na wasanii wa Uingereza - slideshow hai')}
            </p>
          </div>
        </section>

        <PayoutTicker payouts={payouts} t={t} lang={lang} />

        <section className="section" id="features">
          <div className="section-head">
            <div>
              <span className="eyebrow">{t('How it works', 'Jinsi inavyofanya kazi')}</span>
              <h2>{t('Everything a member needs', 'Kila kitu mwanachama anahitaji')}</h2>
            </div>
          </div>
          <div className="grid four">
            {features.map((f) => (
              <div className="feature" key={f.title}>
                <span className="f-icon">
                  <Icon name={f.icon} />
                </span>
                <h4>{f.title}</h4>
                <p>{f.text}</p>
              </div>
            ))}
          </div>
        </section>

        <section className="section">
          <div className="section-head">
            <div>
              <span className="eyebrow">{t('Steps', 'Hatua')}</span>
              <h2>{t('Start earning in 5 steps', 'Anza kupata faida kwa hatua 5')}</h2>
            </div>
          </div>
          <div className="grid three">
            {steps.map((s) => (
              <div className="feature" key={s.n}>
                <div className="row">
                  <span className="bank-chip" style={{ width: 38, padding: 0 }}>
                    {s.n}
                  </span>
                  <p style={{ margin: 0, color: '#dbe4fb', fontSize: '0.88rem', fontWeight: 600 }}>{s.t}</p>
                </div>
              </div>
            ))}
          </div>
        </section>

        <section className="section" id="packages">
          <div className="section-head">
            <div>
              <span className="eyebrow">{t('Investment packages', 'Viwango vya uwekezaji')}</span>
              <h2>{t('Capital and daily profit', 'Mtaji na faida ya kila siku')}</h2>
              <p>
                {t(
                  'Each package runs for 30 days and pays the listed profit every day into your profit fund.',
                  'Kila package inaenda siku 30 na kulipa faida iliyowekwa kila siku kwenye mfuko wako wa faida.'
                )}
              </p>
            </div>
          </div>
          <div className="grid four">
            {config.packages.map((p) => (
              <div className="price-card" key={p.id}>
                <div className="pc-top">
                  <span className="pc-name">{p.name}</span>
                  <span className="pc-profit">+{fmtTZS(p.profit)}</span>
                </div>
                <strong>{fmtTZS(p.capital)}</strong>
                <span className="pc-meta">
                  {t('Daily profit', 'Faida kwa siku')} · {t('30 days', 'siku 30')} · {t('total', 'jumla')} {fmtTZS(p.totalProfit)}
                </span>
              </div>
            ))}
          </div>
        </section>

        <section className="section" id="staking">
          <div className="section-head">
            <div>
              <span className="eyebrow">{t('Staking', 'Staking')}</span>
              <h2>{t('Stake with partner banks', 'Weka staking kwenye benki washirika')}</h2>
              <p>
                {t(
                  'At maturity both capital and profit enter your profit fund, so you can withdraw both.',
                  'Muda unapoisha, mtaji na faida zote zinaingia kwenye mfuko wa faida ili uweze kutoa zote.'
                )}
              </p>
            </div>
          </div>
          <div className="flags-row" style={{ marginBottom: '1rem' }}>
            {config.staking.map((s) => (
              <span className="bank-chip" key={s.id}>
                {s.bank}
              </span>
            ))}
          </div>
          <div className="grid four">
            {config.staking.map((s) => (
              <div className="price-card" key={s.id}>
                <div className="pc-top">
                  <span className="pc-name">{s.bank}</span>
                  <span className="pc-profit">+{fmtTZS(s.profit)}</span>
                </div>
                <strong>{fmtTZS(s.capital)}</strong>
                <span className="pc-meta">
                  {t('Days', 'Siku')}: {s.days} · {t('Total return', 'Jumla ya mapato')} {fmtTZS(s.totalReturn)}
                </span>
              </div>
            ))}
          </div>
        </section>

        <section className="section" id="vip">
          <div className="section-head">
            <div>
              <span className="eyebrow">{t('VIP levels', 'Levo za VIP')}</span>
              <h2>{t('Task levels: reward per 10 second clip', 'Task za levo: malipo kwa kila kipande cha sekunde 10')}</h2>
              <p>
                {t(
                  'Higher VIP levels unlock more clips per day and a higher reward per clip.',
                  'Levo za juu za VIP zinakupa vipande zaidi kwa siku na malipo makubwa kwa kila kipande.'
                )}
              </p>
            </div>
          </div>
          <div className="table-wrap">
            <table>
              <thead>
                <tr>
                  <th>{t('Level', 'Levo')}</th>
                  <th>{t('Clips per day', 'Vipande kwa siku')}</th>
                  <th>{t('Reward per clip', 'Malipo kwa kipande')}</th>
                  <th>{t('Daily total', 'Jumla kwa siku')}</th>
                  <th>{t('Upgrade cost', 'Gharama ya kupanda')}</th>
                </tr>
              </thead>
              <tbody>
                {config.vipLevels.map((v) => (
                  <tr key={v.level}>
                    <td>
                      <strong>VIP {v.level}</strong>
                    </td>
                    <td>{v.clips}</td>
                    <td>{fmtTZS(v.perClip)}</td>
                    <td className="amount-plus">{fmtTZS(v.clips * v.perClip)}</td>
                    <td>{v.level === 1 ? t('Free', 'Bure') : fmtTZS(v.upgradeCost)}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </section>

        <section className="section" id="team">
          <div className="section-head">
            <div>
              <span className="eyebrow">{t('Team & salaries', 'Team na mishahara')}</span>
              <h2>{t('Invite friends and earn bonuses', 'Karibisha marafiki na upate bonasi')}</h2>
            </div>
          </div>
          <div className="split">
            <div className="card">
              <div className="card-head">
                <h3>{t('Team commission (automatic)', 'Komisheni ya team (moja kwa moja)')}</h3>
              </div>
              <div className="grid four">
                {config.commission.map((c) => (
                  <div className="price-card" key={c.tier}>
                    <span className="pc-name">{t('Tier', 'Levo')} {c.tier}</span>
                    <strong>{Math.round(c.rate * 100)}%</strong>
                    <span className="pc-meta">{t('of each invited member deposit', 'ya deposit ya mwanachama uliyemkaribisha')}</span>
                  </div>
                ))}
              </div>
            </div>
            <div className="card gold-tone">
              <div className="card-head">
                <h3>{t('Monthly group salaries', 'Mishahara ya magroup kwa mwezi')}</h3>
              </div>
              <div className="table-wrap">
                <table>
                  <thead>
                    <tr>
                      <th>{t('Group', 'Group')}</th>
                      <th>{t('Members', 'Wanachama')}</th>
                      <th>{t('Salary', 'Mshahara')}</th>
                    </tr>
                  </thead>
                  <tbody>
                    {config.salaryGroups.map((g) => (
                      <tr key={g.id}>
                        <td>
                          <strong>{g.id}</strong>
                        </td>
                        <td>{g.members}</td>
                        <td className="amount-plus">{fmtTZS(g.salary)}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          </div>
        </section>

        <section className="section" id="company">
          <div className="section-head">
            <div>
              <span className="eyebrow">{t('Our history', 'Historia yetu')}</span>
              <h2>{t('The FESTIVAL REPUBLIC UK story', 'Hadithi ya FESTIVAL REPUBLIC UK')}</h2>
            </div>
          </div>
          <div className="timeline">
            {config.companyHistory.map((h) => (
              <div className="timeline-item" key={h.year}>
                <span className="year">{h.year}</span>
                <p>{lang === 'en' ? h.en : h.sw}</p>
              </div>
            ))}
          </div>
        </section>

        <footer className="footer">
          <div className="row" style={{ gap: '1rem' }}>
            <Logo small />
            <span>© {new Date().getFullYear()} FESTIVAL REPUBLIC UK. {t('All rights reserved.', 'Haki zote zimehifadhiwa.')}</span>
          </div>
          <div className="row">
            <a href="#/register">{t('Register', 'Jisajili')}</a>
            <a href="#/login">{t('Login', 'Ingia')}</a>
            <a href="#company">{t('Company history', 'Historia ya kampuni')}</a>
          </div>
        </footer>
      </div>
    </div>
  );
}
