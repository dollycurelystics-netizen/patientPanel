import i18n from 'i18next';
import { initReactI18next } from 'react-i18next';
import LanguageDetector from 'i18next-browser-languagedetector';

import en from './translations/en.json';
import hi from './translations/hi.json';
import te from './translations/te.json';
import ta from './translations/ta.json';
import bn from './translations/bn.json';
import mr from './translations/mr.json';
import kn from './translations/kn.json';
import gu from './translations/gu.json';
import ml from './translations/ml.json';
import pa from './translations/pa.json';

const resources = {
  en: { translation: en },
  hi: { translation: hi },
  te: { translation: te },
  ta: { translation: ta },
  bn: { translation: bn },
  mr: { translation: mr },
  kn: { translation: kn },
  gu: { translation: gu },
  ml: { translation: ml },
  pa: { translation: pa }
};

i18n
  .use(LanguageDetector)
  .use(initReactI18next)
  .init({
    resources,
    fallbackLng: 'en',
    interpolation: {
      escapeValue: false, // react already safes from xss
    },
    detection: {
      order: ['localStorage', 'navigator'],
      caches: ['localStorage'],
    }
  });

export default i18n;
