// src/hooks/useWebRTCCall.js
import { useState, useRef, useCallback, useEffect } from 'react';
import {
  mediaDevices,
  RTCPeerConnection,
  RTCSessionDescription,
  RTCIceCandidate,
  MediaStream,
} from 'react-native-webrtc';
import { useSocket } from '../context/SocketContext';
import { WEBRTC_CONFIG } from '../config/constants';
import AudioService from '../services/audioService';
import InCallManagerService from '../services/incallManager';

const useWebRTCCall = () => {
  const [localStream, setLocalStream] = useState(null);
  const [remoteStream, setRemoteStream] = useState(null);
  const [callState, setCallState] = useState('idle'); // idle, connecting, connected, ended
  const [isMuted, setIsMuted] = useState(false);
  const [isSpeakerOn, setIsSpeakerOn] = useState(false);
  const [isVideoOn, setIsVideoOn] = useState(true);
  const [isFrontCamera, setIsFrontCamera] = useState(true);

  const peerConnection = useRef(null);
  const { sendCallOffer, sendIceCandidate } = useSocket();

  // Initialize InCallManager
  useEffect(() => {
    InCallManagerService.initialize();
    return () => {
      InCallManagerService.cleanup();
    };
  }, []);

  const createPeerConnection = useCallback(() => {
    const pc = new RTCPeerConnection(WEBRTC_CONFIG);

    // Add local stream tracks if available
    if (localStream) {
      localStream.getTracks().forEach(track => {
        pc.addTrack(track, localStream);
      });
    }

    // Handle remote stream
    pc.ontrack = event => {
      console.log('Received remote stream');
      setRemoteStream(event.streams[0]);
    };

    // Handle ICE candidates
    pc.onicecandidate = event => {
      if (event.candidate) {
        // Send ICE candidate to remote peer
        sendIceCandidate(remoteUserId, event.candidate);
      }
    };

    // Handle connection state changes
    pc.onconnectionstatechange = () => {
      console.log('Connection state:', pc.connectionState);
      switch (pc.connectionState) {
        case 'connected':
          setCallState('connected');
          AudioService.stopRingtone();
          break;
        case 'disconnected':
        case 'failed':
        case 'closed':
          endCall();
          break;
      }
    };

    // Handle ICE connection state
    pc.oniceconnectionstatechange = () => {
      console.log('ICE connection state:', pc.iceConnectionState);
    };

    // Handle ICE gathering state
    pc.onicegatheringstatechange = () => {
      console.log('ICE gathering state:', pc.iceGatheringState);
    };

    // Handle signaling state
    pc.onsignalingstatechange = () => {
      console.log('Signaling state:', pc.signalingState);
    };

    peerConnection.current = pc;
    return pc;
  }, [localStream, sendIceCandidate]);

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
        setCallState('connecting');

        // Setup audio for call
        await AudioService.configureAudioMode(callType);

        // Get local media
        const stream = await setupLocalMedia(callType === 'video');

        // Create peer connection
        const pc = createPeerConnection();

        // Create and send offer
        const offer = await pc.createOffer({
          offerToReceiveAudio: true,
          offerToReceiveVideo: callType === 'video',
        });

        await pc.setLocalDescription(offer);

        // Send offer via WebSocket
        sendCallOffer(remoteUserId, offer, callType);

        // Play ringback tone
        AudioService.playRingtone('outgoing');

        return { success: true, pc };
      } catch (error) {
        console.error('Failed to start call:', error);
        setCallState('idle');
        throw error;
      }
    },
    [setupLocalMedia, createPeerConnection, sendCallOffer],
  );

  const acceptCall = useCallback(
    async (offer, remoteUserId, callType = 'audio') => {
      try {
        setCallState('connecting');

        // Setup audio for call
        await AudioService.configureAudioMode(callType);

        // Get local media
        const stream = await setupLocalMedia(callType === 'video');

        // Create peer connection
        const pc = createPeerConnection();

        // Set remote description (offer)
        await pc.setRemoteDescription(new RTCSessionDescription(offer));

        // Create and send answer
        const answer = await pc.createAnswer();
        await pc.setLocalDescription(answer);

        // Stop incoming ringtone
        AudioService.stopRingtone();

        return { success: true, answer, pc };
      } catch (error) {
        console.error('Failed to accept call:', error);
        setCallState('idle');
        throw error;
      }
    },
    [setupLocalMedia, createPeerConnection],
  );

  const handleRemoteAnswer = useCallback(async answer => {
    if (peerConnection.current) {
      await peerConnection.current.setRemoteDescription(
        new RTCSessionDescription(answer),
      );
      setCallState('connected');
      AudioService.stopRingtone();
    }
  }, []);

  const addIceCandidate = useCallback(async candidate => {
    if (peerConnection.current && candidate) {
      try {
        await peerConnection.current.addIceCandidate(
          new RTCIceCandidate(candidate),
        );
      } catch (error) {
        console.error('Failed to add ICE candidate:', error);
      }
    }
  }, []);

  const toggleMute = useCallback(() => {
    if (localStream) {
      const audioTrack = localStream.getAudioTracks()[0];
      if (audioTrack) {
        audioTrack.enabled = !audioTrack.enabled;
        setIsMuted(!audioTrack.enabled);
        AudioService.toggleMute(!audioTrack.enabled);
      }
    }
  }, [localStream]);

  const toggleVideo = useCallback(() => {
    if (localStream) {
      const videoTrack = localStream.getVideoTracks()[0];
      if (videoTrack) {
        videoTrack.enabled = !videoTrack.enabled;
        setIsVideoOn(videoTrack.enabled);
      }
    }
  }, [localStream]);

  const toggleSpeaker = useCallback(() => {
    setIsSpeakerOn(!isSpeakerOn);
    AudioService.enableSpeaker(!isSpeakerOn);
  }, [isSpeakerOn]);

  const switchCamera = useCallback(async () => {
    if (localStream) {
      try {
        // Stop current video tracks
        localStream.getVideoTracks().forEach(track => track.stop());

        // Get new stream with opposite camera
        const newStream = await mediaDevices.getUserMedia({
          video: {
            facingMode: isFrontCamera ? 'environment' : 'user',
            width: { ideal: 640 },
            height: { ideal: 480 },
          },
        });

        // Replace video track in peer connection
        const newVideoTrack = newStream.getVideoTracks()[0];
        const sender = peerConnection.current
          ?.getSenders()
          .find(s => s.track?.kind === 'video');

        if (sender) {
          sender.replaceTrack(newVideoTrack);
        }

        // Update local stream
        const audioTrack = localStream.getAudioTracks()[0];
        const updatedStream = new MediaStream([audioTrack, newVideoTrack]);
        setLocalStream(updatedStream);
        setIsFrontCamera(!isFrontCamera);
      } catch (error) {
        console.error('Failed to switch camera:', error);
      }
    }
  }, [localStream, isFrontCamera]);

  const endCall = useCallback(() => {
    if (peerConnection.current) {
      peerConnection.current.close();
      peerConnection.current = null;
    }

    if (localStream) {
      localStream.getTracks().forEach(track => track.stop());
      setLocalStream(null);
    }

    setRemoteStream(null);
    setCallState('ended');
    setIsMuted(false);
    setIsSpeakerOn(false);

    AudioService.stopRingtone();
    AudioService.enableSpeaker(false);

    // Reset audio mode
    AudioService.configureAudioMode('audio');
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

    // Methods
    startCall,
    acceptCall,
    handleRemoteAnswer,
    addIceCandidate,
    toggleMute,
    toggleVideo,
    toggleSpeaker,
    switchCamera,
    endCall,
    setupLocalMedia,
  };
};

export default useWebRTCCall;
