// src/services/appStateManager.js - Full corrected version
import { AppState } from 'react-native';

class AppStateManager {
  constructor() {
    this.currentState = 'active';
    this.listeners = new Set();
    this.isInBackground = false;
    this.subscription = null;
  }

  initialize() {
    // Use the new AppState API
    this.subscription = AppState.addEventListener(
      'change',
      this.handleAppStateChange.bind(this),
    );
  }

  handleAppStateChange(nextAppState) {
    console.log('App state changed:', nextAppState);

    const prevState = this.currentState;
    this.currentState = nextAppState;
    this.isInBackground = nextAppState !== 'active';

    // Notify all listeners
    this.listeners.forEach(listener => {
      if (typeof listener === 'function') {
        listener(nextAppState, prevState);
      }
    });

    // Handle specific state changes
    this.handleStateTransition(prevState, nextAppState);
  }

  handleStateTransition(prevState, nextState) {
    if (prevState === 'active' && nextState !== 'active') {
      // App going to background
      this.onAppToBackground();
    } else if (prevState !== 'active' && nextState === 'active') {
      // App coming to foreground
      this.onAppToForeground();
    }
  }

  onAppToBackground() {
    console.log('App moved to background');
    // Pause non-essential operations
  }

  onAppToForeground() {
    console.log('App moved to foreground');
    // Resume operations
  }

  addListener(listener) {
    this.listeners.add(listener);
    // Return cleanup function
    return () => this.listeners.delete(listener);
  }

  removeListener(listener) {
    this.listeners.delete(listener);
  }

  getCurrentState() {
    return this.currentState;
  }

  isAppActive() {
    return this.currentState === 'active';
  }

  isAppInBackground() {
    return this.isInBackground;
  }

  cleanup() {
    // Use remove() for the new API
    if (this.subscription) {
      this.subscription.remove();
      this.subscription = null;
    }
    this.listeners.clear();
  }
}

export default new AppStateManager();
