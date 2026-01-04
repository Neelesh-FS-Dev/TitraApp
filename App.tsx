// App.js (Complete)
import 'react-native-get-random-values';

import React, { useEffect, useState } from 'react';
import { NavigationContainer } from '@react-navigation/native';
import { SafeAreaProvider } from 'react-native-safe-area-context';
import { StatusBar, LogBox } from 'react-native';
import { GestureHandlerRootView } from 'react-native-gesture-handler';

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
import IncomingCallOverlay from './src/screens/call/IncomingCallOverlay';

// Ignore specific warnings
LogBox.ignoreLogs([
  'Require cycle:',
  'Non-serializable values were found in the navigation state',
]);

const App = () => {
  const [isInitialized, setIsInitialized] = useState(false);
  useEffect(() => {
    const initializeApp = async () => {
      try {
        console.log('Initializing database...');
        await Database.open();
        console.log('Database initialized successfully');

        // Test database connection
        const test = await Database.executeQuery(
          'SELECT name FROM sqlite_master WHERE type="table"',
        );
        console.log('Database tables:', test.rows);
      } catch (error) {
        console.error('Database initialization failed:', error);
      }
    };

    initializeApp();
  }, []);
  // In App.tsx, update the cleanup:
  useEffect(() => {
    const initializeApp = async () => {
      try {
        console.log('Initializing app...');

        // Initialize database
        await Database.open();
        console.log('Database initialized');

        // Initialize network monitoring
        await NetworkService.initialize();
        console.log('Network service initialized');

        // Initialize app state manager
        AppStateManager.initialize();
        console.log('App state manager initialized');

        setIsInitialized(true);
        console.log('App initialization complete');
      } catch (error) {
        console.error('Failed to initialize app:', error);
      }
    };

    initializeApp();

    return () => {
      // Cleanup
      Database.close();
      NetworkService.cleanup();
      AppStateManager.cleanup();
    };
  }, []);

  // if (!isInitialized) {
  //   // You can show a splash screen here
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
        <AuthProvider>
          <SocketProvider>
            <CallProvider>
              <NavigationContainer>
                <AppNavigator />
              </NavigationContainer>
              <IncomingCallOverlay />
            </CallProvider>
          </SocketProvider>
        </AuthProvider>
      </SafeAreaProvider>
    </GestureHandlerRootView>
  );
};

export default App;
