import 'react-native-get-random-values';
import React, { useEffect, useState, useMemo } from 'react';
import { StatusBar, LogBox } from 'react-native';
import { GestureHandlerRootView } from 'react-native-gesture-handler';
import { SafeAreaProvider } from 'react-native-safe-area-context';
import { NavigationContainer } from '@react-navigation/native';
import messaging from '@react-native-firebase/messaging';

// State & Data
import { Provider as ReduxProvider } from 'react-redux';
import { PersistGate } from 'redux-persist/integration/react';
import { store, persistor } from './src/redux/store/store';
import * as Database from './src/database/db';

// Contexts
import { AuthProvider } from './src/context/AuthContext';
import { SocketProvider } from './src/context/SocketContext';
import { CallProvider } from './src/context/CallContext';
import {
  ColorSchemeProvider,
  useColorScheme,
} from './src/hooks/useColorScheme';
import { SnackbarProvider } from './src/utils/SnackbarProvider';

// Infrastructure
import AppNavigator from './src/navigation/AppNavigator';
import NetworkService from './src/services/network';
import AppStateManager from './src/services/appStateManager';
import LoadingScreen from './src/components/LoadingScreen';
import IncomingCallOverlay from './src/screens/call/IncomingCallOverlay';
import { lightTheme, darkTheme } from './src/theme/Theme';

// Notifications
import {
  onMessageReceived,
  showAndroidIncomingCallNotification,
  registerIncomingCallListeners,
} from './src/fcm/Notifications';

LogBox.ignoreLogs([
  'Require cycle:',
  'Non-serializable values were found in the navigation state',
]);

/* -------------------------------------------------------------------------- */
/*                               PROVIDERS                                    */
/* -------------------------------------------------------------------------- */

const AppProviders = ({ children }) => {
  const { colorScheme } = useColorScheme();

  const theme = useMemo(
    () => (colorScheme === 'dark' ? darkTheme : lightTheme),
    [colorScheme],
  );

  return (
    <ReduxProvider store={store}>
      <PersistGate
        loading={<LoadingScreen message="Restoring session..." />}
        persistor={persistor}
      >
        <AuthProvider>
          <SocketProvider>
            <CallProvider>
              <NavigationContainer theme={theme}>
                <SnackbarProvider>
                  {children}
                  <IncomingCallOverlay />
                </SnackbarProvider>
              </NavigationContainer>
            </CallProvider>
          </SocketProvider>
        </AuthProvider>
      </PersistGate>
    </ReduxProvider>
  );
};

/* -------------------------------------------------------------------------- */
/*                                   APP                                      */
/* -------------------------------------------------------------------------- */

const App = () => {
  const [bootstrapped, setBootstrapped] = useState(false);

  /* -------------------- CORE INIT -------------------- */
  useEffect(() => {
    const init = async () => {
      console.log('🚀 App bootstrap started');

      try {
        NetworkService.initialize();
        console.log('🌐 NetworkService initialized');

        AppStateManager.initialize();
        console.log('📱 AppStateManager initialized');

        const db = await Database.initDB();
        await Database.createTables(db);

        // Only call createIndexes if it exists
        if (typeof Database.createIndexes === 'function') {
          await Database.createIndexes(db);
          console.log('📇 Database indexes created');
        }

        console.log('💾 Database ready');
      } catch (e) {
        console.error('❌ Critical Boot Error:', e);
      } finally {
        console.log('✅ App bootstrap complete');
        setBootstrapped(true);
      }
    };

    init();

    return () => {
      console.log('🧹 App cleanup');
      NetworkService.cleanup();
      AppStateManager.cleanup();
      // Close database connection on unmount
      Database.closeDB().catch(err =>
        console.error('Error closing database:', err),
      );
    };
  }, []);

  /* -------------------- FOREGROUND FCM -------------------- */
  useEffect(() => {
    const unsubscribe = messaging().onMessage(async remoteMessage => {
      if (!remoteMessage?.data) return;

      const data =
        typeof remoteMessage.data === 'string'
          ? JSON.parse(remoteMessage.data)
          : remoteMessage.data;

      if (data.notificationType === 'call') {
        await showAndroidIncomingCallNotification(data);
      } else {
        await onMessageReceived(remoteMessage);
      }
    });

    return unsubscribe;
  }, []);

  /* -------------------- NOTIFEE ANSWER / DECLINE -------------------- */
  useEffect(() => {
    const unsubscribe = registerIncomingCallListeners();
    return () => unsubscribe();
  }, []);

  if (!bootstrapped) {
    return <LoadingScreen message="Initializing services..." />;
  }

  return (
    <GestureHandlerRootView style={{ flex: 1 }}>
      <SafeAreaProvider>
        <ColorSchemeProvider>
          <StatusBar translucent backgroundColor="transparent" />
          <AppProviders>
            <AppNavigator />
          </AppProviders>
        </ColorSchemeProvider>
      </SafeAreaProvider>
    </GestureHandlerRootView>
  );
};

export default App;
