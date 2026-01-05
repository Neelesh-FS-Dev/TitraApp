import { useTheme } from '@react-navigation/native';

/**
 * @returns {import('../theme/Theme').CustomTheme}
 */
const useCustomTheme = () => {
  return useTheme();
};

export default useCustomTheme;
