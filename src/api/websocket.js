// src/api/WebSocketService.js
import { SIGNALING_TYPES, createSignal } from './signaling';

class WebSocketService {
  socket = null;

  userId = null;
  userName = null;

  /* ================= STATE ================= */

  isConnecting = false;
  isManualDisconnect = false;

  reconnectAttempts = 0;
  maxReconnectAttempts = 5;

  reconnectTimer = null;
  heartbeatInterval = null;

  messageHandlers = new Map();

  // Persisted for reconnect
  _url = null;
  _onOpen = null;
  _onClose = null;
  _onError = null;

  /* ================= CONNECTION ================= */

  connect(url, onOpen, onClose, onError) {
    if (this.socket?.readyState === WebSocket.OPEN || this.isConnecting) {
      return;
    }

    this._url = url;
    this._onOpen = onOpen;
    this._onClose = onClose;
    this._onError = onError;

    this.isConnecting = true;
    this.isManualDisconnect = false;

    this.socket = new WebSocket(url);

    this.socket.onopen = () => {
      console.log('WebSocket connected');
      this.isConnecting = false;
      this.reconnectAttempts = 0;

      this.startHeartbeat();
      this.rebindHandlers();

      onOpen?.();

      if (this.userId) {
        this.identify(this.userId, this.userName);
      }
    };

    this.socket.onmessage = event => {
      try {
        const signal = JSON.parse(event.data);
        this.dispatchSignal(signal);
      } catch (err) {
        console.error('Invalid WS message', err);
      }
    };

    this.socket.onclose = () => {
      console.log('WebSocket disconnected');
      this.isConnecting = false;

      this.stopHeartbeat();
      onClose?.();

      if (!this.isManualDisconnect) {
        this.scheduleReconnect();
      }
    };

    this.socket.onerror = () => {
      this.isConnecting = false;
      const error = new Error(`WebSocket error: ${url}`);
      onError?.(error);
    };
  }

  disconnect() {
    this.isManualDisconnect = true;

    this.clearReconnectTimer();
    this.stopHeartbeat();

    if (this.socket) {
      this.socket.close();
      this.socket = null;
    }
  }

  /* ================= RECONNECT ================= */

  scheduleReconnect() {
    if (this.reconnectAttempts >= this.maxReconnectAttempts) {
      console.log('Max reconnect attempts reached');
      return;
    }

    const delay = Math.min(1000 * 2 ** this.reconnectAttempts, 30000);

    this.reconnectAttempts += 1;

    this.reconnectTimer = setTimeout(() => {
      console.log(`Reconnecting (attempt ${this.reconnectAttempts})`);
      this.connect(this._url, this._onOpen, this._onClose, this._onError);
    }, delay);
  }

  clearReconnectTimer() {
    if (this.reconnectTimer) {
      clearTimeout(this.reconnectTimer);
      this.reconnectTimer = null;
    }
  }

  /* ================= HEARTBEAT ================= */

  startHeartbeat() {
    this.stopHeartbeat();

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

  /* ================= HANDLERS ================= */

  registerHandler(type, handler) {
    this.messageHandlers.set(type, handler);
  }

  unregisterHandler(type) {
    this.messageHandlers.delete(type);
  }

  rebindHandlers() {
    // no-op for native WebSocket
    // kept for symmetry & future protocol swaps
  }

  dispatchSignal(signal) {
    const handler = this.messageHandlers.get(signal.type);
    handler?.(signal);
  }

  /* ================= SIGNAL SEND ================= */

  sendSignal(type, data, receiver) {
    if (this.socket?.readyState !== WebSocket.OPEN) return;

    const signal = createSignal(type, data, this.userId, receiver);
    this.socket.send(JSON.stringify(signal));
  }

  /* ================= DOMAIN API ================= */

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
      { content, timestamp: Date.now() },
      receiverId,
    );
  }

  sendTyping(receiverId, isTyping) {
    this.sendSignal(SIGNALING_TYPES.TYPING, { isTyping }, receiverId);
  }

  sendCallOffer(receiverId, offer, type) {
    this.sendSignal(
      SIGNALING_TYPES.CALL_OFFER,
      { offer, type, name: this.userName },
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

  isConnected() {
    return this.socket?.readyState === WebSocket.OPEN;
  }
}

export default new WebSocketService();
