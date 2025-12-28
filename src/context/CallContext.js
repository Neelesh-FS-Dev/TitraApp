// src/context/CallContext.js
import React, { createContext, useState, useContext, useCallback } from 'react';
import { Alert } from 'react-native';
import WebSocketService from '../api/websocket';

const CallContext = createContext();

export const useCall = () => useContext(CallContext);

export const CallProvider = ({ children }) => {
  const [incomingCall, setIncomingCall] = useState(null);
  const [activeCall, setActiveCall] = useState(null);
  const [isCallScreenVisible, setIsCallScreenVisible] = useState(false);

  const showIncomingCall = useCallback(callData => {
    setIncomingCall(callData);
    Alert.alert('Incoming Call', `${callData.callerName} is calling...`, [
      {
        text: 'Reject',
        onPress: () => rejectCall(callData),
        style: 'destructive',
      },
      {
        text: 'Accept',
        onPress: () => acceptCall(callData),
      },
    ]);
  }, []);

  const startCall = useCallback((contact, type = 'audio') => {
    setActiveCall({
      type,
      contact,
      direction: 'outgoing',
      status: 'initiating',
    });
    setIsCallScreenVisible(true);
  }, []);

  const acceptCall = useCallback(async callData => {
    setActiveCall({
      ...callData,
      direction: 'incoming',
      status: 'active',
    });
    setIncomingCall(null);
    setIsCallScreenVisible(true);

    // Send accept signal via WebSocket
    WebSocketService.sendSignal(
      'call_accept',
      {
        callId: callData.callId,
      },
      callData.callerId,
    );
  }, []);

  const rejectCall = useCallback(callData => {
    setIncomingCall(null);

    // Send reject signal via WebSocket
    WebSocketService.sendSignal(
      'call_reject',
      {
        callId: callData.callId,
        reason: 'rejected',
      },
      callData.callerId,
    );
  }, []);

  const endCall = useCallback(() => {
    if (activeCall) {
      // Send end call signal
      WebSocketService.sendSignal(
        'call_end',
        {
          callId: activeCall.callId,
        },
        activeCall.contact?.contactId || activeCall.callerId,
      );
    }

    setActiveCall(null);
    setIncomingCall(null);
    setIsCallScreenVisible(false);
  }, [activeCall]);

  const value = {
    incomingCall,
    activeCall,
    isCallScreenVisible,
    showIncomingCall,
    startCall,
    acceptCall,
    rejectCall,
    endCall,
  };

  return <CallContext.Provider value={value}>{children}</CallContext.Provider>;
};
