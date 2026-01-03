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
import { useCall } from '../context/CallContext';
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
  const { sendCallOffer, sendCallAnswer, sendIceCandidate } = useSocket();
  const { activeCall, updateActiveCall, endCall } = useCall();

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
          updateActiveCall({ status: 'connected' });
          AudioService.stopRingtone();
          break;
        case 'disconnected':
        case 'failed':
        case 'closed':
          console.log('Call disconnected, ending call');
          endCall();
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
  }, [localStream, activeCall, sendIceCandidate, updateActiveCall, endCall]);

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
        sendCallOffer(remoteUserId, offer, callType);

        setCallState('ringing');

        return { success: true, pc, offer };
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
        sendCallAnswer(remoteUserId, answer);

        setCallState('connected');

        return { success: true, answer, pc };
      } catch (error) {
        console.error('Failed to accept call:', error);
        setCallState('idle');
        throw error;
      }
    },
    [setupLocalMedia, createPeerConnection, sendCallAnswer],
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
        console.log('Added remote ICE candidate');
      } catch (error) {
        console.error('Failed to add ICE candidate:', error);
      }
    }
  }, []);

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
    setCallState('ended');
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

    // Methods
    startCall,
    acceptCall,
    handleRemoteAnswer,
    addIceCandidate,
    toggleMute,
    toggleVideo,
    toggleSpeaker,
    switchCamera,
    cleanupCall,
    setupLocalMedia,
  };
};

export default useWebRTCCall;
