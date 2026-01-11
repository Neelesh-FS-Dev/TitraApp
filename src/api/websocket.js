import io from 'socket.io-client';
import { Platform } from 'react-native';
import { SERVER_URL } from '../constants/Config';
import { storage, Token_KEY } from '../utils/storage';

class WSService {
  socket = null;
  isConnecting = false;
  token = null;

  listeners = new Map();
  messageQueue = [];
  heartbeatTimer = null;

  /* ===================== TOKEN ===================== */

  async _getToken() {
    if (!this.token) {
      this.token = await storage.getItem(Token_KEY);
      console.log('🔑 WSService token loaded:', !!this.token);
    }
    return this.token;
  }

  /* ===================== CONNECT ===================== */

  async connect() {
    console.log('➡️ WSService.connect() called');

    if (this.socket?.connected || this.isConnecting) {
      console.log('⚠️ WSService already connected / connecting');
      return this.socket;
    }

    const token = await this._getToken();
    if (!token) {
      console.log('❌ WSService connect aborted (no token)');
      return null;
    }

    this.isConnecting = true;
    console.log('🔌 WSService creating socket...');

    this.socket = io(SERVER_URL, {
      transports: ['websocket'],
      auth: { token },
      query: { platform: Platform.OS },
      reconnection: true,
      reconnectionAttempts: Infinity,
      reconnectionDelay: 1500,
      timeout: 20000,
    });

    this._registerCoreListeners();
    return this.socket;
  }

  /* ===================== CORE LISTENERS ===================== */

  _registerCoreListeners() {
    if (!this.socket) return;

    this.socket.on('connect', () => {
      console.log('✅ WSService socket connected:', this.socket.id);

      this.isConnecting = false;

      if (this.onConnectRegister) {
        console.log('📝 WSService forced register');
        this.socket.emit('register', this.onConnectRegister);
      }

      this._emitInternal('connect');
      this._restoreListeners();
      this._flushQueue();
      this._startHeartbeat();
    });

    this.socket.on('disconnect', reason => {
      console.log('⚠️ WSService socket disconnected:', reason);
      this._emitInternal('disconnect', reason);
      this._stopHeartbeat();
    });

    this.socket.on('connect_error', err => {
      console.log('❌ WSService connect_error:', err.message);
      this.isConnecting = false;
    });
  }

  /* ===================== INTERNAL EVENTS ===================== */
  setRegisterPayload(payload) {
    this.onConnectRegister = payload;
  }

  on(event, callback) {
    console.log('📌 WSService.on()', event);
    this.listeners.set(event, callback);
    if (this.socket) this.socket.on(event, callback);
  }

  off(event) {
    console.log('🧹 WSService.off()', event);
    const cb = this.listeners.get(event);
    this.listeners.delete(event);
    if (cb && this.socket) this.socket.off(event, cb);
  }

  _emitInternal(event, payload) {
    const cb = this.listeners.get(event);
    if (cb) cb(payload);
  }

  _restoreListeners() {
    console.log('🔄 WSService restoring listeners:', [
      ...this.listeners.keys(),
    ]);
    if (!this.socket) return;

    this.listeners.forEach((cb, event) => {
      this.socket.off(event, cb);
      this.socket.on(event, cb);
    });
  }

  /* ===================== EMIT ===================== */

  emit(event, payload) {
    if (event !== 'register' && !this.socket?.connected) {
      console.log('⛔ Emit blocked (not connected):', event);
      this._queue(event, payload);
      this.connect();
      return;
    }

    this.socket.emit(event, payload);
  }

  _queue(event, payload) {
    this.messageQueue.push({ event, payload });
  }

  _flushQueue() {
    if (!this.socket?.connected || !this.messageQueue.length) return;

    console.log('🚀 WSService flushing queue:', this.messageQueue.length);
    this.messageQueue.forEach(m => this.socket.emit(m.event, m.payload));
    this.messageQueue = [];
  }

  /* ===================== HEARTBEAT ===================== */

  _startHeartbeat() {
    console.log('❤️ WSService heartbeat started');
    this._stopHeartbeat();

    this.heartbeatTimer = setInterval(() => {
      if (this.socket?.connected) {
        this.socket.emit('heartbeat', { ts: Date.now() });
      }
    }, 30000);
  }

  _stopHeartbeat() {
    if (this.heartbeatTimer) {
      console.log('💔 WSService heartbeat stopped');
      clearInterval(this.heartbeatTimer);
      this.heartbeatTimer = null;
    }
  }

  /* ===================== DISCONNECT ===================== */

  disconnect() {
    console.log('🔌 WSService.disconnect()');

    if (!this.socket) return;

    this._stopHeartbeat();
    this.listeners.forEach((cb, event) => {
      this.socket.off(event, cb);
    });

    this.socket.disconnect();
    this.socket = null;
    this.isConnecting = false;
    this.messageQueue = [];
  }

  isConnected() {
    return !!this.socket?.connected;
  }
}

export default new WSService();
