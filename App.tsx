import 'react-native-get-random-values';
import React, { useEffect, useState, useMemo } from 'react';
import { StatusBar, LogBox, AppState, Platform } from 'react-native';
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
import socketServices from './src/services/socketService';

// Navigation & Database
import NavigationService from '@src/navigation/NavigationService';
import { storage, Notification_KEY } from './src/utils/storage';
import notifee, { EventType } from '@notifee/react-native';
import RNNotificationCall from 'react-native-full-screen-notification-incoming-call';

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
          <CallProvider>
            <NavigationContainer 
              theme={theme}
              ref={navigatorRef => {
                NavigationService.setTopLevelNavigator(navigatorRef);
              }}
            >
              <SnackbarProvider>
                {children}
                {/* Optional UI overlay for in-app calls */}
                <IncomingCallOverlay />
              </SnackbarProvider>
            </NavigationContainer>
          </CallProvider>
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
  const [databaseReady, setDatabaseReady] = useState(false);
  const { colorScheme } = useColorScheme();

  /* -------------------- CORE INIT -------------------- */
  useEffect(() => {
    const init = async () => {
      try {
        // Initialize network monitoring
        NetworkService.initialize();
        AppStateManager.initialize();

        console.log('✅ Network and AppState services initialized');
        
        // Initialize database FIRST
        console.log('📊 Initializing database...');
        await Database.initDB(); // This is the key fix
        const db = await Database.getDB();
        await Database.createTables(db);
        await Database.createIndexes(db);
        
        setDatabaseReady(true);
        console.log('✅ Database initialized successfully');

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

  /* -------------------- SOCKET MANAGEMENT -------------------- */
  useEffect(() => {
    // Only initialize socket after database is ready
    if (!databaseReady) return;

    console.log('🚀 Database ready, initializing socket...');
    
    const initializeSocket = async () => {
      try {
        await socketServices.initializeSocket();
        console.log('✅ Socket initialized successfully');
      } catch (error) {
        console.error('❌ Failed to initialize socket:', error);
      }
    };

    initializeSocket();

    return () => {
      console.log('🔄 App closing, cleaning up socket...');
      socketServices.destroy();
    };
  }, [databaseReady]);

  /* -------------------- APP STATE & SOCKET RECONNECTION -------------------- */
  useEffect(() => {
    // Only set up app state listener after database is ready
    if (!databaseReady) return;

    const handleAppStateChange = async (nextAppState) => {
      console.log('📱 App state changed:', nextAppState);
      
      if (nextAppState === 'active') {
        // App came to foreground - ensure socket is connected
        const isConnected = socketServices.isConnected();
        console.log('📊 Socket connected status on resume:', isConnected);
        
        if (!isConnected) {
          console.log('🔌 Reconnecting socket as app came to foreground...');
          try {
            await socketServices.initializeSocket();
          } catch (error) {
            console.error('❌ Failed to reconnect socket:', error);
          }
        }
      } else if (nextAppState === 'background') {
        console.log('📱 App went to background - keeping socket alive for notifications');
      } else if (nextAppState === 'inactive') {
        console.log('📱 App became inactive');
      }
    };

    const subscription = AppState.addEventListener('change', handleAppStateChange);

    return () => {
      subscription.remove();
    };
  }, [databaseReady]);

  // ... rest of your App.js code remains the same ...

  if (!bootstrapped || !databaseReady) {
    return <LoadingScreen message="Initializing services and database..." />;
  }

  return (
    <GestureHandlerRootView style={{ flex: 1 }}>
      <SafeAreaProvider>
        <ColorSchemeProvider>
          <StatusBar 
            translucent 
            backgroundColor="transparent" 
            barStyle={colorScheme === 'dark' ? 'light-content' : 'dark-content'}
          />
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