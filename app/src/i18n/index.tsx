// The chosen language for the whole app. Screens: const { t, locale } = useLanguage().
import AsyncStorage from '@react-native-async-storage/async-storage';
import { createContext, useContext, useEffect, useMemo, useState, type ReactNode } from 'react';

import { languages, locales, translator, type Language, type Translate } from './strings';

export { languageNames, languages, type Language, type TextKey, type Translate } from './strings';

const STORAGE_KEY = 'verda.language';
let current: Translate = translator('en');
/** For code outside React, such as error messages. Uses the language chosen at that moment. */
export const translate: Translate = (key, params) => current(key, params);

type LanguageState = { language: Language; locale: string; t: Translate; setLanguage: (language: Language) => void };
const Context = createContext<LanguageState | null>(null);

export function LanguageProvider({ children }: { children: ReactNode }) {
  const [language, setState] = useState<Language | null>(null);

  // English until the person chooses; the choice is kept on the phone.
  useEffect(() => {
    AsyncStorage.getItem(STORAGE_KEY)
      .then((saved) => languages.find((item) => item === saved) ?? 'en', () => 'en' as const)
      .then((saved) => { current = translator(saved); setState(saved); });
  }, []);

  const value = useMemo<LanguageState | null>(() => language && {
    language, locale: locales[language], t: translator(language),
    setLanguage: (next) => {
      current = translator(next);
      setState(next);
      AsyncStorage.setItem(STORAGE_KEY, next).catch(() => undefined);
    },
  }, [language]);

  if (!value) return null; // a moment at start, while the saved choice is read
  return <Context.Provider value={value}>{children}</Context.Provider>;
}

export function useLanguage() {
  const value = useContext(Context);
  if (!value) throw new Error('useLanguage must be used inside LanguageProvider');
  return value;
}
