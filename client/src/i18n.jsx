import { createContext, useContext, useState, useEffect, useCallback } from 'react';
import { api } from './api.js';

const LangCtx = createContext({ lang: 'sw', setLang: () => {}, t: (en, sw) => sw });

export function LangProvider({ children }) {
  const [lang, setLangState] = useState(() => {
    try {
      return localStorage.getItem('fruk_lang') || 'sw';
    } catch {
      return 'sw';
    }
  });
  const setLang = (l) => {
    setLangState(l);
    try {
      localStorage.setItem('fruk_lang', l);
    } catch {
      /* ignore */
    }
  };
  const t = useCallback((en, sw) => (lang === 'en' ? en : sw), [lang]);
  useEffect(() => {
    document.documentElement.lang = lang === 'en' ? 'en' : 'sw';
  }, [lang]);
  return <LangCtx.Provider value={{ lang, setLang, t }}>{children}</LangCtx.Provider>;
}

export const useLang = () => useContext(LangCtx);

export function LangSwitch({ compact = false }) {
  const { lang, setLang } = useLang();
  return (
    <div className={`lang-switch ${compact ? 'compact' : ''}`} role="group" aria-label="Language">
      <button
        type="button"
        className={lang === 'sw' ? 'active' : ''}
        onClick={() => setLang('sw')}
        aria-pressed={lang === 'sw'}
      >
        SW
      </button>
      <button
        type="button"
        className={lang === 'en' ? 'active' : ''}
        onClick={() => setLang('en')}
        aria-pressed={lang === 'en'}
      >
        EN
      </button>
    </div>
  );
}
