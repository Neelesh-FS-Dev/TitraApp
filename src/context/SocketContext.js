// context/SocketContext.js - Add debug info
import React, {
  createContext,
  useContext,
  useState,
  useCallback,
  useEffect,
} from 'react';
import { View, Text, TouchableOpacity, StyleSheet } from 'react-native';
import WSService from '../api/websocket';
import { useAppSelector } from '../redux/store/hooks';

const SocketContext = createContext();

// context/SocketContext.js - CRITICAL FIX
export const SocketProvider = ({ children }) => {
  const [isConnected, setIsConnected] = useState(false);
  const [lastMessage, setLastMessage] = useState(null);
  const { user } = useAppSelector(state => state.auth);

  // Update the emitEvent function in SocketContext:
  const emitEvent = useCallback(
    (event, data) => {
      console.log(`📤 Emitting ${event}:`, data);

      // Add validation for required fields
      if (!data || !data.receiverId || !data.message) {
        console.error('❌ Invalid message data');
        return;
      }

      // Add message ID for tracking
      const messageWithId = {
        ...data,
        messageId: `msg_${Date.now()}_${Math.random()
          .toString(36)
          .substr(2, 9)}`,
        senderId: user?._id, // Make sure senderId is included
        timestamp: new Date().toISOString(),
      };

      WSService.emit(event, messageWithId);

      // Update UI optimistically
      setLastMessage({
        type: 'sentMessage',
        data: messageWithId,
        timestamp: Date.now(),
      });
    },
    [user?._id],
  );

  useEffect(() => {
    const handleConnect = () => {
      console.log('✅ Socket connected');
      setIsConnected(true);
    };

    const handleDisconnect = () => {
      console.log('⚠️ Socket disconnected');
      setIsConnected(false);
    };

    // CRITICAL: Handle ALL socket events properly
    const handleReceiveMessage = data => {
      console.log('📩 SocketContext received message:', {
        event: 'receiveMessage',
        data: data,
        senderId: data.senderId,
        receiverId: data.receiverId,
        timestamp: new Date().toISOString(),
      });

      // CRITICAL: Ensure we're setting the proper structure
      setLastMessage({
        type: 'receiveMessage',
        data: data,
        timestamp: Date.now(), // Add timestamp to force re-render
      });
    };

    // Register ALL socket event listeners
    WSService.on('connect', handleConnect);
    WSService.on('disconnect', handleDisconnect);
    WSService.on('receiveMessage', handleReceiveMessage);

    // Also listen for the generic 'message' event if your server uses it
    WSService.on('message', data => {
      console.log('📨 Generic message event:', data);
      if (data.event === 'receiveMessage') {
        handleReceiveMessage(data.payload);
      }
    });

    // Initialize connection
    WSService.connect();

    return () => {
      WSService.off('connect', handleConnect);
      WSService.off('disconnect', handleDisconnect);
      WSService.off('receiveMessage', handleReceiveMessage);
      WSService.off('message');
    };
  }, []);

  return (
    <SocketContext.Provider
      value={{
        emitEvent,
        lastMessage,
        isConnected,
        setLastMessage, // Add this for manual updates
      }}
    >
      {children}
    </SocketContext.Provider>
  );
};

export const useSocket = () => useContext(SocketContext);
