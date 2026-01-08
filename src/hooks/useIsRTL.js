import { useTranslation } from 'react-i18next';

const RTL_LANGS = ['ar', 'he', 'fa', 'ur'];

const useIsRTL = () => {
  const { i18n, t } = useTranslation();
  const lang = i18n.language || 'en';
  const isRTL = RTL_LANGS.includes(lang.split('-')[0]);

  return { isRTL, t };
};

export default useIsRTL;
