import { I18nManager } from 'react-native';

const RTL_LANGS = ['ar', 'he', 'fa', 'ur'];

const useIsRTL = () => {
  const isRTL = I18nManager.isRTL;

  const t = key => key; // safe fallback

  return { isRTL, t };
};

export default useIsRTL;
