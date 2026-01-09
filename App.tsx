// App.js (Complete + Redux Persist)
import 'react-native-get-random-values';

import React, { useEffect, useState } from 'react';
import { NavigationContainer } from '@react-navigation/native';
import { SafeAreaProvider } from 'react-native-safe-area-context';
import { StatusBar, LogBox } from 'react-native';
import { GestureHandlerRootView } from 'react-native-gesture-handler';

// Redux
import { Provider } from 'react-redux';
import { PersistGate } from 'redux-persist/integration/react';
import { store, persistor } from './src/redux/store/store';

// Context Providers
import { AuthProvider } from './src/context/AuthContext';
import { SocketProvider } from './src/context/SocketContext';
import { CallProvider } from './src/context/CallContext';

// Navigation
import AppNavigator from './src/navigation/AppNavigator';

// Database
import * as Database from './src/database/db'; // Updated import

// Services
import NetworkService from './src/services/network';
import AppStateManager from './src/services/appStateManager';

// UI / Utils
import IncomingCallOverlay from './src/screens/call/IncomingCallOverlay';
import { SnackbarProvider } from './src/utils/SnackbarProvider';
import {
  ColorSchemeProvider,
  useColorScheme,
} from './src/hooks/useColorScheme';
import { lightTheme, darkTheme } from './src/theme/Theme';
import LoadingScreen from './src/components/LoadingScreen';

// Components

// Ignore specific warnings
LogBox.ignoreLogs([
  'Require cycle:',
  'Non-serializable values were found in the navigation state',
]);

const App = () => {
  const [isInitialized, setIsInitialized] = useState(false);
  const { colorScheme } = useColorScheme();
  const theme = colorScheme === 'dark' ? darkTheme : lightTheme;
  const [initializationError, setInitializationError] = useState(null);

  useEffect(() => {
    initializeApp();

    return () => {
      cleanupApp();
    };
  }, []);

  const initializeApp = async () => {
    try {
      console.log('🚀 Initializing App...');

      /* =======================
    DATABASE (Nitro SQLite)
    ======================= */
      console.log('📦 Initializing database...');
      const db = await Database.initDB();
      console.log('✅ Database initialized');

      // Create tables if they don't exist
      await Database.createTables(db);
      console.log('✅ Database tables verified/created');

      // Create indexes for better performance
      await Database.createIndexes(db);
      console.log('✅ Database indexes created');

      // Verify database connection - FIXED VERSION
      try {
        const results = await db.execute(
          `SELECT name FROM sqlite_master WHERE type='table' AND name NOT LIKE 'sqlite_%'`,
        );

        // Correct way to access Nitro SQLite results
        const rows = results[0]?.rows ?? [];
        const tableNames = [];
        for (let i = 0; i < rows.length; i++) {
          tableNames.push(rows.item(i).name);
        }

        console.log('📦 Database tables:', tableNames);
      } catch (dbError) {
        console.log(
          '⚠️ Could not list tables (expected on first run):',
          dbError,
        );
      }

      /* =======================
    NETWORK MONITOR
    ======================= */
      NetworkService.initialize();
      console.log('✅ Network service initialized');

      /* =======================
    APP STATE MANAGER
    ======================= */
      AppStateManager.initialize();
      console.log('✅ AppState manager initialized');

      setIsInitialized(true);
      console.log('🎉 App initialization complete');
    } catch (error) {
      console.error('❌ App initialization failed:', error);
      setInitializationError(error.message || 'Failed to initialize app');

      // Even if initialization fails partially, try to let the app run
      setTimeout(() => {
        setIsInitialized(true);
      }, 2000);
    }
  };

  const cleanupApp = () => {
    console.log('🧹 Cleaning up services...');
    NetworkService.cleanup();
    AppStateManager.cleanup();

    // Optionally close database on app close
    // Database.closeDB().catch(console.error);
  };

  return (
    <GestureHandlerRootView style={{ flex: 1 }}>
      <SafeAreaProvider style={{ flex: 1 }}>
        <StatusBar
          barStyle="dark-content"
          backgroundColor="#FFFFFF"
          translucent={false}
        />

        <Provider store={store}>
          <PersistGate
            loading={<LoadingScreen message="Loading app state..." />}
            persistor={persistor}
            onBeforeLift={() =>
              console.log('🔄 Redux Persist loading complete')
            }
          >
            <AuthProvider>
              <SocketProvider>
                <CallProvider>
                  <ColorSchemeProvider>
                    <NavigationContainer theme={theme}>
                      <SnackbarProvider>
                        <AppNavigator />
                        <IncomingCallOverlay />
                      </SnackbarProvider>
                    </NavigationContainer>
                  </ColorSchemeProvider>
                </CallProvider>
              </SocketProvider>
            </AuthProvider>
          </PersistGate>
        </Provider>
      </SafeAreaProvider>
    </GestureHandlerRootView>
  );
};

export default App;
