import React, {
  createContext,
  useContext,
  useEffect,
  useCallback,
  useState,
  useRef,
} from 'react';
import { AppState, Alert } from 'react-native';
import WSService from '../api/websocket';
import { useAuth } from './AuthContext';
import MessagingService from '../services/messaging';

const SocketContext = createContext(null);
export const useSocket = () => useContext(SocketContext);

export const SocketProvider = ({ children }) => {
  const { user } = useAuth();
  const [isConnected, setIsConnected] = useState(false);

  // Use a ref for message handlers if you don't want to trigger context re-renders
  // for things like 'typing' which are high-frequency.
  const [lastMessage, setLastMessage] = useState(null);

  /* ================= HANDLERS ================= */

  const handleMessage = useCallback(async signal => {
    const normalized = {
      ...signal,
      content: signal.data?.content,
      timestamp: signal.data?.timestamp || signal.timestamp,
    };
    await MessagingService.saveMessage(normalized);
    setLastMessage({ type: 'new_message', data: normalized });
  }, []);

  const handleMessageAck = useCallback(async signal => {
    const { localId, messageId } = signal.data;
    await MessagingService.applyServerAck({ localId, messageId });
    setLastMessage({ type: 'ack', localId, messageId });
  }, []);

  /* ================= LIFECYCLE ================= */

  useEffect(() => {
    if (!user) {
      WSService.disconnect();
      return;
    }

    // Connect and set status
    WSService.connect();

    // Attach listeners
    WSService.on('connect', () => setIsConnected(true));
    WSService.on('disconnect', () => setIsConnected(false));
    WSService.on('message', handleMessage);
    WSService.on('message_ack', handleMessageAck);
    WSService.on('typing', signal =>
      setLastMessage({ type: 'typing', ...signal }),
    );

    return () => {
      // We don't necessarily disconnect here to keep socket alive during minor re-renders
      // but we do clean up specific listeners
      WSService.off('message');
      WSService.off('message_ack');
      WSService.off('typing');
    };
  }, [user, handleMessage, handleMessageAck]);

  /* ================= APP STATE (Foreground/Background) ================= */

  useEffect(() => {
    const subscription = AppState.addEventListener('change', nextAppState => {
      if (nextAppState === 'active' && user) {
        WSService.connect();
      }
    });
    return () => subscription.remove();
  }, [user]);

  /* ================= HELPER ACTIONS ================= */

  const emitEvent = useCallback((event, payload, requireAuth = true) => {
    if (!WSService.isConnected()) {
      if (event === 'call_offer') {
        Alert.alert(
          'Connection Lost',
          'Please check your internet and try again.',
        );
      }
      return false;
    }
    WSService.emit(event, payload);
    return true;
  }, []);

  // Simplified API
  const api = {
    isConnected,
    lastMessage,
    sendMessage: (receiverId, content) =>
      emitEvent('message', { receiverId, content }),
    sendTyping: (receiverId, isTyping) =>
      emitEvent('typing', { receiverId, isTyping }),
    sendCallOffer: (receiverId, offer, type) =>
      emitEvent('call_offer', { receiverId, offer, type }),
    sendIceCandidate: payload => emitEvent('call_ice_candidate', payload),
    endCall: payload => emitEvent('call_end', payload),
    reconnect: () => WSService.connect(),
  };

  return (
    <SocketContext.Provider value={api}>{children}</SocketContext.Provider>
  );
};
