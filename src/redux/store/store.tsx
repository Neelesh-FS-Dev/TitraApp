import { configureStore, combineReducers } from '@reduxjs/toolkit';
import { persistReducer, persistStore } from 'redux-persist';
import AsyncStorage from '@react-native-async-storage/async-storage';

import themeReducer from '../slices/themeSlice';
import authReducer from '../slices/authSlice';
import contactReducer from '../slices/contactSlice';

// 🔹 Combine reducers
const rootReducer = combineReducers({
  theme: themeReducer,
  auth: authReducer,
  contact: contactReducer,
});

// 🔹 Persist config
const persistConfig = {
  key: 'root',
  storage: AsyncStorage,
  whitelist: ['theme', 'auth'],
  // blacklist: ['contact'], // use if you DON'T want to persist something
};

// 🔹 Persisted reducer
const persistedReducer = persistReducer(persistConfig, rootReducer);

// 🔹 Store
export const store = configureStore({
  reducer: persistedReducer,
  middleware: getDefaultMiddleware =>
    getDefaultMiddleware({
      serializableCheck: false, // 👈 required for redux-persist
    }),
});

// 🔹 Persistor
export const persistor = persistStore(store);

// 🔹 Types
export type RootState = ReturnType<typeof store.getState>;
export type AppDispatch = typeof store.dispatch;
