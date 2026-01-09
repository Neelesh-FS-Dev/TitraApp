import io from 'socket.io-client';
import { SERVER_URL } from '../constants/Config';
import { storage, Token_KEY } from '../utils/storage';

class WSService {
  constructor() {
    this.socket = null;
    this.listeners = new Map(); // Store listeners to re-attach if socket restarts
  }

  /**
   * Configuration for the socket instance
   */
  get _socketConfig() {
    const token = storage.getItem(Token_KEY);
    return {
      transports: ['websocket'],
      auth: { token },
      reconnection: true,
      reconnectionAttempts: Infinity,
      reconnectionDelay: 1000,
      reconnectionDelayMax: 5000,
      timeout: 20000,
    };
  }

  connect() {
    if (this.socket) return;

    this.socket = io(SERVER_URL, this._socketConfig);

    if (!this.socket) return; // safety

    this._setupLifecycleEvents();
    this._restoreListeners();
  }

  _setupLifecycleEvents() {
    if (!this.socket) return; // FIX: socket may be null

    this.socket.removeAllListeners(); // FIX: avoid duplicate listeners

    this.socket.on('connect', () => {
      console.log('🚀 Connected:', this.socket.id);
    });

    this.socket.on('connect_error', error => {
      console.error('❌ Connection Error:', error.message);
      // If error is "unauthorized", you might want to trigger a logout or token refresh
      if (error.message === 'xhr poll error') {
        // Handle specific server-down scenarios
      }
    });

    this.socket.on('disconnect', reason => {
      console.warn('🔌 Disconnected:', reason);
      if (reason === 'io server disconnect') {
        // Server kicked us out, we need to manually reconnect
        this.socket.connect();
      }
    });
  }

  /**
   * PUBLIC METHODS
   */

  // Send data - ensures connection exists
  emit(event, data) {
    if (!this.socket) {
      this.connect();
    }

    if (!this.socket?.connected) {
      console.warn(`Emit skipped (not connected): ${event}`);
      return;
    }

    this.socket.emit(event, data);
  }

  // Listen to events - stores callback to persist through socket recreations
  on(event, callback) {
    this.listeners.set(event, callback);

    if (this.socket) {
      this.socket.on(event, callback);
    }
  }

  // Stop listening
  off(event) {
    this.listeners.delete(event);
    this.socket?.off(event);
  }

  // Used for Logout/App Background
  disconnect() {
    if (this.socket) {
      this.socket.removeAllListeners();
      this.socket.disconnect();
      this.socket = null;
    }
  }

  _restoreListeners() {
    if (!this.socket) return; // 🔑 FIX: socket may be null

    this.listeners.forEach((callback, event) => {
      this.socket.on(event, callback);
    });
  }
}

// Export as a Singleton
const socketInstance = new WSService();
Object.freeze(socketInstance);
export default socketInstance;
