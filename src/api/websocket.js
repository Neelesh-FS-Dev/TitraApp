// src/api/WSService.js
import io from 'socket.io-client';
import { Platform } from 'react-native';
import { SERVER_URL } from '../constants/Config';
import { storage, Token_KEY } from '../utils/storage';

class WSService {
  socket = null;
  isConnecting = false;
  connectionAttempts = 0;
  maxReconnectionAttempts = 5;
  connectionStable = false;
  disconnectCount = 0;
  token = null;

  async getToken() {
    if (!this.token) {
      this.token = await storage.getItem(Token_KEY);
    }
    return this.token;
  }

  async connect() {
    // Prevent multiple connection attempts
    if (this.socket?.connected) {
      console.log('✅ Already connected');
      return;
    }

    if (this.isConnecting) {
      console.log('⏳ Connection in progress...');
      return;
    }

    const token = await this.getToken();
    if (!token) {
      console.log('⚠️ Socket connect skipped: no token');
      return;
    }

    this.isConnecting = true;
    this.connectionAttempts++;

    console.log(`🔌 Connection attempt ${this.connectionAttempts}...`);

    // IMPORTANT: Don't close existing socket if it's still connecting
    if (this.socket && !this.socket.connected) {
      this.socket.removeAllListeners();
      this.socket.disconnect();
      this.socket = null;
    }

    // Add connection timeout
    const connectionTimeout = setTimeout(() => {
      if (this.isConnecting && !this.socket?.connected) {
        console.log('⏰ Connection timeout');
        this.isConnecting = false;
        this.socket?.disconnect();
      }
    }, 15000);

    try {
      this.socket = io(SERVER_URL, {
        auth: { token },
        reconnection: true,
        reconnectionAttempts: 5, // Limit reconnection attempts
        reconnectionDelay: 1000,
        reconnectionDelayMax: 10000,
        timeout: 20000,
        pingTimeout: 60000,
        pingInterval: 25000,
        transports: ['websocket', 'polling'], // WebSocket first

        // Add these critical options:
        autoConnect: true,
        forceNew: false, // Don't force new connection every time
        multiplex: true,

        query: {
          platform: Platform.OS,
          appVersion: '1.0.0',
          timestamp: Date.now(),
        },
      });

      this.setupEventListeners();

      // Clear timeout on successful connection
      this.socket.once('connect', () => {
        clearTimeout(connectionTimeout);
        this.isConnecting = false;
        this.connectionAttempts = 0;

        // Process any queued messages
        setTimeout(() => {
          this.processMessageQueue();
        }, 1000);
      });
    } catch (error) {
      clearTimeout(connectionTimeout);
      console.log('❌ Connection error:', error);
      this.isConnecting = false;

      // Retry with delay
      setTimeout(() => {
        if (!this.socket?.connected && this.connectionAttempts < 3) {
          this.connect();
        }
      }, 3000);
    }
  }

  getConnectionStrategy() {
    // If too many disconnections, try different strategies
    if (this.disconnectCount > 3) {
      const strategies = [
        { transports: ['polling'], upgrade: false }, // Polling only
        { transports: ['websocket'], forceNew: true }, // Fresh WebSocket
        { transports: ['polling', 'websocket'], upgrade: false }, // No upgrade
      ];
      return strategies[(this.disconnectCount - 4) % strategies.length];
    }

    // Default strategy for initial connections
    return {
      transports: ['polling', 'websocket'],
      upgrade: true,
      forceNew: false,
    };
  }

  setupEventListeners() {
    if (!this.socket) return;

    // Remove previous listeners to prevent duplicates
    this.socket.removeAllListeners();

    // Connection events
    this.socket.on('connect', () => {
      console.log('✅ Socket connected. ID:', this.socket.id);
      this.isConnecting = false;
      this.connectionAttempts = 0;
      this.connectionStable = true;

      console.log('Transport:', this.socket.io.engine.transport.name);

      // Send queued messages after connection
      setTimeout(() => {
        this.processMessageQueue();
      }, 500);
    });

    this.socket.on('connect_error', err => {
      console.log('❌ Socket connect error:', err.message);
      this.isConnecting = false;
      this.connectionStable = false;

      // Don't reconnect immediately for auth errors
      if (err.message.includes('auth') || err.message.includes('invalid')) {
        console.log('🔒 Auth error, not reconnecting');
        return;
      }

      // Retry with exponential backoff
      const delay = Math.min(
        1000 * Math.pow(2, this.connectionAttempts),
        10000,
      );
      setTimeout(() => {
        if (!this.socket?.connected && this.connectionAttempts < 3) {
          console.log(`🔄 Retrying in ${delay}ms...`);
          this.connect();
        }
      }, delay);
    });

    this.socket.on('disconnect', reason => {
      console.log('⚠️ Socket disconnected. Reason:', reason);
      this.isConnecting = false;
      this.connectionStable = false;

      // Auto-reconnect on certain disconnect reasons
      if (reason === 'io server disconnect' || reason === 'transport close') {
        const delay = 2000;
        console.log(`🔄 Will reconnect in ${delay}ms...`);
        setTimeout(() => {
          if (!this.isConnecting) {
            this.connect();
          }
        }, delay);
      }

      // For ping timeout, reconnect immediately
      if (reason === 'ping timeout') {
        console.log('⚡ Ping timeout, reconnecting...');
        setTimeout(() => {
          this.connect();
        }, 1000);
      }
    });

    // Add error listener
    this.socket.on('error', err => {
      console.log('❌ Socket error:', err.message);
    });

    // Listen for message events
    this.socket.on('message', data => {
      console.log('📨 Message received:', data);
    });

    // Listen for reconnect events
    this.socket.on('reconnect', attemptNumber => {
      console.log(`🔗 Reconnected after ${attemptNumber} attempts`);
    });

    this.socket.on('reconnect_attempt', attemptNumber => {
      console.log(`🔄 Reconnect attempt ${attemptNumber}`);
    });

    this.socket.on('reconnect_error', error => {
      console.log('❌ Reconnect error:', error.message);
    });
  }

  monitorConnection() {
    if (!this.socket) return;

    // Monitor for frequent disconnections
    const disconnectHandler = reason => {
      console.log(`⚠️ Disconnect #${++this.disconnectCount}: ${reason}`);

      // If too many disconnections, switch strategy on next connect
      if (this.disconnectCount > 3) {
        console.log(
          '🔄 Too many disconnections, will try different transport strategy...',
        );
      }
    };

    this.socket.on('disconnect', disconnectHandler);

    // Reset counter on stable connection
    this.socket.on('connect', () => {
      console.log(
        `✅ Stable connection established (${this.disconnectCount} previous disconnects)`,
      );
      setTimeout(() => {
        if (this.socket?.connected) {
          console.log('✅ Connection stable for 5 seconds');
          this.disconnectCount = 0;
          this.connectionStable = true;
        }
      }, 5000);
    });
  }

  switchTransport() {
    console.log('🔄 Switching transport strategy...');

    // Try different configurations
    const strategies = [
      { transports: ['polling'], upgrade: false }, // Polling only
      { transports: ['websocket'], forceNew: true }, // Fresh WebSocket
      { transports: ['polling', 'websocket'], upgrade: false }, // No upgrade
    ];

    // Rotate through strategies
    const strategy = strategies[this.disconnectCount % strategies.length];
    console.log('Trying strategy:', strategy);

    // Reconnect with new strategy
    this.disconnect();
    setTimeout(() => {
      this.socket = io(SERVER_URL, {
        ...this.getBaseConfig(),
        ...strategy,
      });
      this.setupEventListeners();
    }, 1000);
  }

  getBaseConfig() {
    return {
      auth: { token: this.token },
      reconnection: true,
      reconnectionAttempts: Infinity,
      reconnectionDelay: 2000,
      pingTimeout: 60000,
      pingInterval: 25000,
    };
  }
  // Add to WSService class:
  heartbeatInterval = null;

  startHeartbeat() {
    if (this.heartbeatInterval) {
      clearInterval(this.heartbeatInterval);
    }

    this.heartbeatInterval = setInterval(() => {
      if (this.socket?.connected) {
        this.socket.emit('heartbeat', {
          timestamp: Date.now(),
          userId: this.userId,
        });
      }
    }, 30000); // Send heartbeat every 30 seconds
  }

  stopHeartbeat() {
    if (this.heartbeatInterval) {
      clearInterval(this.heartbeatInterval);
      this.heartbeatInterval = null;
    }
  }

  // Call startHeartbeat() in connect event
  // Call stopHeartbeat() in disconnect event
  // Replace the current emit() method with this:
  emit(event, payload) {
    // Don't attempt reconnect if we're already trying
    if (!this.socket?.connected && this.isConnecting) {
      console.log(`⚠️ Socket is connecting, queuing message: ${event}`);
      this.queueMessage(event, payload);
      return;
    }

    if (!this.socket?.connected) {
      console.log(`⚠️ Emit failed (${event}): socket not connected`);
      this.queueMessage(event, payload);

      // Only attempt reconnect if not already attempting
      if (!this.isConnecting) {
        console.log('🔄 Attempting to reconnect...');
        this.connect();
      }
      return;
    }

    try {
      console.log(`📤 Emitting ${event} (socket: ${this.socket.id})`);
      this.socket.emit(event, payload);
    } catch (error) {
      console.log(`❌ Emit error (${event}):`, error.message);
      this.queueMessage(event, payload);
    }
  }

  on(event, cb) {
    if (!this.socket) {
      console.log(`⚠️ Cannot listen for ${event}: socket not initialized`);
      return;
    }
    this.socket.on(event, cb);
  }

  off(event, cb) {
    this.socket?.off(event, cb);
  }

  disconnect() {
    if (this.socket) {
      console.log('🔌 Disconnecting socket');
      this.socket.removeAllListeners();
      this.socket.disconnect();
      this.socket = null;
    }
    this.isConnecting = false;
    this.connectionStable = false;
  }

  isConnected() {
    return this.socket?.connected ?? false;
  }

  // Add connection status method
  getConnectionStatus() {
    return {
      isConnected: this.isConnected(),
      socketId: this.socket?.id,
      isConnecting: this.isConnecting,
      transport: this.socket?.io?.engine?.transport?.name,
      attempts: this.connectionAttempts,
      disconnectCount: this.disconnectCount,
      connectionStable: this.connectionStable,
    };
  }

  // Test method to check connection
  testConnection() {
    if (!this.socket?.connected) {
      console.log('❌ Cannot test: Socket not connected');
      return false;
    }

    const testId = `test_${Date.now()}`;
    console.log(`🧪 Sending test ping: ${testId}`);

    this.socket.emit('test_ping', { id: testId, timestamp: Date.now() });

    return new Promise(resolve => {
      const timeout = setTimeout(() => {
        this.socket.off('test_pong', pongHandler);
        resolve(false);
      }, 5000);

      const pongHandler = data => {
        if (data.id === testId) {
          clearTimeout(timeout);
          this.socket.off('test_pong', pongHandler);
          console.log(`✅ Test successful: ${Date.now() - data.timestamp}ms`);
          resolve(true);
        }
      };

      this.socket.on('test_pong', pongHandler);
    });
  }

  // Message queue for when disconnected
  messageQueue = [];

  queueMessage(event, payload) {
    console.log(`📝 Queueing message (${event}) for later delivery`);
    this.messageQueue.push({ event, payload, timestamp: Date.now() });

    // Limit queue size
    if (this.messageQueue.length > 50) {
      this.messageQueue = this.messageQueue.slice(-50);
    }
  }

  processMessageQueue() {
    if (!this.socket?.connected || this.messageQueue.length === 0) {
      return;
    }

    console.log(`📤 Processing ${this.messageQueue.length} queued messages`);

    // Send all queued messages
    this.messageQueue.forEach(({ event, payload }) => {
      this.emit(event, payload);
    });

    // Clear queue
    this.messageQueue = [];
  }
}

export default new WSService();
