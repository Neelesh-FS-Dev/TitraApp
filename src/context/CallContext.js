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

  // We use a Ref for activeCall to ensure socket listeners always have the latest state
  // without needing to re-bind the listener every time a property changes.
  const activeCallRef = useRef(null);
  const callTimeoutRef = useRef(null);

  useEffect(() => {
    InCallManagerService.initialize();
    return () => {
      stopRinging();
      InCallManagerService.cleanup();
    };
  }, []);

  /* ================= HELPERS ================= */

  const stopRinging = useCallback(() => {
    AudioService.stopRingtone();
    if (Platform.OS === 'android') Vibration.cancel();
    if (callTimeoutRef.current) {
      clearTimeout(callTimeoutRef.current);
      callTimeoutRef.current = null;
    }
  }, []);

  const cleanupCallState = useCallback(() => {
    stopRinging();
    AudioService.enableSpeaker(false);
    setIncomingCall(null);
    setActiveCall(null);
    activeCallRef.current = null;
    setIsCallScreenVisible(false);
  }, [stopRinging]);

  /* ================= SOCKET HANDLERS ================= */

  const handleCallOffer = useCallback(
    signal => {
      if (activeCallRef.current || incomingCall) {
        // Logic for "Busy" signal could go here
        return;
      }

      const callData = {
        callId: signal.id,
        callerId: signal.sender,
        callerName: signal.data?.callerName || 'Unknown',
        type: signal.data?.type || 'audio',
        offer: signal.data?.offer,
        timestamp: signal.timestamp,
      };

      setIncomingCall(callData);
      AudioService.playRingtone('incoming');
      if (Platform.OS === 'android') Vibration.vibrate([1000, 1000], true);

      callTimeoutRef.current = setTimeout(() => {
        WSService.emit('call_timeout', {
          callId: callData.callId,
          receiverId: callData.callerId,
        });
        cleanupCallState();
      }, 45000);
    },
    [incomingCall, cleanupCallState],
  );

  const handleCallAnswer = useCallback(signal => {
    if (activeCallRef.current?.callId === signal.id) {
      activeCallRef.current.onAnswerReceived?.(signal.data.answer);
    }
  }, []);

  const handleIceCandidate = useCallback(signal => {
    if (activeCallRef.current?.callId === signal.id) {
      activeCallRef.current.onIceCandidate?.(signal.data);
    }
  }, []);

  /* ================= REGISTRATION ================= */

  useEffect(() => {
    const events = {
      call_offer: handleCallOffer,
      call_answer: handleCallAnswer,
      call_ice_candidate: handleIceCandidate,
      call_end: cleanupCallState,
      call_reject: () => {
        cleanupCallState();
        Alert.alert('Call Rejected', 'The other party rejected the call');
      },
    };

    // Object.entries(events).forEach(([ev, fn]) => WSService.on(ev, fn));
    return () => Object.keys(events).forEach(ev => WSService.off(ev));
  }, [handleCallOffer, handleCallAnswer, handleIceCandidate, cleanupCallState]);

  /* ================= ACTIONS ================= */

  const startCall = useCallback(async (contact, type = 'audio') => {
    const { allGranted } = await PermissionsService.requestCallPermissions();
    if (!allGranted) return Alert.alert('Permissions Required');

    const callId = generateId();
    const callData = {
      callId,
      contact,
      type,
      direction: 'outgoing',
      status: 'initiating',
      startedAt: Date.now(),
    };

    activeCallRef.current = callData;
    setActiveCall(callData);
    setIsCallScreenVisible(true);
    AudioService.playRingtone('outgoing');

    WSService.emit('call_offer', {
      callId,
      receiverId: contact.contactId,
      type,
    });
  }, []);

  const acceptCall = useCallback(async () => {
    if (!incomingCall) return;

    const { allGranted } = await PermissionsService.requestCallPermissions();
    if (!allGranted) return;

    const acceptedCall = {
      ...incomingCall,
      direction: 'incoming',
      status: 'connecting',
      startedAt: Date.now(),
    };

    stopRinging();
    activeCallRef.current = acceptedCall;
    setActiveCall(acceptedCall);
    setIsCallScreenVisible(true);

    WSService.emit('call_answer', {
      callId: acceptedCall.callId,
      receiverId: acceptedCall.callerId,
    });
  }, [incomingCall, stopRinging]);

  const endCall = useCallback(() => {
    if (activeCallRef.current) {
      WSService.emit('call_end', {
        callId: activeCallRef.current.callId,
        receiverId:
          activeCallRef.current.contact?.contactId ||
          activeCallRef.current.callerId,
      });
    }
    cleanupCallState();
  }, [cleanupCallState]);

  return (
    <CallContext.Provider
      value={{
        incomingCall,
        activeCall,
        isCallScreenVisible,
        startCall,
        acceptCall,
        endCall,
        rejectCall: cleanupCallState,
        setCallHandlers: handlers => {
          if (activeCallRef.current) {
            activeCallRef.current.onAnswerReceived = handlers.onAnswerReceived;
            activeCallRef.current.onIceCandidate = handlers.onIceCandidate;
          }
        },
      }}
    >
      {children}
    </CallContext.Provider>
  );
};
