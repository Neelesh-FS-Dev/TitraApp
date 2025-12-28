/* eslint-disable no-undef */
// src/hooks/useWebRTC.js
import { useRef, useState, useCallback } from 'react';
import {
  mediaDevices,
  RTCPeerConnection,
  RTCSessionDescription,
  RTCIceCandidate,
  MediaStream,
} from 'react-native-webrtc';

const useWebRTC = () => {
  const [localStream, setLocalStream] = useState(null);
  const [remoteStream, setRemoteStream] = useState(null);
  const [isCallActive, setIsCallActive] = useState(false);
  const peerConnection = useRef(null);

  const configuration = {
    iceServers: [
      { urls: 'stun:stun.l.google.com:19302' },
      { urls: 'stun:stun1.l.google.com:19302' },
    ],
  };

  const setupLocalMedia = async (isVideo = true) => {
    try {
      const stream = await mediaDevices.getUserMedia({
        audio: true,
        video: isVideo
          ? {
              facingMode: 'user',
              width: { ideal: 640 },
              height: { ideal: 480 },
            }
          : false,
      });
      setLocalStream(stream);
      return stream;
    } catch (error) {
      console.error('Failed to get local media:', error);
      throw error;
    }
  };

  const createPeerConnection = () => {
    const pc = new RTCPeerConnection(configuration);

    // Add local stream tracks
    if (localStream) {
      localStream.getTracks().forEach(track => {
        pc.addTrack(track, localStream);
      });
    }

    // Handle remote stream
    pc.ontrack = event => {
      setRemoteStream(event.streams[0]);
    };

    // Handle ICE candidates
    pc.onicecandidate = event => {
      if (event.candidate) {
        // Send candidate to remote peer via WebSocket
        sendIceCandidate(event.candidate);
      }
    };

    pc.onconnectionstatechange = () => {
      console.log('Connection state:', pc.connectionState);
    };

    peerConnection.current = pc;
    return pc;
  };

  const createOffer = async receiverId => {
    const pc = createPeerConnection();
    const offer = await pc.createOffer();
    await pc.setLocalDescription(offer);

    return {
      type: 'offer',
      sdp: offer.sdp,
      receiverId,
    };
  };

  const createAnswer = async offer => {
    const pc = createPeerConnection();
    await pc.setRemoteDescription(new RTCSessionDescription(offer));
    const answer = await pc.createAnswer();
    await pc.setLocalDescription(answer);

    return {
      type: 'answer',
      sdp: answer.sdp,
    };
  };

  const handleAnswer = async answer => {
    if (peerConnection.current) {
      await peerConnection.current.setRemoteDescription(
        new RTCSessionDescription(answer),
      );
    }
  };

  const addIceCandidate = candidate => {
    if (peerConnection.current && candidate) {
      peerConnection.current.addIceCandidate(new RTCIceCandidate(candidate));
    }
  };

  const endCall = () => {
    if (peerConnection.current) {
      peerConnection.current.close();
      peerConnection.current = null;
    }

    if (localStream) {
      localStream.getTracks().forEach(track => track.stop());
    }

    setLocalStream(null);
    setRemoteStream(null);
    setIsCallActive(false);
  };

  const toggleMute = () => {
    if (localStream) {
      const audioTrack = localStream.getAudioTracks()[0];
      if (audioTrack) {
        audioTrack.enabled = !audioTrack.enabled;
      }
    }
  };

  const toggleCamera = () => {
    if (localStream) {
      const videoTrack = localStream.getVideoTracks()[0];
      if (videoTrack) {
        videoTrack.enabled = !videoTrack.enabled;
      }
    }
  };

  const switchCamera = () => {
    if (localStream) {
      const videoTrack = localStream.getVideoTracks()[0];
      if (videoTrack && typeof videoTrack._switchCamera === 'function') {
        videoTrack._switchCamera();
      }
    }
  };

  return {
    localStream,
    remoteStream,
    isCallActive,
    setupLocalMedia,
    createOffer,
    createAnswer,
    handleAnswer,
    addIceCandidate,
    endCall,
    toggleMute,
    toggleCamera,
    switchCamera,
  };
};

export default useWebRTC;
