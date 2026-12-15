import { useEffect, useState } from 'react';
import { api } from '../api.js';
import { Btn, Field, Alert, Logo, Icon } from '../ui.jsx';
import { useLang, LangSwitch } from '../i18n.jsx';
import { Slideshow } from './Landing.jsx';

const ERR_EN = {
  NAMES: 'Enter your full names.',
  PHONE: 'Phone number is not valid. Example 0712345678.',
  EMAIL: 'Email is not valid.',
  PASSWORD: 'Password must be at least 6 characters.',
  PASSWORD_MISMATCH: 'Password and confirm password do not match.',
  PHONE_TAKEN: 'This phone number is already registered. Please login.',
  EMAIL_TAKEN: 'This email is already registered. Please login.',
  REG_CODE_REQUIRED: 'Enter your registration code.',
  REG_CODE_INVALID: 'Registration code is not valid.',
  REG_CODE_EXHAUSTED: 'This registration code has been used up.',
  CREDENTIALS: 'Enter your phone/email and password.',
  BAD_CREDENTIALS: 'Phone/email or password is incorrect.',
};

export default function Auth({ mode, config, go, onAuthed, initialRef = '' }) {
  const { t, lang } = useLang();
  const isRegister = mode === 'register';
  const [form, setForm] = useState({
    names: '',
    phone: '',
    email: '',
    password: '',
    confirmPassword: '',
    regCode: '',
    login: '',
    ref: initialRef,
  });
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState('');
  const [showLoginPass, setShowLoginPass] = useState(false);
  const [asideIdx, setAsideIdx] = useState(0);

  const slides = (config && config.slides) || [];

  useEffect(() => {
    if (slides.length < 2) return undefined;
    const id = setInterval(() => setAsideIdx((v) => (v + 1) % slides.length), 5000);
    return () => clearInterval(id);
  }, [slides.length]);

  const set = (k) => (e) => setForm((f) => ({ ...f, [k]: e.target.value }));

  const submit = async (e) => {
    e.preventDefault();
    setErr('');
    setBusy(true);
    try {
      if (isRegister) {
        const data = await api('/auth/register', {
          method: 'POST',
          body: {
            names: form.names,
            phone: form.phone,
            email: form.email,
            password: form.password,
            confirmPassword: form.confirmPassword,
            regCode: form.regCode,
            ref: form.ref,
          },
        });
        onAuthed(data);
      } else {
        const data = await api('/auth/login', {
          method: 'POST',
          body: { login: form.login, password: form.password },
        });
        onAuthed(data);
      }
    } catch (e2) {
      const msg = e2 && e2.code && ERR_EN[e2.code] ? ERR_EN[e2.code] : e2.message;
      setErr(lang === 'en' && e2.code && ERR_EN[e2.code] ? ERR_EN[e2.code] : msg);
    } finally {
      setBusy(false);
    }
  };

  const asideSlide = slides.length ? slides[asideIdx % slides.length] : null;

  return (
    <div className="auth-wrap">
      <aside className="auth-aside">
        {slides.map((s, idx) => (
          <img key={s.id} src={s.image} alt="" style={{ opacity: idx === asideIdx ? 0.7 : 0 }} />
        ))}
        <div className="auth-aside-content">
          <Logo />
          <h2 className="mt">{t('British music, British artists, British rewards.', 'Muziki wa Uingereza, wasanii wa Uingereza, faida za Uingereza.')}</h2>
          <p className="muted">
            {asideSlide
              ? `${lang === 'en' ? asideSlide.titleEn : asideSlide.titleSw} — ${lang === 'en' ? asideSlide.textEn : asideSlide.textSw}`
              : t('10 second clips. VIP levels 1 to 12.', 'Vipande vya sekunde 10. Levo za VIP 1 hadi 12.')}
          </p>
          <div className="row mt">
            <span className="flag-badge" />
            <span className="flag-badge" />
            <span className="bank-chip">CRDB</span>
            <span className="bank-chip">NMB</span>
            <span className="bank-chip">NBC</span>
          </div>
        </div>
      </aside>

      <main className="auth-main">
        <div className="auth-card">
          <div className="auth-top">
            <button className="btn ghost sm" type="button" onClick={() => go('/')}>
              <Icon name="arrow" size={14} /> {t('Home', 'Mwanzo')}
            </button>
            <LangSwitch />
          </div>
          <Logo />
          <div>
            <h1>{isRegister ? t('Become a member', 'Kuwa mwanachama') : t('Welcome back', 'Karibu tena')}</h1>
            <p className="muted">
              {isRegister
                ? t(
                    'Create your FESTIVAL REPUBLIC UK account with phone, email, password and registration code.',
                    'Fungua akaunti yako ya FESTIVAL REPUBLIC UK kwa namba ya simu, email, password na usajiri code.'
                  )
                : t('Login with your phone number or email and password.', 'Ingia kwa namba ya simu au email na password yako.')}
            </p>
          </div>

          {err ? <Alert kind="error">{err}</Alert> : null}

          <form className="form-grid" onSubmit={submit}>
            {isRegister ? (
              <>
                <Field label={t('Full names', 'Majina kamili')}>
                  <input value={form.names} onChange={set('names')} placeholder={t('e.g. John Michael', 'mf. Juma Michael')} autoComplete="name" required />
                </Field>
                <div className="form-grid two">
                  <Field label={t('Phone number', 'Namba ya simu')} hint="0712345678">
                    <input value={form.phone} onChange={set('phone')} placeholder="07XXXXXXXX" inputMode="tel" autoComplete="tel" required />
                  </Field>
                  <Field label={t('Email', 'Barua pepe')} hint="name@email.com">
                    <input value={form.email} onChange={set('email')} placeholder="name@email.com" type="email" autoComplete="email" required />
                  </Field>
                </div>
                <div className="form-grid two">
                  <Field label={t('Password', 'Password')} hint={t('At least 6 characters', 'Angalau herufi 6')}>
                    <input value={form.password} onChange={set('password')} type="password" autoComplete="new-password" required minLength={6} />
                  </Field>
                  <Field label={t('Confirm password', 'Corifim password')}>
                    <input value={form.confirmPassword} onChange={set('confirmPassword')} type="password" autoComplete="new-password" required minLength={6} />
                  </Field>
                </div>
                <Field label={t('Registration code', 'Usajiri wa code')} hint={t('Required to open an account. Official code: FRUK2026', 'Inahitajika kufungua akaunti. Code rasmi: FRUK2026')}>
                  <input value={form.regCode} onChange={set('regCode')} placeholder="FRUK2026" autoCapitalize="characters" required />
                </Field>
                <Field label={t('Referral code (optional)', 'Code ya mwalikaji (hiari)')} hint={t('Enter the code of the member who invited you', 'Weka code ya mwanachama aliyekukaribisha')}>
                  <input value={form.ref} onChange={set('ref')} placeholder="e.g. 0712345678" />
                </Field>
              </>
            ) : (
              <>
                <Field label={t('Phone number or email', 'Namba ya simu au email')}>
                  <input value={form.login} onChange={set('login')} placeholder="0712345678 / name@email.com" autoComplete="username" required />
                </Field>
                <Field label={t('Password', 'Password')}>
                  <input value={form.password} onChange={set('password')} type={showLoginPass ? 'text' : 'password'} autoComplete="current-password" required />
                </Field>
                <label className="row small muted" style={{ gap: '0.4rem' }}>
                  <input type="checkbox" checked={showLoginPass} onChange={(e) => setShowLoginPass(e.target.checked)} style={{ width: 'auto' }} />
                  {t('Show password', 'Onyesha password')}
                </label>
              </>
            )}
            <Btn type="submit" variant="gold" full size="lg" loading={busy}>
              {isRegister ? t('Register', 'Jisajili') : t('Login', 'Ingia')}
            </Btn>
          </form>

          <p className="small muted center">
            {isRegister ? (
              <>
                {t('Already have an account?', 'Tayari una akaunti?')}{' '}
                <a className="gold" href="#/login">
                  {t('Login', 'Ingia')}
                </a>
              </>
            ) : (
              <>
                {t('New to FESTIVAL REPUBLIC UK?', 'Mgeni kwenye FESTIVAL REPUBLIC UK?')}{' '}
                <a className="gold" href="#/register">
                  {t('Register now', 'Jisajili sasa')}
                </a>
              </>
            )}
          </p>
        </div>
      </main>
    </div>
  );
}
