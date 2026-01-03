// src/api/websocket.js
import { SIGNALING_TYPES, createSignal } from './signaling';

class WebSocketService {
  constructor() {
    this.socket = null;
    this.reconnectAttempts = 0;
    this.maxReconnectAttempts = 5;
    this.reconnectTimeout = null;
    this.messageHandlers = new Map();
    this.heartbeatInterval = null;
  }

  connect(url, onOpen, onClose, onError) {
    this.socket = new WebSocket(url);

    this.socket.onopen = () => {
      console.log('WebSocket connected');
      this.reconnectAttempts = 0;
      this.startHeartbeat();
      onOpen?.();
    };

    this.socket.onmessage = event => {
      try {
        const signal = JSON.parse(event.data);
        this.handleSignal(signal);
      } catch (error) {
        console.error('Failed to parse message:', error);
      }
    };

    this.socket.onclose = () => {
      console.log('WebSocket disconnected');
      this.stopHeartbeat();
      onClose?.();
      this.attemptReconnect();
    };

    this.socket.onerror = event => {
      console.error('WebSocket error event:', {
        type: event.type,
        message: event.message || 'Unknown WebSocket error',
        target: event.target
          ? {
              readyState: event.target.readyState,
              url: event.target.url,
            }
          : null,
      });

      // Extract meaningful error information
      const error = new Error(
        `WebSocket connection failed to ${this.socket?.url}`,
      );
      onError?.(error);
    };
  }

  registerHandler(type, handler) {
    this.messageHandlers.set(type, handler);
  }

  handleSignal(signal) {
    const handler = this.messageHandlers.get(signal.type);
    if (handler) {
      handler(signal);
    }
  }

  sendSignal(type, data, receiver) {
    if (this.socket?.readyState === WebSocket.OPEN) {
      const signal = createSignal(type, data, this.userId, receiver);
      this.socket.send(JSON.stringify(signal));
    }
  }

  identify(userId) {
    this.userId = userId;
    this.sendSignal(SIGNALING_TYPES.IDENTIFY, { userId });
  }

  sendMessage(receiverId, content) {
    const messageData = {
      content,
      timestamp: Date.now(),
    };
    this.sendSignal(SIGNALING_TYPES.MESSAGE, messageData, receiverId);
  }

  // sendCallOffer(receiverId, offer, callType) {
  //   const offerData = {
  //     offer,
  //     type: callType,
  //   };
  //   this.sendSignal(SIGNALING_TYPES.CALL_OFFER, offerData, receiverId);
  // }

  // sendIceCandidate(receiverId, candidate) {
  //   this.sendSignal(SIGNALING_TYPES.CALL_ICE_CANDIDATE, candidate, receiverId);
  // }

  startHeartbeat() {
    this.heartbeatInterval = setInterval(() => {
      if (this.socket?.readyState === WebSocket.OPEN) {
        this.sendSignal(SIGNALING_TYPES.HEARTBEAT, { timestamp: Date.now() });
      }
    }, 30000); // Every 30 seconds
  }

  stopHeartbeat() {
    if (this.heartbeatInterval) {
      clearInterval(this.heartbeatInterval);
      this.heartbeatInterval = null;
    }
  }

  sendCallOffer(receiverId, offer, callType) {
    const offerData = {
      offer,
      type: callType,
      name: this.userName, // Add user name for display
    };
    this.sendSignal('call_offer', offerData, receiverId);
  }

  sendCallAnswer(receiverId, answer) {
    this.sendSignal('call_answer', { answer }, receiverId);
  }

  sendIceCandidate(receiverId, candidate) {
    this.sendSignal('call_ice_candidate', candidate, receiverId);
  }

  attemptReconnect() {
    if (this.reconnectAttempts >= this.maxReconnectAttempts) {
      console.log('Max reconnection attempts reached');
      return;
    }

    this.reconnectTimeout = setTimeout(() => {
      this.reconnectAttempts++;
      console.log(`Reconnecting... Attempt ${this.reconnectAttempts}`);
      this.connect(this.socket.url);
    }, Math.min(1000 * Math.pow(2, this.reconnectAttempts), 30000));
  }

  disconnect() {
    this.stopHeartbeat();
    if (this.reconnectTimeout) {
      clearTimeout(this.reconnectTimeout);
    }
    if (this.socket) {
      this.socket.close();
    }
  }
}

export default new WebSocketService();
