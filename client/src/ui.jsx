import { useEffect } from 'react';
import { fmtTZS, fmtNum } from './api.js';

const ICONS = {
  home: 'M3 10.5 12 3l9 7.5V21a1 1 0 0 1-1 1h-5v-7H9v7H4a1 1 0 0 1-1-1z',
  play: 'M8 5.5v13l11-6.5z',
  deposit: 'M12 3v12m0 0 5-5m-5 5-5-5M4 20h16',
  withdraw: 'M12 21V9m0 0 5 5m-5-5-5 5M4 4h16',
  history: 'M3 12a9 9 0 1 0 3-6.7M3 4v5h5M12 8v4l3 2',
  invest: 'M3 17 9 11l4 4 7-8M15 7h5v5',
  stake: 'M6 11V7a6 6 0 1 1 12 0v4M5 11h14v10H5z',
  vip: 'M3 8l4 9h10l4-9-5 3-4-6-4 6z',
  team: 'M16 19v-1a4 4 0 0 0-4-4H6a4 4 0 0 0-4 4v1M9 11a4 4 0 1 0 0-8 4 4 0 0 0 0 8zM22 19v-1a4 4 0 0 0-3-3.9M16 3.1a4 4 0 0 1 0 7.8',
  gift: 'M20 12v9H4v-9M2 7h20v5H2zM12 7v14M12 7c-2-4-6-4-6-2s4 2 6 2c2 0 6 0 6-2s-4-2-6 2z',
  user: 'M20 21v-2a4 4 0 0 0-4-4H8a4 4 0 0 0-4 4v2M12 11a4 4 0 1 0 0-8 4 4 0 0 0 0 8z',
  building: 'M4 21V5l8-3 8 3v16M9 21v-4h6v4M8 8h2M14 8h2M8 12h2M14 12h2',
  admin: 'M12 2 4 5v6c0 5 3.4 9.4 8 11 4.6-1.6 8-6 8-11V5z M9 12l2 2 4-4',
  logout: 'M9 21H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h4M16 17l5-5-5-5M21 12H9',
  globe: 'M12 22a10 10 0 1 0 0-20 10 10 0 0 0 0 20zM2 12h20M12 2c3 3 4 6 4 10s-1 7-4 10c-3-3-4-6-4-10s1-7 4-10z',
  menu: 'M4 6h16M4 12h16M4 18h16',
  close: 'M6 6l12 12M18 6 6 18',
  check: 'M4 12l5 5L20 6',
  clock: 'M12 22a10 10 0 1 0 0-20 10 10 0 0 0 0 20zM12 6v6l4 2',
  shield: 'M12 2 4 5v6c0 5 3.4 9.4 8 11 4.6-1.6 8-6 8-11V5z',
  copy: 'M9 9h11v11H9zM5 15H4V4h11v1',
  arrow: 'M5 12h14m0 0-6-6m6 6-6 6',
};

export function Icon({ name, size = 20 }) {
  const d = ICONS[name] || ICONS.home;
  return (
    <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      <path d={d} />
    </svg>
  );
}

export function Logo({ small = false }) {
  return (
    <div className={`logo ${small ? 'small' : ''}`}>
      <span className="logo-flag" aria-hidden="true" />
      <span className="logo-text">
        <strong>FESTIVAL</strong>
        <em>REPUBLIC UK</em>
      </span>
    </div>
  );
}

export function Btn({ children, onClick, variant = 'primary', type = 'button', disabled, full, size = 'md', loading }) {
  return (
    <button
      type={type}
      className={`btn ${variant} ${size} ${full ? 'full' : ''}`}
      onClick={onClick}
      disabled={disabled || loading}
    >
      {loading ? <span className="btn-spinner" /> : null}
      {children}
    </button>
  );
}

export function Card({ title, subtitle, action, children, className = '', tone = '' }) {
  return (
    <section className={`card ${tone} ${className}`}>
      {title || action ? (
        <div className="card-head">
          <div>
            {title ? <h3>{title}</h3> : null}
            {subtitle ? <p className="muted small">{subtitle}</p> : null}
          </div>
          {action}
        </div>
      ) : null}
      {children}
    </section>
  );
}

export function Field({ label, hint, children, className = '' }) {
  return (
    <label className={`field ${className}`}>
      {label ? <span className="field-label">{label}</span> : null}
      {children}
      {hint ? <span className="field-hint">{hint}</span> : null}
    </label>
  );
}

export function Alert({ kind = 'info', children }) {
  if (!children) return null;
  return (
    <div className={`alert ${kind}`} role={kind === 'error' ? 'alert' : 'status'}>
      {children}
    </div>
  );
}

export function Pill({ status, children }) {
  const s = String(status || '').toLowerCase();
  const map = {
    pending: 'warn',
    successful: 'ok',
    approved: 'ok',
    completed: 'ok',
    completed_done: 'ok',
    success: 'ok',
    rejected: 'bad',
    failed: 'bad',
    active: 'info',
    matured: 'ok',
  };
  return <span className={`pill ${map[s] || 'neutral'}`}>{children || status}</span>;
}

export function Modal({ title, onClose, children, wide }) {
  useEffect(() => {
    const onKey = (e) => e.key === 'Escape' && onClose?.();
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [onClose]);
  return (
    <div className="modal-backdrop" onClick={onClose}>
      <div className={`modal ${wide ? 'wide' : ''}`} onClick={(e) => e.stopPropagation()} role="dialog" aria-modal="true">
        <div className="modal-head">
          <h3>{title}</h3>
          <button className="icon-btn" onClick={onClose} aria-label="Close">
            <Icon name="close" />
          </button>
        </div>
        <div className="modal-body">{children}</div>
      </div>
    </div>
  );
}

export function Stat({ label, value, sub, tone = '', icon }) {
  return (
    <div className={`stat ${tone}`}>
      {icon ? <span className="stat-icon"><Icon name={icon} size={20} /></span> : null}
      <div>
        <span className="stat-label">{label}</span>
        <strong className="stat-value">{value}</strong>
        {sub ? <span className="stat-sub">{sub}</span> : null}
      </div>
    </div>
  );
}

export function BalanceStrip({ user, t, onDeposit, onWithdraw }) {
  return (
    <div className="balance-strip">
      <div className="balance-item main">
        <span>{t('Capital balance', 'Salio la mtaji')}</span>
        <strong>{fmtTZS(user.balance)}</strong>
        <small>{t('Deposits & package capital', 'Deposit na mtaji wa package')}</small>
      </div>
      <div className="balance-item profit">
        <span>{t('Profit fund (withdrawable)', 'Mfuko wa faida (unaotolewa)')}</span>
        <strong>{fmtTZS(user.profit)}</strong>
        <small>{t('Only profit can be withdrawn', 'Kinachotolewa ni faida tu')}</small>
      </div>
      <div className="balance-actions">
        <Btn variant="gold" onClick={onDeposit}>{t('Deposit', 'Weka hela')}</Btn>
        <Btn variant="ghost" onClick={onWithdraw}>{t('Withdraw', 'Toa hela')}</Btn>
      </div>
    </div>
  );
}

export function ProgressBar({ value, max, label }) {
  const pct = max > 0 ? Math.min(100, Math.round((value / max) * 100)) : 0;
  return (
    <div className="progress-wrap">
      {label ? <span className="progress-label">{label}</span> : null}
      <div className="progress"><div className="progress-fill" style={{ width: `${pct}%` }} /></div>
      <span className="progress-pct">{pct}%</span>
    </div>
  );
}

export function Loading({ label }) {
  return (
    <div className="loading">
      <span className="spinner" />
      <span>{label}</span>
    </div>
  );
}

export function Empty({ children }) {
  return <div className="empty">{children}</div>;
}

export function money(n) {
  return fmtTZS(n);
}

export function num(n) {
  return fmtNum(n);
}
