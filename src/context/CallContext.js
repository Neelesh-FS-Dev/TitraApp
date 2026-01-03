// src/context/CallContext.js
import React, {
  createContext,
  useState,
  useContext,
  useCallback,
  useRef,
} from 'react';
import { Alert, Vibration, Platform } from 'react-native';
import WebSocketService from '../api/websocket';
import AudioService from '../services/audioService';
import InCallManagerService from '../services/incallManager';
import PermissionsService from '../services/permissions';
import { generateId } from '../utils/helpers';

const CallContext = createContext();

export const useCall = () => useContext(CallContext);

export const CallProvider = ({ children }) => {
  const [incomingCall, setIncomingCall] = useState(null);
  const [activeCall, setActiveCall] = useState(null);
  const [isCallScreenVisible, setIsCallScreenVisible] = useState(false);
  const callTimeoutRef = useRef(null);

  // Initialize InCallManager
  React.useEffect(() => {
    InCallManagerService.initialize();
    return () => {
      InCallManagerService.cleanup();
    };
  }, []);

  // Setup WebSocket handlers for call signaling
  React.useEffect(() => {
    WebSocketService.registerHandler('call_offer', handleCallOffer);
    WebSocketService.registerHandler('call_answer', handleCallAnswer);
    WebSocketService.registerHandler('call_ice_candidate', handleIceCandidate);
    WebSocketService.registerHandler('call_end', handleCallEnd);
    WebSocketService.registerHandler('call_reject', handleCallReject);

    return () => {
      WebSocketService.messageHandlers.delete('call_offer');
      WebSocketService.messageHandlers.delete('call_answer');
      WebSocketService.messageHandlers.delete('call_ice_candidate');
      WebSocketService.messageHandlers.delete('call_end');
      WebSocketService.messageHandlers.delete('call_reject');
    };
  }, []);

  const handleCallOffer = useCallback(async signal => {
    const { offer, type } = signal.data;
    const { sender: callerId, data: callerData } = signal;

    console.log('Incoming call offer:', { callerId, type });

    // Create call data
    const callData = {
      callId: signal.id,
      callerId,
      callerName: callerData?.name || 'Unknown',
      type: type || 'audio',
      offer,
      timestamp: signal.timestamp,
    };

    // Show incoming call UI
    setIncomingCall(callData);

    // Play ringtone
    AudioService.playRingtone('incoming');

    // Vibrate on Android
    if (Platform.OS === 'android') {
      Vibration.vibrate([1000, 1000], true);
    }

    // Auto reject after 45 seconds
    callTimeoutRef.current = setTimeout(() => {
      if (incomingCall?.callId === callData.callId) {
        rejectCall(callData);
      }
    }, 45000);
  }, []);

  const handleCallAnswer = useCallback(
    signal => {
      console.log('Received call answer:', signal);
      const { answer } = signal.data;

      if (activeCall && activeCall.callId === signal.id) {
        // Pass answer to WebRTC hook
        if (activeCall.onAnswerReceived) {
          activeCall.onAnswerReceived(answer);
        }
      }
    },
    [activeCall],
  );

  const handleIceCandidate = useCallback(
    signal => {
      console.log('Received ICE candidate:', signal);
      const candidate = signal.data;

      if (activeCall && activeCall.onIceCandidate) {
        activeCall.onIceCandidate(candidate);
      }
    },
    [activeCall],
  );

  const handleCallEnd = useCallback(signal => {
    console.log('Received call end:', signal);

    // Stop audio and cleanup
    AudioService.stopRingtone();
    if (Platform.OS === 'android') {
      Vibration.cancel();
    }

    // Update UI
    setIncomingCall(null);
    setActiveCall(null);
    setIsCallScreenVisible(false);

    Alert.alert('Call Ended', 'The other party ended the call');
  }, []);

  const handleCallReject = useCallback(
    signal => {
      console.log('Call rejected:', signal);

      AudioService.stopRingtone();
      if (Platform.OS === 'android') {
        Vibration.cancel();
      }

      if (activeCall) {
        setActiveCall(null);
        setIsCallScreenVisible(false);
        Alert.alert('Call Rejected', 'The other party rejected your call');
      }

      setIncomingCall(null);
    },
    [activeCall],
  );

  const startCall = useCallback(async (contact, type = 'audio') => {
    try {
      // Check permissions
      const permissions = await PermissionsService.requestCallPermissions();
      if (!permissions.allGranted) {
        Alert.alert(
          'Permissions Required',
          'Please grant camera and microphone permissions to make calls',
          [
            { text: 'Cancel', style: 'cancel' },
            {
              text: 'Open Settings',
              onPress: () => PermissionsService.openAppSettings(),
            },
          ],
        );
        return false;
      }

      const callId = generateId();

      // Setup call data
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

      // Play ringback tone
      AudioService.playRingtone('outgoing');

      console.log('Starting call:', callData);
      return callData;
    } catch (error) {
      console.error('Failed to start call:', error);
      Alert.alert('Error', 'Failed to start call. Please try again.');
      return false;
    }
  }, []);

  const acceptCall = useCallback(async () => {
    if (!incomingCall) return false;

    try {
      // Check permissions
      const permissions = await PermissionsService.requestCallPermissions();
      if (!permissions.allGranted) {
        Alert.alert(
          'Permissions Required',
          'Please grant camera and microphone permissions to accept calls',
          [
            { text: 'Cancel', style: 'cancel' },
            {
              text: 'Open Settings',
              onPress: () => PermissionsService.openAppSettings(),
            },
          ],
        );
        return false;
      }

      // Stop ringtone and vibration
      AudioService.stopRingtone();
      if (Platform.OS === 'android') {
        Vibration.cancel();
      }

      // Clear timeout
      if (callTimeoutRef.current) {
        clearTimeout(callTimeoutRef.current);
        callTimeoutRef.current = null;
      }

      // Update call data
      const acceptedCall = {
        ...incomingCall,
        direction: 'incoming',
        status: 'connecting',
        startedAt: Date.now(),
      };

      setActiveCall(acceptedCall);
      setIncomingCall(null);
      setIsCallScreenVisible(true);

      console.log('Accepted call:', acceptedCall);
      return acceptedCall;
    } catch (error) {
      console.error('Failed to accept call:', error);
      return false;
    }
  }, [incomingCall]);

  const rejectCall = useCallback(() => {
    if (!incomingCall) return;

    // Stop ringtone and vibration
    AudioService.stopRingtone();
    if (Platform.OS === 'android') {
      Vibration.cancel();
    }

    // Clear timeout
    if (callTimeoutRef.current) {
      clearTimeout(callTimeoutRef.current);
      callTimeoutRef.current = null;
    }

    // Send reject signal
    WebSocketService.sendSignal(
      'call_reject',
      {
        callId: incomingCall.callId,
        reason: 'rejected',
      },
      incomingCall.callerId,
    );

    setIncomingCall(null);
    console.log('Call rejected');
  }, [incomingCall]);

  const endCall = useCallback(() => {
    // Stop all audio
    AudioService.stopRingtone();
    AudioService.enableSpeaker(false);

    if (Platform.OS === 'android') {
      Vibration.cancel();
    }

    // Clear timeout
    if (callTimeoutRef.current) {
      clearTimeout(callTimeoutRef.current);
      callTimeoutRef.current = null;
    }

    // Send end signal if call is active
    if (activeCall) {
      WebSocketService.sendSignal(
        'call_end',
        {
          callId: activeCall.callId,
          duration: Date.now() - (activeCall.startedAt || Date.now()),
        },
        activeCall.contact?.contactId || activeCall.callerId,
      );
    }

    // Reset state
    setActiveCall(null);
    setIncomingCall(null);
    setIsCallScreenVisible(false);

    console.log('Call ended');
  }, [activeCall]);

  const updateActiveCall = useCallback(updates => {
    setActiveCall(prev => (prev ? { ...prev, ...updates } : null));
  }, []);

  const value = {
    // State
    incomingCall,
    activeCall,
    isCallScreenVisible,

    // Actions
    startCall,
    acceptCall,
    rejectCall,
    endCall,
    updateActiveCall,

    // Callbacks for WebRTC
    setCallHandlers: handlers => {
      setActiveCall(prev =>
        prev
          ? {
              ...prev,
              onAnswerReceived: handlers.onAnswerReceived,
              onIceCandidate: handlers.onIceCandidate,
            }
          : null,
      );
    },
  };

  return <CallContext.Provider value={value}>{children}</CallContext.Provider>;
};
