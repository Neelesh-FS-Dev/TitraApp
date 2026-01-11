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
import ConnectionMonitor from './src/components/ConnectionMonitor';

// 🔔 Notifications (NOTIFEE BASED)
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
                  {/* Optional UI overlay for in-app calls */}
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
      try {
        NetworkService.initialize();
        AppStateManager.initialize();

        const db = await Database.initDB();
        await Database.createTables(db);
        await Database.createIndexes(db);

        console.log('✅ Core systems online');
      } catch (e) {
        console.error('❌ Critical Boot Error:', e);
      } finally {
        setBootstrapped(true);
      }
    };

    init();

    return () => {
      NetworkService.cleanup();
      AppStateManager.cleanup();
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
            <ConnectionMonitor />

            <AppNavigator />
          </AppProviders>
        </ColorSchemeProvider>
      </SafeAreaProvider>
    </GestureHandlerRootView>
  );
};

export default App;
