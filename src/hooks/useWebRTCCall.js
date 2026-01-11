// src/hooks/useWebRTCCall.js
import { useState, useRef, useCallback, useEffect } from 'react';
import {
  mediaDevices,
  RTCPeerConnection,
  RTCSessionDescription,
  RTCIceCandidate,
  MediaStream,
} from 'react-native-webrtc';
import socketServices from '../services/socketService';
import { useCall } from '../context/CallContext'; // Keep if you still use CallContext
import { WEBRTC_CONFIG } from '../config/constants';
import AudioService from '../services/audioService';

const useWebRTCCall = () => {
  const [localStream, setLocalStream] = useState(null);
  const [remoteStream, setRemoteStream] = useState(null);
  const [callState, setCallState] = useState('idle'); // idle, connecting, ringing, connected, ended
  const [isMuted, setIsMuted] = useState(false);
  const [isSpeakerOn, setIsSpeakerOn] = useState(false);
  const [isVideoOn, setIsVideoOn] = useState(true);
  const [isFrontCamera, setIsFrontCamera] = useState(true);

  const peerConnection = useRef(null);
  const { activeCall, updateActiveCall, endCall: contextEndCall } = useCall(); // ✅ RENAMED: contextEndCall

  // ✅ ADDED: Socket event handlers
  const [socketConnected, setSocketConnected] = useState(false);

  // Socket event emitters
  const sendCallOffer = useCallback((remoteUserId, offer, callType = 'audio') => {
    const data = {
      to: remoteUserId,
      offer,
      callType,
      timestamp: Date.now()
    };
    
    const success = socketServices.emit('call:offer', data);
    
    if (!success) {
      console.warn('Failed to send call offer, socket not connected');
    }
    
    return success;
  }, []);

  const sendCallAnswer = useCallback((remoteUserId, answer) => {
    const data = {
      to: remoteUserId,
      answer,
      timestamp: Date.now()
    };
    
    const success = socketServices.emit('call:answer', data);
    
    if (!success) {
      console.warn('Failed to send call answer, socket not connected');
    }
    
    return success;
  }, []);

  const sendIceCandidate = useCallback((remoteUserId, candidate) => {
    const data = {
      to: remoteUserId,
      candidate,
      timestamp: Date.now()
    };
    
    const success = socketServices.emit('call:ice-candidate', data);
    
    if (!success) {
      console.warn('Failed to send ICE candidate, socket not connected');
    }
    
    return success;
  }, []);

  // ✅ ADDED: Setup socket listeners
  useEffect(() => {
    // Listen for incoming call events
    const handleIncomingCall = (data) => {
      console.log('Incoming call received:', data);
      // Handle this in your component with a callback or Redux
    };

    const handleCallAnswer = (data) => {
      console.log('Call answer received:', data);
      if (data.answer && peerConnection.current) {
        handleRemoteAnswer(data.answer);
      }
    };

    const handleCallIceCandidate = (data) => {
      console.log('Remote ICE candidate received:', data);
      if (data.candidate) {
        addIceCandidate(data.candidate);
      }
    };

    const handleCallEnd = (data) => {
      console.log('Call ended by remote:', data);
      cleanupCall();
      
      // Call context end call if available
      if (contextEndCall) {
        contextEndCall();
      }
    };

    const handleSocketConnect = () => {
      console.log('Socket connected for WebRTC');
      setSocketConnected(true);
    };

    const handleSocketDisconnect = () => {
      console.log('Socket disconnected for WebRTC');
      setSocketConnected(false);
      
      // If in a call when socket disconnects
      if (callState === 'connected' || callState === 'ringing') {
        console.log('Call interrupted due to socket disconnect');
        cleanupCall();
        
        if (contextEndCall) {
          contextEndCall();
        }
      }
    };

    // Register socket listeners
    socketServices.on('call:offer', handleIncomingCall);
    socketServices.on('call:answer', handleCallAnswer);
    socketServices.on('call:ice-candidate', handleCallIceCandidate);
    socketServices.on('call:end', handleCallEnd);
    socketServices.on('connect', handleSocketConnect);
    socketServices.on('disconnect', handleSocketDisconnect);

    // Ensure socket is connected
    if (!socketServices.isConnected()) {
      socketServices.connect().catch(err => {
        console.warn('Failed to connect socket for WebRTC:', err);
      });
    } else {
      setSocketConnected(true);
    }

    // Cleanup
    return () => {
      socketServices.off('call:offer', handleIncomingCall);
      socketServices.off('call:answer', handleCallAnswer);
      socketServices.off('call:ice-candidate', handleCallIceCandidate);
      socketServices.off('call:end', handleCallEnd);
      socketServices.off('connect', handleSocketConnect);
      socketServices.off('disconnect', handleSocketDisconnect);
    };
  }, [callState, contextEndCall]); // ✅ ADDED: contextEndCall to dependencies

  const createPeerConnection = useCallback(() => {
    const pc = new RTCPeerConnection(WEBRTC_CONFIG);

    console.log('Creating peer connection with config:', WEBRTC_CONFIG);

    // Add local stream tracks if available
    if (localStream) {
      localStream.getTracks().forEach(track => {
        console.log('Adding local track:', track.kind);
        pc.addTrack(track, localStream);
      });
    }

    // Handle remote stream
    pc.ontrack = event => {
      console.log('Received remote track:', event.track.kind);
      if (event.streams && event.streams[0]) {
        setRemoteStream(event.streams[0]);
      }
    };

    // Handle ICE candidates
    pc.onicecandidate = event => {
      if (event.candidate && activeCall) {
        console.log('Local ICE candidate:', event.candidate);
        const receiverId = activeCall.contact?.contactId || activeCall.callerId;
        sendIceCandidate(receiverId, event.candidate);
      }
    };

    // Handle connection state changes
    pc.onconnectionstatechange = () => {
      console.log('Connection state:', pc.connectionState);
      switch (pc.connectionState) {
        case 'connected':
          setCallState('connected');
          if (updateActiveCall) {
            updateActiveCall({ status: 'connected' });
          }
          AudioService.stopRingtone();
          break;
        case 'disconnected':
        case 'failed':
        case 'closed':
          console.log('Call disconnected, ending call');
          if (contextEndCall) {
            contextEndCall();
          }
          break;
      }
    };

    // Handle ICE connection state
    pc.oniceconnectionstatechange = () => {
      console.log('ICE connection state:', pc.iceConnectionState);
    };

    // Handle signaling state
    pc.onsignalingstatechange = () => {
      console.log('Signaling state:', pc.signalingState);
    };

    peerConnection.current = pc;
    return pc;
  }, [localStream, activeCall, sendIceCandidate, updateActiveCall, contextEndCall]);

  const setupLocalMedia = useCallback(
    async (isVideo = true) => {
      try {
        let stream;

        if (isVideo) {
          stream = await mediaDevices.getUserMedia({
            audio: true,
            video: {
              facingMode: isFrontCamera ? 'user' : 'environment',
              width: { ideal: 640 },
              height: { ideal: 480 },
              frameRate: { ideal: 30 },
            },
          });
        } else {
          stream = await mediaDevices.getUserMedia({
            audio: true,
            video: false,
          });
        }

        console.log('Local media stream created:', {
          audio: stream.getAudioTracks().length,
          video: stream.getVideoTracks().length,
        });

        setLocalStream(stream);
        setIsVideoOn(isVideo);
        return stream;
      } catch (error) {
        console.error('Failed to get local media:', error);
        throw error;
      }
    },
    [isFrontCamera],
  );

  const startCall = useCallback(
    async (remoteUserId, callType = 'audio') => {
      try {
        // Check socket connection first
        if (!socketServices.isConnected() && !socketConnected) {
          console.warn('Socket not connected, attempting to connect...');
          try {
            await socketServices.connect();
          } catch (err) {
            console.error('Failed to connect socket for call:', err);
            throw new Error('Cannot establish connection');
          }
        }

        setCallState('connecting');

        // Setup audio mode
        await AudioService.configureAudioMode(callType);

        // Get local media
        const stream = await setupLocalMedia(callType === 'video');

        // Create peer connection
        const pc = createPeerConnection();

        // Create offer
        const offer = await pc.createOffer({
          offerToReceiveAudio: true,
          offerToReceiveVideo: callType === 'video',
        });

        await pc.setLocalDescription(offer);

        // Send offer via WebSocket
        const sent = sendCallOffer(remoteUserId, offer, callType);
        
        if (!sent) {
          console.warn('Call offer queued, will be sent when socket reconnects');
        }

        setCallState('ringing');

        return { success: true, pc, offer, callId: `${remoteUserId}_${Date.now()}` };
      } catch (error) {
        console.error('Failed to start call:', error);
        setCallState('idle');
        cleanupCall();
        throw error;
      }
    },
    [setupLocalMedia, createPeerConnection, sendCallOffer, socketConnected],
  );

  const acceptCall = useCallback(
    async (offer, remoteUserId, callType = 'audio') => {
      try {
        // Check socket connection
        if (!socketServices.isConnected() && !socketConnected) {
          console.warn('Socket not connected for accepting call');
        }

        setCallState('connecting');

        // Setup audio mode
        await AudioService.configureAudioMode(callType);

        // Get local media
        const stream = await setupLocalMedia(callType === 'video');

        // Create peer connection
        const pc = createPeerConnection();

        // Set remote description
        await pc.setRemoteDescription(new RTCSessionDescription(offer));

        // Create answer
        const answer = await pc.createAnswer();
        await pc.setLocalDescription(answer);

        // Send answer via WebSocket
        const sent = sendCallAnswer(remoteUserId, answer);
        
        if (!sent) {
          console.warn('Call answer queued, will be sent when socket reconnects');
        }

        setCallState('connected');

        return { success: true, answer, pc, callId: `${remoteUserId}_${Date.now()}` };
      } catch (error) {
        console.error('Failed to accept call:', error);
        setCallState('idle');
        cleanupCall();
        throw error;
      }
    },
    [setupLocalMedia, createPeerConnection, sendCallAnswer, socketConnected],
  );

  const handleRemoteAnswer = useCallback(async answer => {
    if (peerConnection.current) {
      try {
        await peerConnection.current.setRemoteDescription(
          new RTCSessionDescription(answer),
        );
        setCallState('connected');
        AudioService.stopRingtone();
        console.log('Remote answer handled successfully');
      } catch (error) {
        console.error('Failed to handle remote answer:', error);
      }
    } else {
      console.warn('No peer connection when receiving remote answer');
    }
  }, []);

  const addIceCandidate = useCallback(async candidate => {
    if (peerConnection.current && candidate) {
      try {
        await peerConnection.current.addIceCandidate(
          new RTCIceCandidate(candidate),
        );
        console.log('Added remote ICE candidate');
      } catch (error) {
        console.error('Failed to add ICE candidate:', error);
      }
    }
  }, []);

  // ✅ RENAMED: endCall -> endCallAndNotify
  const endCallAndNotify = useCallback((remoteUserId = null, reason = 'user-ended') => {
    if (remoteUserId) {
      socketServices.emit('call:end', {
        to: remoteUserId,
        reason,
        timestamp: Date.now()
      });
    }
    
    cleanupCall();
    
    // Also call context end call if available
    if (contextEndCall) {
      contextEndCall();
    }
    
    return true;
  }, [contextEndCall]);

  const toggleMute = useCallback(() => {
    if (localStream) {
      const audioTracks = localStream.getAudioTracks();
      if (audioTracks.length > 0) {
        audioTracks.forEach(track => {
          track.enabled = !track.enabled;
        });
        const muted = !audioTracks[0].enabled;
        setIsMuted(muted);
        AudioService.toggleMute(muted);
        console.log('Microphone muted:', muted);
      }
    }
  }, [localStream]);

  const toggleVideo = useCallback(() => {
    if (localStream) {
      const videoTracks = localStream.getVideoTracks();
      if (videoTracks.length > 0) {
        videoTracks.forEach(track => {
          track.enabled = !track.enabled;
        });
        setIsVideoOn(videoTracks[0].enabled);
        console.log('Video toggled:', videoTracks[0].enabled);
      }
    }
  }, [localStream]);

  const toggleSpeaker = useCallback(() => {
    const newState = !isSpeakerOn;
    setIsSpeakerOn(newState);
    AudioService.enableSpeaker(newState);
    console.log('Speaker toggled:', newState);
  }, [isSpeakerOn]);

  const switchCamera = useCallback(async () => {
    if (localStream) {
      try {
        // Get current video track
        const videoTrack = localStream.getVideoTracks()[0];
        if (!videoTrack) return;

        // Stop current track
        videoTrack.stop();

        // Get new stream with opposite camera
        const newStream = await mediaDevices.getUserMedia({
          video: {
            facingMode: isFrontCamera ? 'environment' : 'user',
            width: { ideal: 640 },
            height: { ideal: 480 },
          },
        });

        // Get new video track
        const newVideoTrack = newStream.getVideoTracks()[0];

        // Replace track in peer connection
        const senders = peerConnection.current?.getSenders();
        const videoSender = senders?.find(s => s.track?.kind === 'video');

        if (videoSender) {
          await videoSender.replaceTrack(newVideoTrack);
        }

        // Update local stream
        const audioTrack = localStream.getAudioTracks()[0];
        const updatedStream = new MediaStream();
        if (audioTrack) updatedStream.addTrack(audioTrack);
        updatedStream.addTrack(newVideoTrack);

        setLocalStream(updatedStream);
        setIsFrontCamera(!isFrontCamera);

        console.log('Camera switched to:', isFrontCamera ? 'front' : 'back');
      } catch (error) {
        console.error('Failed to switch camera:', error);
      }
    }
  }, [localStream, isFrontCamera]);

  const cleanupCall = useCallback(() => {
    if (peerConnection.current) {
      peerConnection.current.close();
      peerConnection.current = null;
    }

    if (localStream) {
      localStream.getTracks().forEach(track => track.stop());
      setLocalStream(null);
    }

    setRemoteStream(null);
    setCallState('idle');
    setIsMuted(false);
    setIsSpeakerOn(false);

    AudioService.stopRingtone();
    AudioService.enableSpeaker(false);

    // Reset audio mode
    AudioService.configureAudioMode('audio');

    console.log('Call cleanup complete');
  }, [localStream]);

  return {
    // State
    localStream,
    remoteStream,
    callState,
    isMuted,
    isSpeakerOn,
    isVideoOn,
    isFrontCamera,
    socketConnected,

    // Methods
    startCall,
    acceptCall,
    endCallAndNotify, // ✅ RENAMED: Use this to end call and notify remote
    handleRemoteAnswer,
    addIceCandidate,
    toggleMute,
    toggleVideo,
    toggleSpeaker,
    switchCamera,
    cleanupCall,
    setupLocalMedia,
    
    // Socket utility methods
    checkSocketConnection: () => socketServices.isConnected(),
    reconnectSocket: () => socketServices.connect(),
    getSocketStatus: () => socketServices.getStatus(),
    
    // For backward compatibility with components expecting endCall
    endCall: endCallAndNotify, // ✅ ADDED: Alias for backward compatibility
  };
};

export default useWebRTCCall;