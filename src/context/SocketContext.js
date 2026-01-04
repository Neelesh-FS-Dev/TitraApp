// src/context/SocketContext.js
import React, {
  createContext,
  useContext,
  useEffect,
  useCallback,
  useRef,
  useState,
} from 'react';
import { Alert, AppState } from 'react-native';
import WebSocketService from '../api/websocket';
import { WS_SERVER_URL } from '../config/constants';
import { useAuth } from './AuthContext';
import MessagingService from '../services/messaging';

const SocketContext = createContext();

export const useSocket = () => useContext(SocketContext);

export const SocketProvider = ({ children }) => {
  const { user } = useAuth();
  const [isConnected, setIsConnected] = useState(false);
  const [lastMessageEvent, setLastMessageEvent] = useState(null);

  const handlersRegistered = useRef(false);
  useEffect(() => {
    if (!user) return;

    WebSocketService.connect(
      WS_SERVER_URL,
      () => {
        setIsConnected(true);
        WebSocketService.identify(user.userId, user.name);
      },
      () => setIsConnected(false),
      () => setIsConnected(false),
    );

    WebSocketService.registerHandler('message', async signal => {
      const normalized = {
        ...signal,
        content: signal.data?.content,
        timestamp: signal.data?.timestamp || signal.timestamp,
      };

      await MessagingService.saveMessage(normalized);
      setLastMessageEvent(normalized);
    });

    return () => WebSocketService.disconnect();
  }, [user]);

  const handleMessage = useCallback(async signal => {
    console.log('Incoming message', signal);

    const normalized = {
      ...signal,
      content: signal.data?.content,
      timestamp: signal.data?.timestamp || signal.timestamp,
    };

    await MessagingService.saveMessage(normalized);

    setLastMessageEvent(normalized);
  }, []);

  const handleCallOffer = useCallback(signal => {
    const { offer, type, name } = signal.data;
    const callerId = signal.sender;
    console.log('Incoming call', callerId, type, name);
    // trigger CallContext
  }, []);

  const handleCallAnswer = useCallback(signal => {
    const { answer } = signal.data;
    // apply answer to RTCPeerConnection
  }, []);

  const handleIceCandidate = useCallback(signal => {
    // add ICE candidate to RTCPeerConnection
  }, []);

  const handleCallEnd = useCallback(() => {
    // cleanup call state
  }, []);

  const handleTyping = useCallback(signal => {
    const { isTyping } = signal.data;
    // update typing indicator
  }, []);

  const handleMessageAck = useCallback(async signal => {
    const { localId, messageId } = signal.data;

    await MessagingService.applyServerAck({
      localId,
      messageId,
    });

    setLastMessageEvent({
      type: 'message_ack',
      localId,
      messageId,
    });
  }, []);

  const registerHandlers = useCallback(() => {
    if (handlersRegistered.current) return;

    WebSocketService.registerHandler('message', handleMessage);
    WebSocketService.registerHandler('call_offer', handleCallOffer);
    WebSocketService.registerHandler('call_answer', handleCallAnswer);
    WebSocketService.registerHandler('call_ice_candidate', handleIceCandidate);
    WebSocketService.registerHandler('call_end', handleCallEnd);
    WebSocketService.registerHandler('typing', handleTyping);
    WebSocketService.registerHandler('message_ack', handleMessageAck);

    handlersRegistered.current = true;
  }, [
    handleMessage,
    handleCallOffer,
    handleCallAnswer,
    handleIceCandidate,
    handleCallEnd,
    handleTyping,
    handleMessageAck,
  ]);

  const connectWebSocket = useCallback(() => {
    if (!user) return;

    WebSocketService.connect(
      WS_SERVER_URL,
      () => {
        setIsConnected(true);
        WebSocketService.identify(user.userId, user.name);
      },
      () => setIsConnected(false),
      () => setIsConnected(false),
    );

    registerHandlers();
  }, [user, registerHandlers]);

  useEffect(() => {
    if (user) {
      connectWebSocket();
    }

    return () => {
      WebSocketService.disconnect();
    };
  }, [user, connectWebSocket]);

  useEffect(() => {
    const sub = AppState.addEventListener('change', state => {
      if (state === 'active' && user && !isConnected) {
        connectWebSocket();
      }
    });

    return () => sub.remove();
  }, [user, isConnected, connectWebSocket]);

  const sendMessage = (receiverId, content) => {
    if (!isConnected) return false;
    WebSocketService.sendMessage(receiverId, content);
    return true;
  };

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

  const value = {
    isConnected,
    sendMessage,
    sendTyping,
    sendCallOffer,
    sendIceCandidate: WebSocketService.sendIceCandidate.bind(WebSocketService),
    endCall: WebSocketService.sendCallEnd.bind(WebSocketService),
    reconnect: connectWebSocket,
  };

  return (
    <SocketContext.Provider
      value={{
        isConnected,
        lastMessageEvent,
        sendMessage,
        ...value,
      }}
    >
      {children}
    </SocketContext.Provider>
  );
};
