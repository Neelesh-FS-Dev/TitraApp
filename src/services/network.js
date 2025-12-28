// src/services/network.js
import NetInfo from '@react-native-community/netinfo';

class NetworkService {
  constructor() {
    this.isConnected = true;
    this.connectionType = 'unknown';
    this.subscription = null;
  }

  async initialize() {
    // Get initial state
    const state = await NetInfo.fetch();
    this.updateConnectionState(state);

    // Subscribe to changes
    this.subscription = NetInfo.addEventListener(
      this.updateConnectionState.bind(this),
    );
  }

  updateConnectionState(state) {
    this.isConnected = state.isConnected;
    this.connectionType = state.type;

    console.log('Network state changed:', {
      isConnected: this.isConnected,
      type: this.connectionType,
      details: state.details,
    });
  }

  getConnectionInfo() {
    return {
      isConnected: this.isConnected,
      type: this.connectionType,
      isWifi: this.connectionType === 'wifi',
      isCellular: this.connectionType === 'cellular',
    };
  }

  async checkConnectivity() {
    const state = await NetInfo.fetch();
    this.updateConnectionState(state);
    return this.isConnected;
  }

  isConnectionGoodForCalls() {
    // Determine if connection is good enough for WebRTC calls
    return (
      this.isConnected &&
      (this.connectionType === 'wifi' || this.connectionType === 'cellular')
    );
  }

  cleanup() {
    if (this.subscription) {
      this.subscription();
      this.subscription = null;
    }
  }
}

export default new NetworkService();
