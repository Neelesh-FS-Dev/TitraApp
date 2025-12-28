// src/context/SocketContext.js
import React, {
  createContext,
  useState,
  useContext,
  useEffect,
  useCallback,
} from 'react';
import { Alert, AppState } from 'react-native';
import WebSocketService from '../api/websocket';
import { WS_SERVER_URL } from '../config/constants';
import { useAuth } from './AuthContext';

const SocketContext = createContext();

export const useSocket = () => useContext(SocketContext);

export const SocketProvider = ({ children }) => {
  const [isConnected, setIsConnected] = useState(false);
  const [reconnectAttempt, setReconnectAttempt] = useState(0);
  const { user } = useAuth();

  const connectWebSocket = useCallback(() => {
    if (!user) return;

    WebSocketService.connect(
      WS_SERVER_URL,
      () => {
        console.log('WebSocket connected successfully');
        setIsConnected(true);
        setReconnectAttempt(0);

        // Identify user to server
        WebSocketService.identify(user.userId);
      },
      () => {
        console.log('WebSocket disconnected');
        setIsConnected(false);
      },
      error => {
        console.error('WebSocket error:', error);
        setIsConnected(false);
      },
    );

    // Register message handlers
    WebSocketService.registerHandler('message', handleMessage);
    WebSocketService.registerHandler('call_offer', handleCallOffer);
    WebSocketService.registerHandler('call_answer', handleCallAnswer);
    WebSocketService.registerHandler('call_ice_candidate', handleIceCandidate);
    WebSocketService.registerHandler('call_end', handleCallEnd);
    WebSocketService.registerHandler('typing', handleTyping);
  }, [user]);

  const handleMessage = signal => {
    // Store incoming message in database
    // Update UI
    console.log('Received message:', signal);
  };

  const handleCallOffer = signal => {
    // Handle incoming call
    const { offer, type } = signal.data;
    const { sender: callerId, data: callerData } = signal;

    // Show incoming call screen
    // This would be connected to CallContext
  };

  const handleCallAnswer = signal => {
    // Handle call answer from remote peer
    const { answer } = signal.data;
    // Process WebRTC answer
  };

  const handleIceCandidate = signal => {
    // Handle ICE candidate from remote peer
    const candidate = signal.data;
    // Add ICE candidate to peer connection
  };

  const handleCallEnd = signal => {
    // Handle call end from remote peer
    // End the call locally
  };

  const handleTyping = signal => {
    // Handle typing indicator
    const { isTyping } = signal.data;
    // Update UI for typing indicator
  };

  useEffect(() => {
    if (user) {
      connectWebSocket();
    }

    return () => {
      WebSocketService.disconnect();
    };
  }, [user, connectWebSocket]);

  useEffect(() => {
    const subscription = AppState.addEventListener('change', nextAppState => {
      if (nextAppState === 'active' && user && !isConnected) {
        // Reconnect when app comes to foreground
        connectWebSocket();
      }
    });

    return () => {
      subscription.remove();
    };
  }, [user, isConnected, connectWebSocket]);

  const sendMessage = useCallback(
    (receiverId, content) => {
      if (!isConnected) {
        Alert.alert(
          'Connection Error',
          'You are offline. Message will be sent when connection is restored.',
        );
        return false;
      }

      WebSocketService.sendMessage(receiverId, content);
      return true;
    },
    [isConnected],
  );

  const sendCallOffer = useCallback(
    (receiverId, offer, callType) => {
      if (!isConnected) {
        Alert.alert('Connection Error', 'You need to be online to make calls.');
        return false;
      }

      WebSocketService.sendCallOffer(receiverId, offer, callType);
      return true;
    },
    [isConnected],
  );

  const sendIceCandidate = useCallback(
    (receiverId, candidate) => {
      if (isConnected) {
        WebSocketService.sendIceCandidate(receiverId, candidate);
      }
    },
    [isConnected],
  );

  const value = {
    isConnected,
    sendMessage,
    sendCallOffer,
    sendIceCandidate,
    reconnect: connectWebSocket,
  };

  return (
    <SocketContext.Provider value={value}>{children}</SocketContext.Provider>
  );
};
