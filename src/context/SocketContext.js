import React, {
  createContext,
  useContext,
  useEffect,
  useCallback,
  useRef,
  useState,
} from 'react';
import { AppState, Alert } from 'react-native';

import WebSocketService from '../api/websocket';
import { WS_SERVER_URL } from '../config/constants';
import { useAuth } from './AuthContext';
import MessagingService from '../services/messaging';

const SocketContext = createContext(null);

export const useSocket = () => useContext(SocketContext);

export const SocketProvider = ({ children }) => {
  const { user } = useAuth();

  const [isConnected, setIsConnected] = useState(false);
  const [lastMessageEvent, setLastMessageEvent] = useState(null);

  const handlersRegistered = useRef(false);

  /* ================= HANDLERS ================= */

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

  const handleCallOffer = useCallback(signal => {
    // Forward to CallContext
  }, []);

  const handleCallAnswer = useCallback(signal => {
    // Apply SDP answer
  }, []);

  const handleIceCandidate = useCallback(signal => {
    // Add ICE candidate
  }, []);

  const handleCallEnd = useCallback(signal => {
    // Cleanup call state
  }, []);

  /* ================= REGISTER ================= */

  const registerHandlers = useCallback(() => {
    if (handlersRegistered.current) return;

    WebSocketService.registerHandler('message', handleMessage);
    WebSocketService.registerHandler('message_ack', handleMessageAck);
    WebSocketService.registerHandler('typing', handleTyping);
    WebSocketService.registerHandler('call_offer', handleCallOffer);
    WebSocketService.registerHandler('call_answer', handleCallAnswer);
    WebSocketService.registerHandler('call_ice_candidate', handleIceCandidate);
    WebSocketService.registerHandler('call_end', handleCallEnd);

    handlersRegistered.current = true;
  }, [
    handleMessage,
    handleMessageAck,
    handleTyping,
    handleCallOffer,
    handleCallAnswer,
    handleIceCandidate,
    handleCallEnd,
  ]);

  /* ================= CONNECT ================= */

  const connect = useCallback(() => {
    if (!user) return;

    WebSocketService.connect(
      WS_SERVER_URL,
      () => {
        setIsConnected(true);
        WebSocketService.identify(user.userId, user.name);
        registerHandlers();
      },
      () => setIsConnected(false),
      () => setIsConnected(false),
    );
  }, [user, registerHandlers]);

  useEffect(() => {
    if (user) connect();
    return () => WebSocketService.disconnect();
  }, [user, connect]);

  /* ================= APP STATE ================= */

  useEffect(() => {
    const sub = AppState.addEventListener('change', state => {
      if (state === 'active' && user && !isConnected) {
        connect();
      }
    });

    return () => sub.remove();
  }, [user, isConnected, connect]);

  /* ================= PUBLIC API ================= */

  const sendMessage = useCallback(
    (receiverId, content) => {
      if (!isConnected) return false;
      WebSocketService.sendMessage(receiverId, content);
      return true;
    },
    [isConnected],
  );

  const sendTyping = useCallback(
    (receiverId, isTyping) => {
      if (isConnected) {
        WebSocketService.sendTyping(receiverId, isTyping);
      }
    },
    [isConnected],
  );

  const sendCallOffer = useCallback(
    (receiverId, offer, type) => {
      if (!isConnected) {
        Alert.alert('Offline', 'You must be online to place a call');
        return false;
      }

      WebSocketService.sendCallOffer(receiverId, offer, type);
      return true;
    },
    [isConnected],
  );

  return (
    <SocketContext.Provider
      value={{
        isConnected,
        lastMessageEvent,
        sendMessage,
        sendTyping,
        sendCallOffer,
        sendIceCandidate:
          WebSocketService.sendIceCandidate.bind(WebSocketService),
        endCall: WebSocketService.sendCallEnd.bind(WebSocketService),
        reconnect: connect,
      }}
    >
      {children}
    </SocketContext.Provider>
  );
};
