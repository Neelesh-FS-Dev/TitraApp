// src/context/SocketContext.js
import React, {
  createContext,
  useContext,
  useEffect,
  useCallback,
  useState,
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
  const [lastMessageEvent, setLastMessageEvent] = useState(null);

  /* ================= MESSAGE HANDLERS ================= */

  const handleMessage = useCallback(async signal => {
    const normalized = {
      ...signal,
      content: signal.data?.content,
      timestamp: signal.data?.timestamp || signal.timestamp,
    };

    await MessagingService.saveMessage(normalized);
    setLastMessageEvent(normalized);
  }, []);

  const handleMessageAck = useCallback(async signal => {
    const { localId, messageId } = signal.data;
    await MessagingService.applyServerAck({ localId, messageId });

    setLastMessageEvent({
      type: 'message_ack',
      localId,
      messageId,
    });
  }, []);

  const handleTyping = useCallback(signal => {
    setLastMessageEvent(signal);
  }, []);

  /* ================= CONNECT ON LOGIN ================= */

  useEffect(() => {
    if (!user) return;

    WSService.connect();

    WSService.on('connect', () => setIsConnected(true));
    WSService.on('disconnect', () => setIsConnected(false));

    WSService.on('message', handleMessage);
    WSService.on('message_ack', handleMessageAck);
    WSService.on('typing', handleTyping);

    return () => {
      WSService.off('message', handleMessage);
      WSService.off('message_ack', handleMessageAck);
      WSService.off('typing', handleTyping);
    };
  }, [user, handleMessage, handleMessageAck, handleTyping]);

  /* ================= APP STATE ================= */

  useEffect(() => {
    const sub = AppState.addEventListener('change', state => {
      if (state === 'active' && user && !WSService.isConnected()) {
        WSService.connect();
      }
    });

    return () => sub.remove();
  }, [user]);

  /* ================= PUBLIC API ================= */

  const sendMessage = useCallback((receiverId, content) => {
    if (!WSService.isConnected()) return false;

    WSService.emit('message', {
      receiverId,
      content,
    });

    return true;
  }, []);

  const sendTyping = useCallback((receiverId, isTyping) => {
    if (!WSService.isConnected()) return;

    WSService.emit('typing', {
      receiverId,
      isTyping,
    });
  }, []);

  const sendCallOffer = useCallback((receiverId, offer, type) => {
    if (!WSService.isConnected()) {
      Alert.alert('Offline', 'You must be online to place a call');
      return false;
    }

    WSService.emit('call_offer', {
      receiverId,
      offer,
      type,
    });

    return true;
  }, []);

  return (
    <SocketContext.Provider
      value={{
        isConnected,
        lastMessageEvent,
        sendMessage,
        sendTyping,
        sendCallOffer,
        sendIceCandidate: payload =>
          WSService.emit('call_ice_candidate', payload),
        endCall: payload => WSService.emit('call_end', payload),
        reconnect: () => WSService.connect(),
      }}
    >
      {children}
    </SocketContext.Provider>
  );
};
