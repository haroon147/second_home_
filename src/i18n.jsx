import { createContext, useCallback, useContext, useEffect, useMemo, useState } from 'react';
import { strings } from './data/strings';

const LangContext = createContext(null);
const STORAGE_KEY = 'secondhome-lang';

function readStoredLang() {
  try {
    const v = localStorage.getItem(STORAGE_KEY);
    return v === 'ur' ? 'ur' : 'en';
  } catch {
    return 'en';
  }
}

export function LangProvider({ children }) {
  const [lang, setLang] = useState(readStoredLang);

  useEffect(() => {
    document.documentElement.lang = lang;
    document.documentElement.dir = lang === 'ur' ? 'rtl' : 'ltr';
    try {
      localStorage.setItem(STORAGE_KEY, lang);
    } catch {
      /* storage unavailable — language still works for this visit */
    }
  }, [lang]);

  /** t('home.title') → interface string in the current language. Supports {placeholders}. */
  const t = useCallback(
    (key, vars) => {
      const entry = key.split('.').reduce((o, k) => (o ? o[k] : undefined), strings);
      let text = entry ? entry[lang] ?? entry.en : key;
      if (vars) for (const [k, v] of Object.entries(vars)) text = text.replaceAll(`{${k}}`, v);
      return text;
    },
    [lang]
  );

  /** L({en, ur}) → pick the current language from a bilingual content object. */
  const L = useCallback((obj) => (obj == null ? '' : typeof obj === 'string' ? obj : obj[lang] ?? obj.en), [lang]);

  const value = useMemo(
    () => ({ lang, setLang, t, L, toggle: () => setLang((l) => (l === 'en' ? 'ur' : 'en')) }),
    [lang, t, L]
  );

  return <LangContext.Provider value={value}>{children}</LangContext.Provider>;
}

export const useLang = () => useContext(LangContext);

export function usePageTitle(title) {
  useEffect(() => {
    document.title = title ? `${title} | Second Home Lahore` : 'Second Home Autism Center | Speech, ABA & Occupational Therapy, Lahore';
  }, [title]);
}
