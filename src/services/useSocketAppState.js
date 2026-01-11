import { AppState, AppStateStatus } from 'react-native';
import { useEffect, useRef } from 'react';
import socketServices from './socketService';

const useSocketAppState = () => {
  const appState = useRef < AppStateStatus > AppState.currentState;

  useEffect(() => {
    const subscription = AppState.addEventListener('change', nextState => {
      if (
        appState.current.match(/inactive|background/) &&
        nextState === 'active'
      ) {
        console.log('📲 App foregrounded');

        if (!socketServices.isConnected()) {
          socketServices.forceReconnect();
        }
      }

      appState.current = nextState;
    });

    return () => subscription.remove();
  }, []);
};

export default useSocketAppState;
