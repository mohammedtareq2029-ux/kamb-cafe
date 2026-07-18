import { createContext, useContext, useState, useEffect } from 'react';

export type Lang = 'ar' | 'en';

interface LanguageContextValue {
  lang: Lang;
  isEn: boolean;
  toggleLang: () => void;
}

const LanguageContext = createContext<LanguageContextValue>({
  lang: 'ar',
  isEn: false,
  toggleLang: () => {},
});

export function LanguageProvider({ children }: { children: React.ReactNode }) {
  const [lang, setLang] = useState<Lang>(() => {
    try { return (localStorage.getItem('kamb_lang') as Lang) ?? 'ar'; }
    catch { return 'ar'; }
  });

  const toggleLang = () => setLang(prev => (prev === 'ar' ? 'en' : 'ar'));

  useEffect(() => {
    try { localStorage.setItem('kamb_lang', lang); } catch { /* private browsing */ }
    // Sync the <html> element so browser chrome, scrollbars, form controls,
    // and CSS [dir] selectors all respond correctly to language changes.
    const root = document.documentElement;
    root.dir  = lang === 'en' ? 'ltr' : 'rtl';
    root.lang = lang;
  }, [lang]);

  return (
    <LanguageContext.Provider value={{ lang, isEn: lang === 'en', toggleLang }}>
      {children}
    </LanguageContext.Provider>
  );
}

export function useLanguage() {
  return useContext(LanguageContext);
}
