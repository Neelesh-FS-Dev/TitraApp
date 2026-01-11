import io from 'socket.io-client';
import { Platform } from 'react-native';
import { SERVER_URL } from '../constants/Config';
import { storage, Token_KEY } from '../utils/storage';

class WSService {
  socket = null;
  isConnecting = false;
  token = null;
  messageQueue = [];
  heartbeatTimer = null;

  /* ===================== TOKEN ===================== */

  async getToken() {
    if (!this.token) {
      this.token = await storage.getItem(Token_KEY);
    }
    return this.token;
  }

  /* ===================== CONNECT ===================== */

  async connect() {
    if (this.socket?.connected || this.isConnecting) {
      return this.socket;
    }

    const token = await this.getToken();
    if (!token) {
      console.log('⚠️ Socket connect skipped (no token)');
      return null;
    }

    this.isConnecting = true;
    console.log('🔌 Socket connecting...');

    this.socket = io(SERVER_URL, {
      transports: ['websocket'],
      auth: { token },
      reconnection: true,
      reconnectionAttempts: 10,
      reconnectionDelay: 2000,
      timeout: 20000,
      query: { platform: Platform.OS },
    });

    this.registerCoreListeners();

    return this.socket; // ✅ THIS WAS MISSING
  }

  /* ===================== LISTENERS ===================== */

  registerCoreListeners() {
    if (!this.socket) return;

    this.socket.onAny((event, payload) => {
      console.log('🧪 RAW SOCKET EVENT:', event, payload);
    });

    this.socket.on('connect', () => {
      console.log('✅ Socket connected:', this.socket.id);
      this.isConnecting = false;
      this.startHeartbeat();
      this.flushQueue();
    });

    this.socket.on('disconnect', reason => {
      console.log('⚠️ Socket disconnected:', reason);
      this.stopHeartbeat();
    });

    this.socket.on('connect_error', err => {
      console.log('❌ Connect error:', err.message);
    });

    this.socket.on('error', err => {
      console.log('❌ Socket error:', err);
    });
  }

  /* ===================== EMIT ===================== */

  emit(event, payload) {
    if (!this.socket) {
      this.queueMessage(event, payload);
      this.connect();
      return;
    }

    if (!this.socket.connected) {
      this.queueMessage(event, payload);
      return;
    }

    this.socket.emit(event, payload);
  }

  /* ===================== QUEUE ===================== */

  queueMessage(event, payload) {
    this.messageQueue.push({ event, payload });

    if (this.messageQueue.length > 100) {
      this.messageQueue.shift();
    }
  }

  flushQueue() {
    if (!this.socket?.connected || !this.messageQueue.length) return;

    this.messageQueue.forEach(({ event, payload }) => {
      this.socket.emit(event, payload);
    });

    this.messageQueue = [];
  }

  /* ===================== EVENTS ===================== */

  on(event, cb) {
    this.socket?.on(event, cb);
  }

  off(event, cb) {
    this.socket?.off(event, cb);
  }

  /* ===================== HEARTBEAT ===================== */

  startHeartbeat() {
    this.stopHeartbeat();

    this.heartbeatTimer = setInterval(() => {
      if (this.socket?.connected) {
        this.socket.emit('heartbeat', { ts: Date.now() });
      }
    }, 30000);
  }

  stopHeartbeat() {
    if (this.heartbeatTimer) {
      clearInterval(this.heartbeatTimer);
      this.heartbeatTimer = null;
    }
  }

  /* ===================== DISCONNECT ===================== */

  disconnect() {
    if (!this.socket) return;

    console.log('🔌 Socket disconnect');
    this.stopHeartbeat();
    this.socket.removeAllListeners();
    this.socket.disconnect();

    this.socket = null;
    this.isConnecting = false;
    this.messageQueue = [];
  }

  /* ===================== STATUS ===================== */

  isConnected() {
    return !!this.socket?.connected;
  }
}

export default new WSService();
