// src/api/WSService.js
import io from 'socket.io-client';
import { SERVER_URL } from '../constants/Config';
import { storage, Token_KEY } from '../utils/storage';

class WSService {
  socket = null;
  isConnecting = false;

  async getToken() {
    return await storage.getItem(Token_KEY);
  }

  async connect() {
    if (this.socket?.connected || this.isConnecting) return;

    const token = await this.getToken();
    if (!token) {
      console.log('⚠️ Socket connect skipped: no token');
      return;
    }

    this.isConnecting = true;

    this.socket = io(SERVER_URL, {
      transports: ['websocket'],
      auth: { token },
      reconnection: true,
      reconnectionAttempts: Infinity,
      reconnectionDelay: 1000,
      reconnectionDelayMax: 10000,
      timeout: 10000,
    });

    this.socket.on('connect', () => {
      console.log('✅ Socket connected:', this.socket.id);
      this.isConnecting = false;
    });

    this.socket.on('disconnect', reason => {
      console.log('⚠️ Socket disconnected:', reason);
      this.isConnecting = false;
    });

    this.socket.on('connect_error', err => {
      console.log('❌ Socket connect error:', err.message);
      this.isConnecting = false;
    });
  }

  emit(event, payload) {
    if (!this.socket?.connected) {
      console.log(`⚠️ Emit skipped (${event}): socket not connected`);
      return;
    }
    this.socket.emit(event, payload);
  }

  on(event, cb) {
    this.socket?.on(event, cb);
  }

  off(event, cb) {
    this.socket?.off(event, cb);
  }

  disconnect() {
    if (this.socket) {
      this.socket.removeAllListeners();
      this.socket.disconnect();
      this.socket = null;
    }
  }

  isConnected() {
    return this.socket?.connected ?? false;
  }
}

export default new WSService();
