// src/config/constants.js
export const APP_NAME = 'PeerConnect';

export const WS_SERVER_URL = __DEV__
  ? 'ws://localhost:8080' // Use localhost for iOS simulator
  : 'ws://your-production-server.com:8080';

export const WEBRTC_CONFIG = {
  iceServers: [
    { urls: 'stun:stun.l.google.com:19302' },
    { urls: 'stun:stun1.l.google.com:19302' },
    { urls: 'stun:stun2.l.google.com:19302' },
    { urls: 'stun:stun3.l.google.com:19302' },
    { urls: 'stun:stun4.l.google.com:19302' },
  ],
  iceCandidatePoolSize: 10,
};

export const MESSAGE_TYPES = {
  TEXT: 'text',
  IMAGE: 'image',
  AUDIO: 'audio',
  VIDEO: 'video',
  FILE: 'file',
};

export const CALL_TYPES = {
  AUDIO: 'audio',
  VIDEO: 'video',
};

export const CALL_STATUS = {
  INITIATING: 'initiating',
  RINGING: 'ringing',
  ACTIVE: 'active',
  ENDED: 'ended',
  MISSED: 'missed',
  REJECTED: 'rejected',
};

export const MESSAGE_STATUS = {
  SENDING: 'sending',
  SENT: 'sent',
  DELIVERED: 'delivered',
  READ: 'read',
  FAILED: 'failed',
};

export const STORAGE_KEYS = {
  USER_SESSION: '@user_session',
  APP_SETTINGS: '@app_settings',
  CALL_SETTINGS: '@call_settings',
};

export const PERMISSION_TYPES = {
  CAMERA: 'camera',
  MICROPHONE: 'microphone',
  STORAGE: 'storage',
  NOTIFICATIONS: 'notifications',
};

export const ERRORS = {
  NETWORK_ERROR: 'Network error. Please check your connection.',
  WEBSOCKET_ERROR: 'Connection lost. Reconnecting...',
  PERMISSION_ERROR: 'Permission denied. Please enable permissions in settings.',
  MEDIA_ERROR: 'Failed to access media devices.',
  DATABASE_ERROR: 'Database error. Please restart the app.',
};
