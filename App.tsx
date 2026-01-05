// App.js (Complete & Fixed)
import 'react-native-get-random-values';

import React, { useEffect, useState } from 'react';
import { NavigationContainer } from '@react-navigation/native';
import { SafeAreaProvider } from 'react-native-safe-area-context';
import { StatusBar, LogBox } from 'react-native';
import { GestureHandlerRootView } from 'react-native-gesture-handler';

// Redux
import { Provider } from 'react-redux';
import { store } from './src/redux/store/store';

// Context Providers
import { AuthProvider } from './src/context/AuthContext';
import { SocketProvider } from './src/context/SocketContext';
import { CallProvider } from './src/context/CallContext';

// Navigation
import AppNavigator from './src/navigation/AppNavigator';

// Services
import Database from './src/database/db';
import NetworkService from './src/services/network';
import AppStateManager from './src/services/appStateManager';

// UI / Utils
import IncomingCallOverlay from './src/screens/call/IncomingCallOverlay';
import { SnackbarProvider } from './src/utils/SnackbarProvider';
import { ColorSchemeProvider } from './src/hooks/useColorScheme';

// Ignore specific warnings
LogBox.ignoreLogs([
  'Require cycle:',
  'Non-serializable values were found in the navigation state',
]);

const App = () => {
  const [isInitialized, setIsInitialized] = useState(false);

  useEffect(() => {
    try {
      console.log('🚀 Initializing App...');

      /* =======================
         DATABASE (Nitro SQLite)
      ======================= */
      Database.open();
      console.log('✅ Database opened');

      // Optional: quick sanity check
      const res = Database.execute(
        `SELECT name FROM sqlite_master WHERE type='table'`,
      );
      console.log(
        '📦 Tables:',
        res.rows.map(t => t.name),
      );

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
    }

    return () => {
      // Cleanup (optional but safe)
      console.log('🧹 Cleaning up services...');
      NetworkService.cleanup();
      AppStateManager.cleanup();
      // Database.close(); // Optional for Nitro SQLite
    };
  }, []);

  // Optional splash handling
  // if (!isInitialized) {
  //   return null;
  // }

  return (
    <GestureHandlerRootView style={{ flex: 1 }}>
      <SafeAreaProvider style={{ flex: 1 }}>
        <StatusBar
          barStyle="dark-content"
          backgroundColor="#FFFFFF"
          translucent={false}
        />

        <Provider store={store}>
          <AuthProvider>
            <SocketProvider>
              <CallProvider>
                <NavigationContainer>
                  <ColorSchemeProvider>
                    <SnackbarProvider>
                      <AppNavigator />
                      <IncomingCallOverlay />
                    </SnackbarProvider>
                  </ColorSchemeProvider>
                </NavigationContainer>
              </CallProvider>
            </SocketProvider>
          </AuthProvider>
        </Provider>
      </SafeAreaProvider>
    </GestureHandlerRootView>
  );
};

export default App;
