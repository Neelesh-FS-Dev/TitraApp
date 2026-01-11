import io from "socket.io-client";
import { SERVER_URL } from "@src/constants/Config";

class WSService {
  constructor() {
    this.socket = null;
    this.isConnecting = false;
    this.reconnectAttempts = 0;
    this.maxReconnectAttempts = Infinity; // Keep trying forever
    this.reconnectDelay = 1000; // Start with 1 second
    this.maxReconnectDelay = 10000; // Max 10 seconds
    this.reconnectTimer = null;
    this.isManualDisconnect = false;
  }

  initializeSocket = async () => {
    try {
      if (this.socket?.connected) {
        console.log("Socket already connected");
        return;
      }

      if (this.isConnecting) {
        console.log("Socket connection already in progress");
        return;
      }

      this.isConnecting = true;
      this.isManualDisconnect = false;

      // Clean up existing socket if any
      if (this.socket) {
        this.socket.removeAllListeners();
        this.socket.disconnect();
      }

      this.socket = io(SERVER_URL, {
        transports: ["websocket"],
        jsonp: false,
        timeout: 10000,
        reconnection: false, // We'll handle reconnection manually for better control
        forceNew: true,
      });

      this.setupEventListeners();
      this.socket.connect();
    } catch (error) {
      console.log("Socket initialization error:", error);
      this.isConnecting = false;
      this.handleReconnection();
    }
  };

  setupEventListeners = () => {
    this.socket.on("connect", () => {
      console.log("=== Socket connected ===");
      this.isConnecting = false;
      this.reconnectAttempts = 0;
      this.reconnectDelay = 1000;
      this.clearReconnectTimer();
    });

    this.socket.on("connect_error", (err) => {
      console.log("Socket connection error:", err);
      this.isConnecting = false;
      // Immediately attempt reconnection on connection error
      this.handleReconnection();
    });

    this.socket.on("disconnect", (reason) => {
      console.log("=== Socket disconnected ===", reason);
      this.isConnecting = false;

      // Only attempt reconnection if it wasn't a manual disconnect
      if (!this.isManualDisconnect && reason !== "io client disconnect") {
        console.log("Attempting immediate reconnection...");
        // Immediately attempt reconnection when disconnected
        this.handleReconnection();
      }
    });

    this.socket.on("error", (data) => {
      console.log("Socket error:", data);
    });
  };

  handleReconnection = () => {
    if (this.isManualDisconnect || this.isConnecting) {
      return;
    }

    if (this.reconnectAttempts >= this.maxReconnectAttempts) {
      console.log("Max reconnection attempts reached");
      return;
    }

    this.clearReconnectTimer();

    this.reconnectAttempts++;

    // Use exponential backoff, but start immediately on first attempt
    const delay =
      this.reconnectAttempts === 1
        ? 0 // First reconnection attempt is immediate (0ms delay)
        : Math.min(
            this.reconnectDelay * Math.pow(2, this.reconnectAttempts - 2),
            this.maxReconnectDelay
          );

    console.log(
      `Reconnection attempt ${this.reconnectAttempts}/${
        this.maxReconnectAttempts === Infinity ? "∞" : this.maxReconnectAttempts
      } in ${delay}ms`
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

  // Public methods
  emit(event, data = {}) {
    if (this.isConnected()) {
      this.socket.emit(event, data);
    } else {
      console.log(
        "Socket not connected, attempting reconnection and queuing event:",
        event
      );
      // Attempt to reconnect immediately
      if (!this.isConnecting) {
        this.initializeSocket();
      }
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
  };
}

const socketServices = new WSService();
export default socketServices;
