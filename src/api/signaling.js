/* eslint-disable no-undef */
import { generateId } from '../utils/helpers';
// src/api/signaling.js
export const SIGNALING_TYPES = {
  // Authentication
  IDENTIFY: 'identify',
  AUTH_RESPONSE: 'auth_response',

  // Messaging
  MESSAGE: 'message',
  MESSAGE_ACK: 'message_ack',
  TYPING: 'typing',
  READ_RECEIPT: 'read_receipt',

  // Call Signaling
  CALL_OFFER: 'call_offer',
  CALL_ANSWER: 'call_answer',
  CALL_ICE_CANDIDATE: 'call_ice_candidate',
  CALL_END: 'call_end',
  CALL_REJECT: 'call_reject',

  // Presence
  USER_ONLINE: 'user_online',
  USER_OFFLINE: 'user_offline',
  HEARTBEAT: 'heartbeat',
};

// Message structure
export const createSignal = (type, data, sender, receiver) => ({
  type,
  data,
  sender,
  receiver,
  timestamp: Date.now(),
  id: generateId(), // ← CORRECTED
});

// Example signaling flow
export const SignalingHandler = {
  handleMessage: (signal, context) => {
    switch (signal.type) {
      case SIGNALING_TYPES.MESSAGE:
        handleIncomingMessage(signal, context);
        break;
      case SIGNALING_TYPES.CALL_OFFER:
        handleCallOffer(signal, context);
        break;
      case SIGNALING_TYPES.CALL_ANSWER:
        handleCallAnswer(signal, context);
        break;
      case SIGNALING_TYPES.CALL_ICE_CANDIDATE:
        handleIceCandidate(signal, context);
        break;
    }
  },
};
