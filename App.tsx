import 'react-native-get-random-values';
import React, { useEffect, useState, useMemo } from 'react';
import { StatusBar, LogBox, View } from 'react-native';
import { GestureHandlerRootView } from 'react-native-gesture-handler';
import { SafeAreaProvider } from 'react-native-safe-area-context';
import { NavigationContainer } from '@react-navigation/native';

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

LogBox.ignoreLogs([
  'Require cycle:',
  'Non-serializable values were found in the navigation state',
]);

/**
 * 1. COMPONENT COMPOSITION
 * We separate the Providers into a wrapper to keep App.js clean
 * and prevent unnecessary re-renders of the entire tree.
 */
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

const App = () => {
  const [bootstrapped, setBootstrapped] = useState(false);

  useEffect(() => {
    const init = async () => {
      try {
        // Parallel initialization of non-dependent services
        NetworkService.initialize();
        AppStateManager.initialize();

        // Sequential DB Setup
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

  if (!bootstrapped) {
    return <LoadingScreen message="Initializing services..." />;
  }

  return (
    <GestureHandlerRootView style={{ flex: 1 }}>
      <SafeAreaProvider>
        <ColorSchemeProvider>
          <StatusBar
            barStyle="dark-content"
            backgroundColor="transparent"
            translucent
          />
          <AppProviders>
            <AppNavigator />
          </AppProviders>
        </ColorSchemeProvider>
      </SafeAreaProvider>
    </GestureHandlerRootView>
  );
};

export default App;
