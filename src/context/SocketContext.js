import React, {
  createContext,
  useContext,
  useEffect,
  useState,
  useCallback,
} from 'react';
import WSService from '../api/websocket';

const SocketContext = createContext(null);

export const SocketProvider = ({ children }) => {
  const [isConnected, setIsConnected] = useState(false);
  const [lastMessage, setLastMessage] = useState(null);

  const handleConnect = useCallback(() => {
    setIsConnected(true);
  }, []);

  const handleDisconnect = useCallback(() => {
    setIsConnected(false);
  }, []);

  const handleSocketEvent = useCallback((event, data) => {
    console.log('📥 Socket event:', event, data);

    setLastMessage({
      type: event,
      data,
      timestamp: Date.now(),
    });
  }, []);

  const emitEvent = useCallback((event, data) => {
    console.log(`📤 emitEvent(${event})`, data);
    WSService.emit(event, data);
  }, []);

  useEffect(() => {
    let socket;

    (async () => {
      socket = await WSService.connect();
      if (!socket) return;

      socket.on('connect', handleConnect);
      socket.on('disconnect', handleDisconnect);

      [
        'receiveMessage',
        'messageStatusUpdated',
        'deleteMessages',
        'allMessageSeen',
        'updateReaction',
        'typing',
        'userOnline',
        'userOffline',
        'friendOnline',
      ].forEach(event => {
        socket.on(event, data => handleSocketEvent(event, data));
      });
    })();

    return () => {
      if (!socket) return;
      socket.removeAllListeners();
    };
  }, [handleConnect, handleDisconnect, handleSocketEvent]);

  return (
    <SocketContext.Provider
      value={{
        emitEvent,
        lastMessage,
        isConnected,
      }}
    >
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
