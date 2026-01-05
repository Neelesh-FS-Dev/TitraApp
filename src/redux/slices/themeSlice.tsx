import { createSlice, PayloadAction } from '@reduxjs/toolkit';
import { Appearance } from 'react-native';
import { storage, THEME_KEY } from '../../utils/storage';

type ThemeState = {
  theme: 'light' | 'dark';
  isSystemTheme: boolean;
};

const getSystemColorScheme = () => Appearance.getColorScheme() ?? 'light';
const initialSystemTheme = getSystemColorScheme();

const initialState: ThemeState = {
  theme: initialSystemTheme,
  isSystemTheme: false,
};

const themeSlice = createSlice({
  name: 'theme',
  initialState,
  reducers: {
    setTheme: (state, action: PayloadAction<'light' | 'dark'>) => {
      state.theme = action.payload;
      state.isSystemTheme = false;

      storage.setItem(
        THEME_KEY,
        JSON.stringify({ mode: action.payload, system: false }),
      );
    },
    useSystemTheme: state => {
      const systemTheme = getSystemColorScheme();
      state.theme = systemTheme;
      state.isSystemTheme = true;
      storage.setItem(
        THEME_KEY,
        JSON.stringify({ mode: systemTheme, system: true }),
      );
    },
    restoreTheme: (
      state,
      action: PayloadAction<{ mode: 'light' | 'dark'; system: boolean }>,
    ) => {
      state.theme = action.payload.system
        ? getSystemColorScheme()
        : action.payload.mode;
      state.isSystemTheme = action.payload.system;
    },
  },
});

export const { setTheme, useSystemTheme, restoreTheme } = themeSlice.actions;
export default themeSlice.reducer;
