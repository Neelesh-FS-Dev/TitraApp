import io from 'socket.io-client';
import { SERVER_URL } from '../constants/Config';
import { storage, Token_KEY } from '../utils/storage';

const getAuthToken = () => storage.getItem(Token_KEY);

class WSService {
  constructor() {
    this.socket = null;

    this.isConnecting = false;
    this.isManualDisconnect = false;

    this.reconnectAttempts = 0;
    this.maxReconnectAttempts = Infinity;

    this.reconnectDelay = 1000; // base delay
    this.maxReconnectDelay = 10000;

    this.reconnectTimer = null;
  }

  /* ================= INIT ================= */

  initializeSocket = async () => {
    try {
      const token = getAuthToken();
      if (!token) {
        console.log('Socket init skipped: token missing');
        this.isConnecting = false;
        return;
      }

      if (this.socket?.connected || this.isConnecting) return;

      this.isConnecting = true;
      this.isManualDisconnect = false;

      // Cleanup old socket
      if (this.socket) {
        this.socket.removeAllListeners();
        this.socket.disconnect();
        this.socket = null;
      }

      this.socket = io(SERVER_URL, {
        transports: ['websocket'],
        forceNew: true,
        timeout: 10000,
        reconnection: false, // manual reconnection
        auth: { token },
      });

      this.setupEventListeners();
    } catch (err) {
      console.log('Socket initialization error:', err);
      this.isConnecting = false;
      this.handleReconnection(false);
    }
  };

  /* ================= EVENTS ================= */

  setupEventListeners = () => {
    if (!this.socket) return;

    this.socket.on('connect', () => {
      console.log('✅ Socket connected');
      this.isConnecting = false;
      this.reconnectAttempts = 0;
      this.clearReconnectTimer();
    });

    this.socket.on('connect_error', err => {
      console.log('❌ Socket connect error:', err.message);
      this.isConnecting = false;
      this.handleReconnection(false); // backoff
    });

    this.socket.on('disconnect', reason => {
      console.log('⚠️ Socket disconnected:', reason);
      this.isConnecting = false;

      // Immediate reconnect on unexpected disconnect
      if (!this.isManualDisconnect) {
        this.clearReconnectTimer();
        this.reconnectAttempts = 0;
        this.initializeSocket();
      }
    });

    this.socket.on('error', err => {
      console.log('Socket error:', err);
    });
  };

  /* ================= RECONNECT ================= */

  handleReconnection = (immediate = false) => {
    const token = getAuthToken();

    if (!token || this.isManualDisconnect || this.isConnecting) return;

    this.clearReconnectTimer();
    this.reconnectAttempts++;

    const delay = immediate
      ? 0
      : Math.min(
          this.reconnectDelay * Math.pow(2, this.reconnectAttempts - 1),
          this.maxReconnectDelay,
        );

    console.log(`🔁 Reconnecting in ${delay}ms`);

    this.reconnectTimer = setTimeout(() => {
      this.initializeSocket();
    }, delay);
  };

  clearReconnectTimer = () => {
    if (this.reconnectTimer) {
      clearTimeout(this.reconnectTimer);
      this.reconnectTimer = null;
    }
  };

  /* ================= PUBLIC API ================= */

  emit(event, data = {}) {
    const token = getAuthToken();
    if (!token) return;

    if (this.isConnected()) {
      this.socket.emit(event, data);
    } else if (!this.isConnecting) {
      this.initializeSocket();
    }
  }

  on(event, cb) {
    this.socket?.on(event, cb);
  }

  off(event, cb) {
    if (!this.socket) return;
    cb ? this.socket.off(event, cb) : this.socket.off(event);
  }

  isConnected() {
    return this.socket?.connected ?? false;
  }

  /* ================= LIFECYCLE ================= */

  forceReconnect = () => {
    const token = getAuthToken();
    if (!token) return;

    this.reconnectAttempts = 0;
    this.isManualDisconnect = false;
    this.clearReconnectTimer();
    this.initializeSocket();
  };

  disconnect = () => {
    this.isManualDisconnect = true;
    this.clearReconnectTimer();

    if (this.socket) {
      this.socket.removeAllListeners();
      this.socket.disconnect();
      this.socket = null;
    }
  };

  destroy = () => {
    this.disconnect();
  };
}

const socketServices = new WSService();
export default socketServices;
