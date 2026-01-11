import React, {
  createContext,
  useContext,
  useEffect,
  useState,
  useCallback,
} from 'react';
import WSService from '../api/websocket';
import { useSelector } from 'react-redux';
const SocketContext = createContext(null);

export const SocketProvider = ({ children }) => {
  const [isConnected, setIsConnected] = useState(false);
  const { user, token } = useSelector(state => state.auth);

  useEffect(() => {
    if (user && token) {
      WSService.setRegisterPayload({
        userId: user._id,
        fcmToken: '',
        existingUser: user,
      });

      WSService.connect();
    }
  }, [user?._id, token]);

  useEffect(() => {
    console.log('🧠 SocketProvider mounted');

    const handleConnect = () => {
      console.log('🟢 SocketProvider received CONNECT');
      setIsConnected(true);
    };

    const handleDisconnect = reason => {
      console.log('🔴 SocketProvider received DISCONNECT:', reason);
      setIsConnected(false);
    };

    WSService.on('connect', handleConnect);
    WSService.on('disconnect', handleDisconnect);

    setIsConnected(WSService.isConnected());

    return () => {
      console.log('🧠 SocketProvider unmounted');
      WSService.off('connect');
      WSService.off('disconnect');
    };
  }, []);

  const emitEvent = useCallback((event, data) => {
    console.log('📡 SocketProvider.emitEvent()', event);
    WSService.emit(event, data);
  }, []);

  return (
    <SocketContext.Provider value={{ emitEvent, isConnected }}>
      {children}
    </SocketContext.Provider>
  );
};

export const useSocket = () => {
  const ctx = useContext(SocketContext);
  if (!ctx) {
    throw new Error('useSocket must be used within SocketProvider');
  }
  return ctx;
};
