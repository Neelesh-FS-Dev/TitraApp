import io from "socket.io-client";
import { SERVER_URL } from "../constants/Config";
import { Platform, AppState } from 'react-native';
import { storage, Token_KEY } from '../utils/storage';

class WSService {
  constructor() {
    this.socket = null;
    this.isConnecting = false;
    this.reconnectAttempts = 0;
    this.maxReconnectAttempts = 20; // Increased for better reliability
    this.reconnectDelay = 1000;
    this.maxReconnectDelay = 15000; // Max 15 seconds
    this.reconnectTimer = null;
    this.isManualDisconnect = false;
    this.appState = 'active';
    this.messageQueue = [];
    
    // App state listener
    AppState.addEventListener('change', this.handleAppStateChange);
  }

  handleAppStateChange = (nextAppState) => {
    console.log('📱 App state:', this.appState, '→', nextAppState);
    
    // Reconnect when app comes to foreground
    if (this.appState.match(/inactive|background/) && nextAppState === 'active') {
      console.log('📱 App became active, reconnecting if needed...');
      setTimeout(() => {
        if (!this.socket?.connected && !this.isManualDisconnect) {
          this.initializeSocket();
        }
      }, 1000);
    }
    
    this.appState = nextAppState;
  };

  initializeSocket = async () => {
    try {
      // Don't reconnect if already connecting or manually disconnected
      if (this.socket?.connected || this.isConnecting || this.isManualDisconnect) {
        return;
      }

      this.isConnecting = true;

      // Get token
      const token = await storage.getItem(Token_KEY);
      if (!token) {
        console.log("⚠️ No token available for socket connection");
        this.isConnecting = false;
        return;
      }

      // Clean up existing socket if any
      if (this.socket) {
        this.socket.removeAllListeners();
        this.socket.disconnect();
        this.socket = null;
      }

      // Create new socket with optimized settings
      this.socket = io(SERVER_URL, {
        transports: ["websocket"],
        jsonp: false,
        timeout: 15000,
        reconnection: false, // We handle reconnection manually
        forceNew: true,
        auth: { token },
        query: { 
          platform: Platform.OS,
          timestamp: Date.now()
        }
      });

      this.setupEventListeners();
      this.socket.connect();
      
      // Connection timeout
      setTimeout(() => {
        if (this.isConnecting && !this.socket?.connected) {
          console.log("⏰ Socket connection timeout");
          this.isConnecting = false;
          this.handleReconnection();
        }
      }, 15000);

    } catch (error) {
      console.log("❌ Socket initialization error:", error);
      this.isConnecting = false;
      this.handleReconnection();
    }
  };

  setupEventListeners = () => {
    if (!this.socket) return;

    this.socket.on("connect", () => {
      console.log("✅ Socket connected with ID:", this.socket.id);
      this.isConnecting = false;
      this.reconnectAttempts = 0;
      this.reconnectDelay = 1000;
      this.clearReconnectTimer();
      this.flushQueue();
    });

    this.socket.on("connect_error", (err) => {
      console.log("❌ Socket connection error:", err.message);
      this.isConnecting = false;
      // Immediate reconnection on error
      this.handleReconnection();
    });

    this.socket.on("disconnect", (reason) => {
      console.log("⚠️ Socket disconnected:", reason);
      this.isConnecting = false;

      // Only attempt reconnection if it wasn't a manual disconnect
      if (!this.isManualDisconnect && reason !== "io client disconnect") {
        console.log("🔄 Attempting reconnection after disconnect...");
        this.handleReconnection();
      }
    });

    this.socket.on("error", (data) => {
      console.log("Socket error:", data);
    });
    
    // Debug: Log all events
    this.socket.onAny((event, data) => {
      if (!['ping', 'pong', 'heartbeat'].includes(event)) {
        console.log('🧪 Socket event:', event, data ? JSON.stringify(data).substring(0, 100) : '');
      }
    });
  };

  handleReconnection = () => {
    if (this.isManualDisconnect || this.isConnecting) {
      return;
    }

    if (this.reconnectAttempts >= this.maxReconnectAttempts) {
      console.log("⏹️ Max reconnection attempts reached");
      return;
    }

    this.clearReconnectTimer();

    this.reconnectAttempts++;

    // Exponential backoff
    const delay = Math.min(
      this.reconnectDelay * Math.pow(1.5, this.reconnectAttempts - 1),
      this.maxReconnectDelay
    );

    console.log(
      `🔄 Reconnection attempt ${this.reconnectAttempts}/${this.maxReconnectAttempts} in ${delay}ms`
    );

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

  // Queue messages when socket is disconnected
  queueMessage(event, data) {
    if (this.messageQueue.length >= 50) {
      this.messageQueue.shift(); // Remove oldest message
    }
    this.messageQueue.push({ event, data, timestamp: Date.now() });
  }

  flushQueue() {
    if (!this.socket?.connected || this.messageQueue.length === 0) return;
    
    console.log(`📦 Flushing ${this.messageQueue.length} queued messages`);
    const toSend = [...this.messageQueue];
    this.messageQueue = [];
    
    toSend.forEach(({ event, data }) => {
      try {
        this.socket.emit(event, data);
        console.log(`📤 Sent queued: ${event}`);
      } catch (error) {
        console.error(`❌ Failed to send queued ${event}:`, error);
        // Re-queue failed messages
        if (this.messageQueue.length < 25) {
          this.messageQueue.push({ event, data, timestamp: Date.now() });
        }
      }
    });
  }

  // Public methods
  emit(event, data = {}) {
    if (this.isConnected()) {
      try {
        this.socket.emit(event, data);
        return true;
      } catch (error) {
        console.error(`❌ Failed to emit ${event}:`, error);
        return false;
      }
    } else {
      console.log(`⏳ Queueing ${event} (socket not connected)`);
      this.queueMessage(event, data);
      
      // Try to reconnect if not already trying
      if (!this.isConnecting && !this.isManualDisconnect) {
        this.initializeSocket();
      }
      return false;
    }
  }

  on(event, cb) {
    if (this.socket) {
      this.socket.on(event, cb);
    }
  }

  off(event, cb) {
    if (this.socket) {
      this.socket.off(event, cb);
    }
  }

  removeListener(listenerName) {
    if (this.socket) {
      this.socket.removeListener(listenerName);
    }
  }

  isConnected() {
    return this.socket?.connected ?? false;
  }

  // Force reconnection
  forceReconnect = () => {
    this.reconnectAttempts = 0;
    this.isManualDisconnect = false;
    this.clearReconnectTimer();
    this.initializeSocket();
  };

  // Manual disconnect (call this when user logs out)
  disconnect = () => {
    this.isManualDisconnect = true;
    this.clearReconnectTimer();
    if (this.socket) {
      this.socket.disconnect();
    }
  };

  // Cleanup
  destroy = () => {
    this.isManualDisconnect = true;
    this.clearReconnectTimer();
    if (this.socket) {
      this.socket.removeAllListeners();
      this.socket.disconnect();
    }
    AppState.removeEventListener('change', this.handleAppStateChange);
  };
}

// Create single instance
const socketServices = new WSService();
export default socketServices;