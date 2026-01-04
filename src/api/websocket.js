// src/api/websocket.js
import { SIGNALING_TYPES, createSignal } from './signaling';

class WebSocketService {
  constructor() {
    this.socket = null;
    this.userId = null;
    this.userName = null;

    this.reconnectAttempts = 0;
    this.maxReconnectAttempts = 5;
    this.reconnectTimeout = null;

    this.messageHandlers = new Map();
    this.heartbeatInterval = null;

    // Persist callbacks for reconnect
    this._url = null;
    this._onOpen = null;
    this._onClose = null;
    this._onError = null;
  }

  connect(url, onOpen, onClose, onError) {
    if (this.socket && this.socket.readyState === WebSocket.OPEN) {
      return;
    }

    this._url = url;
    this._onOpen = onOpen;
    this._onClose = onClose;
    this._onError = onError;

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
        console.error('Failed to parse WebSocket message', error);
      }
    };

    this.socket.onclose = () => {
      console.log('WebSocket disconnected');
      this.stopHeartbeat();
      onClose?.();
      this.attemptReconnect();
    };

    this.socket.onerror = () => {
      const error = new Error(
        `WebSocket connection failed: ${this.socket?.url}`,
      );
      onError?.(error);
    };
  }

  registerHandler(type, handler) {
    this.messageHandlers.set(type, handler);
  }

  unregisterHandler(type) {
    this.messageHandlers.delete(type);
  }

  handleSignal(signal) {
    const handler = this.messageHandlers.get(signal.type);
    if (handler) {
      handler(signal);
    }
  }

  sendSignal(type, data, receiver) {
    if (this.socket?.readyState !== WebSocket.OPEN) return;

    const signal = createSignal(type, data, this.userId, receiver);
    this.socket.send(JSON.stringify(signal));
  }

  identify(userId, userName) {
    this.userId = userId;
    this.userName = userName;

    this.sendSignal(SIGNALING_TYPES.IDENTIFY, {
      userId,
      name: userName,
    });
  }

  sendMessage(receiverId, content) {
    this.sendSignal(
      SIGNALING_TYPES.MESSAGE,
      {
        content,
        timestamp: Date.now(),
      },
      receiverId,
    );
  }

  sendTyping(receiverId, isTyping) {
    this.sendSignal(SIGNALING_TYPES.TYPING, { isTyping }, receiverId);
  }

  sendCallOffer(receiverId, offer, callType) {
    this.sendSignal(
      SIGNALING_TYPES.CALL_OFFER,
      {
        offer,
        type: callType,
        name: this.userName,
      },
      receiverId,
    );
  }

  sendCallAnswer(receiverId, answer) {
    this.sendSignal(SIGNALING_TYPES.CALL_ANSWER, { answer }, receiverId);
  }

  sendIceCandidate(receiverId, candidate) {
    this.sendSignal(SIGNALING_TYPES.CALL_ICE_CANDIDATE, candidate, receiverId);
  }

  sendCallEnd(receiverId) {
    this.sendSignal(SIGNALING_TYPES.CALL_END, {}, receiverId);
  }

  startHeartbeat() {
    this.heartbeatInterval = setInterval(() => {
      if (this.socket?.readyState === WebSocket.OPEN) {
        this.sendSignal(SIGNALING_TYPES.HEARTBEAT, {
          timestamp: Date.now(),
        });
      }
    }, 30000);
  }

  stopHeartbeat() {
    if (this.heartbeatInterval) {
      clearInterval(this.heartbeatInterval);
      this.heartbeatInterval = null;
    }
  }

  attemptReconnect() {
    if (this.reconnectAttempts >= this.maxReconnectAttempts) {
      console.log('Max reconnection attempts reached');
      return;
    }

    this.reconnectTimeout = setTimeout(() => {
      this.reconnectAttempts += 1;
      console.log(`Reconnecting... attempt ${this.reconnectAttempts}`);
      this.connect(this._url, this._onOpen, this._onClose, this._onError);
    }, Math.min(1000 * 2 ** this.reconnectAttempts, 30000));
  }

  disconnect() {
    this.stopHeartbeat();

    if (this.reconnectTimeout) {
      clearTimeout(this.reconnectTimeout);
    }

    if (this.socket) {
      this.socket.close();
      this.socket = null;
    }
  }
}

export default new WebSocketService();
