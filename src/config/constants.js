// src/config/constants.js
export const APP_NAME = 'PeerConnect';

// export const WS_SERVER_URL = __DEV__
//   ? 'ws://localhost:8080' // Use localhost for iOS simulator
//   : 'ws://your-production-server.com:8080';

import { getApp } from '@react-native-firebase/app';
import { getMessaging } from '@react-native-firebase/messaging';

export const SERVER_URL = 'http://16.171.152.187:3009';
export const WS_SERVER_URL = `${SERVER_URL}/api/titra/`;
const app = getApp();
export const messaging = getMessaging(app);
export const aws_options = {
  keyPrefix: 'uploads/',
  bucket: 'titra-bucket',
  region: 'eu-north-1',
  accessKey: 'AKIASYF6MF4HBCK4BCNM',
  secretKey: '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',
  successActionStatus: 201,
};

// Google API Configuration
export const GOOGLE_PLACES_API_KEY = 'AIzaSyDK6xDsgrab0VzbnLeEVT1rJHsz2k1mA1c'; // Replace with your actual Google API key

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
