// src/context/CallContext.js
import React, {
  createContext,
  useState,
  useContext,
  useCallback,
  useEffect,
  useRef,
} from 'react';
import { Alert, Vibration, Platform } from 'react-native';

import WSService from '../api/websocket';
import AudioService from '../services/audioService';
import InCallManagerService from '../services/incallManager';
import PermissionsService from '../services/permissions';
import { generateId } from '../utils/helpers';

const CallContext = createContext(null);
export const useCall = () => useContext(CallContext);

export const CallProvider = ({ children }) => {
  const [incomingCall, setIncomingCall] = useState(null);
  const [activeCall, setActiveCall] = useState(null);
  const [isCallScreenVisible, setIsCallScreenVisible] = useState(false);

  const callTimeoutRef = useRef(null);

  /* ================= INCALL MANAGER ================= */

  useEffect(() => {
    InCallManagerService.initialize();
    return () => InCallManagerService.cleanup();
  }, []);

  /* ================= SOCKET HANDLERS ================= */

  const handleCallOffer = useCallback(async signal => {
    const { offer, type } = signal.data;
    const callerId = signal.sender;
    const callerName = signal.data?.callerName || 'Unknown';

    console.log('📞 Incoming call offer', signal);

    const callData = {
      callId: signal.id,
      callerId,
      callerName,
      type: type || 'audio',
      offer,
      timestamp: signal.timestamp,
    };

    setIncomingCall(callData);
    AudioService.playRingtone('incoming');

    if (Platform.OS === 'android') {
      Vibration.vibrate([1000, 1000], true);
    }

    callTimeoutRef.current = setTimeout(() => {
      rejectCall(callData);
    }, 45000);
  }, []);

  const handleCallAnswer = useCallback(
    signal => {
      const { answer } = signal.data;
      if (activeCall?.callId === signal.id) {
        activeCall.onAnswerReceived?.(answer);
      }
    },
    [activeCall],
  );

  const handleIceCandidate = useCallback(
    signal => {
      if (activeCall?.onIceCandidate) {
        activeCall.onIceCandidate(signal.data);
      }
    },
    [activeCall],
  );

  const handleCallEnd = useCallback(() => {
    cleanupCallState();
    Alert.alert('Call Ended', 'The other party ended the call');
  }, []);

  const handleCallReject = useCallback(() => {
    cleanupCallState();
    Alert.alert('Call Rejected', 'The other party rejected your call');
  }, []);

  /* ================= REGISTER SOCKET EVENTS ================= */

  useEffect(() => {
    WSService.on('call_offer', handleCallOffer);
    WSService.on('call_answer', handleCallAnswer);
    WSService.on('call_ice_candidate', handleIceCandidate);
    WSService.on('call_end', handleCallEnd);
    WSService.on('call_reject', handleCallReject);

    return () => {
      WSService.off('call_offer', handleCallOffer);
      WSService.off('call_answer', handleCallAnswer);
      WSService.off('call_ice_candidate', handleIceCandidate);
      WSService.off('call_end', handleCallEnd);
      WSService.off('call_reject', handleCallReject);
    };
  }, [
    handleCallOffer,
    handleCallAnswer,
    handleIceCandidate,
    handleCallEnd,
    handleCallReject,
  ]);

  /* ================= HELPERS ================= */

  const cleanupCallState = () => {
    AudioService.stopRingtone();
    AudioService.enableSpeaker(false);

    if (Platform.OS === 'android') {
      Vibration.cancel();
    }

    if (callTimeoutRef.current) {
      clearTimeout(callTimeoutRef.current);
      callTimeoutRef.current = null;
    }

    setIncomingCall(null);
    setActiveCall(null);
    setIsCallScreenVisible(false);
  };

  /* ================= ACTIONS ================= */

  const startCall = useCallback(async (contact, type = 'audio') => {
    const permissions = await PermissionsService.requestCallPermissions();
    if (!permissions.allGranted) {
      Alert.alert('Permissions Required');
      return false;
    }

    const callId = generateId();
    const callData = {
      callId,
      contact,
      type,
      direction: 'outgoing',
      status: 'initiating',
      startedAt: Date.now(),
    };

    setActiveCall(callData);
    setIsCallScreenVisible(true);

    AudioService.playRingtone('outgoing');

    WSService.emit('call_offer', {
      callId,
      receiverId: contact.contactId,
      type,
    });

    return callData;
  }, []);

  const acceptCall = useCallback(async () => {
    if (!incomingCall) return false;

    const permissions = await PermissionsService.requestCallPermissions();
    if (!permissions.allGranted) return false;

    cleanupCallState();

    const acceptedCall = {
      ...incomingCall,
      direction: 'incoming',
      status: 'connecting',
      startedAt: Date.now(),
    };

    setActiveCall(acceptedCall);
    setIsCallScreenVisible(true);

    WSService.emit('call_answer', {
      callId: acceptedCall.callId,
      answer: acceptedCall.answer,
      receiverId: acceptedCall.callerId,
    });

    return acceptedCall;
  }, [incomingCall]);

  const rejectCall = useCallback(call => {
    if (!call) return;

    WSService.emit('call_reject', {
      callId: call.callId,
      receiverId: call.callerId,
    });

    cleanupCallState();
  }, []);

  const endCall = useCallback(() => {
    if (activeCall) {
      WSService.emit('call_end', {
        callId: activeCall.callId,
        receiverId: activeCall.contact?.contactId || activeCall.callerId,
        duration: Date.now() - activeCall.startedAt,
      });
    }

    cleanupCallState();
  }, [activeCall]);

  const updateActiveCall = useCallback(updates => {
    setActiveCall(prev => (prev ? { ...prev, ...updates } : null));
  }, []);

  /* ================= CONTEXT VALUE ================= */

  return (
    <CallContext.Provider
      value={{
        incomingCall,
        activeCall,
        isCallScreenVisible,
        startCall,
        acceptCall,
        rejectCall,
        endCall,
        updateActiveCall,
        setCallHandlers: handlers =>
          setActiveCall(prev =>
            prev
              ? {
                  ...prev,
                  onAnswerReceived: handlers.onAnswerReceived,
                  onIceCandidate: handlers.onIceCandidate,
                }
              : null,
          ),
      }}
    >
      {children}
    </CallContext.Provider>
  );
};
