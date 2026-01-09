// context/SocketContext.js (simplified version)

import React, {
  createContext,
  useContext,
  useState,
  useCallback,
  useEffect,
} from 'react';
import WSService from '../api/websocket';

const SocketContext = createContext();

export const SocketProvider = ({ children }) => {
  const [isConnected, setIsConnected] = useState(false);
  const [lastMessage, setLastMessage] = useState(null);

  // Emit event through WebSocket
  const emitEvent = useCallback((event, data) => {
    WSService.emit(event, data);
  }, []);

  // Listen for WebSocket messages
  useEffect(() => {
    const handleMessage = data => {
      setLastMessage({
        type: data.event,
        data: data.payload,
      });
    };

    WSService.on('message', handleMessage);
    WSService.on('connect', () => setIsConnected(true));
    WSService.on('disconnect', () => setIsConnected(false));

    return () => {
      WSService.off('message', handleMessage);
      WSService.off('connect');
      WSService.off('disconnect');
    };
  }, []);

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

export const useSocket = () => useContext(SocketContext);
