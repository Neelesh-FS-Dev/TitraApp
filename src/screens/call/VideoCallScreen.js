// src/screens/call/VideoCallScreen.js
import React, { useState, useEffect, useRef } from 'react';
import {
  View,
  StyleSheet,
  Text,
  TouchableOpacity,
  StatusBar,
  Dimensions,
  Animated,
} from 'react-native';
import { RTCView } from 'react-native-webrtc';
import Icon from 'react-native-vector-icons/MaterialIcons';
import { useCall } from '../../context/CallContext';
import useWebRTC from '../../hooks/useWebRTC';

const { width, height } = Dimensions.get('window');

const VideoCallScreen = ({ route, navigation }) => {
  const { activeCall, endCall } = useCall();
  const [callDuration, setCallDuration] = useState(0);
  const [isMuted, setIsMuted] = useState(false);
  const [isVideoOn, setIsVideoOn] = useState(true);
  const [isSpeakerOn, setIsSpeakerOn] = useState(false);
  const [isFrontCamera, setIsFrontCamera] = useState(true);
  const [showControls, setShowControls] = useState(true);

  const controlsOpacity = useRef(new Animated.Value(1)).current;
  const controlsTimeout = useRef(null);

  const {
    localStream,
    remoteStream,
    setupLocalMedia,
    createOffer,
    createAnswer,
    handleAnswer,
    addIceCandidate,
    toggleMute,
    toggleCamera,
    switchCamera,
    endCall: endWebRTCCall,
  } = useWebRTC();

  useEffect(() => {
    // Start timer for call duration
    const timer = setInterval(() => {
      setCallDuration(prev => prev + 1);
    }, 1000);

    // Initialize WebRTC
    const initCall = async () => {
      try {
        await setupLocalMedia(true); // Video call
        if (activeCall?.direction === 'outgoing') {
          const offer = await createOffer(activeCall.contact.contact_id);
          // Send offer via WebSocket
        }
      } catch (error) {
        console.error('Failed to initialize call:', error);
        endCall();
      }
    };

    initCall();

    // Auto-hide controls after 3 seconds
    hideControlsAfterTimeout();

    return () => {
      clearInterval(timer);
      if (controlsTimeout.current) {
        clearTimeout(controlsTimeout.current);
      }
      endWebRTCCall();
    };
  }, []);

  const hideControlsAfterTimeout = () => {
    if (controlsTimeout.current) {
      clearTimeout(controlsTimeout.current);
    }

    controlsTimeout.current = setTimeout(() => {
      Animated.timing(controlsOpacity, {
        toValue: 0,
        duration: 300,
        useNativeDriver: true,
      }).start(() => {
        setShowControls(false);
      });
    }, 3000);
  };

  const showControlsWithTimeout = () => {
    setShowControls(true);
    Animated.timing(controlsOpacity, {
      toValue: 1,
      duration: 300,
      useNativeDriver: true,
    }).start();

    hideControlsAfterTimeout();
  };

  const formatDuration = seconds => {
    const mins = Math.floor(seconds / 60);
    const secs = seconds % 60;
    return `${mins.toString().padStart(2, '0')}:${secs
      .toString()
      .padStart(2, '0')}`;
  };

  const handleToggleMute = () => {
    toggleMute();
    setIsMuted(!isMuted);
  };

  const handleToggleVideo = () => {
    toggleCamera();
    setIsVideoOn(!isVideoOn);
  };

  const handleToggleSpeaker = () => {
    setIsSpeakerOn(!isSpeakerOn);
    // Implement speaker toggle logic
  };

  const handleSwitchCamera = () => {
    switchCamera();
    setIsFrontCamera(!isFrontCamera);
  };

  const handleEndCall = () => {
    endCall();
    navigation.goBack();
  };

  if (!activeCall) {
    return null;
  }

  const contactName =
    activeCall.contact?.name || activeCall.callerName || 'Unknown';

  return (
    <View style={styles.container} onTouchStart={showControlsWithTimeout}>
      <StatusBar
        barStyle="light-content"
        translucent
        backgroundColor="transparent"
      />

      {/* Remote Video Stream */}
      {remoteStream && (
        <RTCView
          streamURL={remoteStream.toURL()}
          style={styles.remoteVideo}
          objectFit="cover"
        />
      )}

      {/* Local Video Stream (Picture-in-Picture) */}
      {localStream && isVideoOn && (
        <View style={styles.localVideoContainer}>
          <RTCView
            streamURL={localStream.toURL()}
            style={styles.localVideo}
            objectFit="cover"
            mirror={isFrontCamera}
          />
        </View>
      )}

      {/* Controls Overlay */}
      {showControls && (
        <Animated.View
          style={[styles.controlsOverlay, { opacity: controlsOpacity }]}
        >
          {/* Top Bar */}
          <View style={styles.topBar}>
            <View style={styles.contactInfo}>
              <Text style={styles.contactName}>{contactName}</Text>
              <Text style={styles.duration}>
                {formatDuration(callDuration)}
              </Text>
            </View>
          </View>

          {/* Bottom Controls */}
          <View style={styles.bottomControls}>
            <TouchableOpacity
              style={[
                styles.controlButton,
                isMuted && styles.controlButtonActive,
              ]}
              onPress={handleToggleMute}
            >
              <Icon
                name={isMuted ? 'mic-off' : 'mic'}
                size={28}
                color="#FFFFFF"
              />
              <Text style={styles.controlText}>
                {isMuted ? 'Unmute' : 'Mute'}
              </Text>
            </TouchableOpacity>

            <TouchableOpacity
              style={[
                styles.controlButton,
                !isVideoOn && styles.controlButtonActive,
              ]}
              onPress={handleToggleVideo}
            >
              <Icon
                name={isVideoOn ? 'videocam' : 'videocam-off'}
                size={28}
                color="#FFFFFF"
              />
              <Text style={styles.controlText}>
                {isVideoOn ? 'Video Off' : 'Video On'}
              </Text>
            </TouchableOpacity>

            <TouchableOpacity
              style={[
                styles.controlButton,
                isSpeakerOn && styles.controlButtonActive,
              ]}
              onPress={handleToggleSpeaker}
            >
              <Icon
                name={isSpeakerOn ? 'volume-up' : 'volume-down'}
                size={28}
                color="#FFFFFF"
              />
              <Text style={styles.controlText}>Speaker</Text>
            </TouchableOpacity>

            <TouchableOpacity
              style={styles.controlButton}
              onPress={handleSwitchCamera}
            >
              <Icon name="flip-camera-ios" size={28} color="#FFFFFF" />
              <Text style={styles.controlText}>Flip</Text>
            </TouchableOpacity>

            <TouchableOpacity
              style={styles.endCallButton}
              onPress={handleEndCall}
            >
              <Icon name="call-end" size={32} color="#FFFFFF" />
              <Text style={styles.endCallText}>End</Text>
            </TouchableOpacity>
          </View>
        </Animated.View>
      )}

      {/* Show tap indicator when controls are hidden */}
      {!showControls && (
        <View style={styles.tapIndicator}>
          <Text style={styles.tapIndicatorText}>Tap to show controls</Text>
        </View>
      )}
    </View>
  );
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#000000',
  },
  remoteVideo: {
    position: 'absolute',
    top: 0,
    left: 0,
    right: 0,
    bottom: 0,
  },
  localVideoContainer: {
    position: 'absolute',
    top: 60,
    right: 20,
    width: 120,
    height: 160,
    borderRadius: 12,
    overflow: 'hidden',
    backgroundColor: '#000000',
    borderWidth: 2,
    borderColor: '#FFFFFF',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.5,
    shadowRadius: 4,
    elevation: 5,
  },
  localVideo: {
    width: '100%',
    height: '100%',
  },
  controlsOverlay: {
    position: 'absolute',
    top: 0,
    left: 0,
    right: 0,
    bottom: 0,
    backgroundColor: 'rgba(0, 0, 0, 0.3)',
  },
  topBar: {
    paddingTop: StatusBar.currentHeight + 16,
    paddingHorizontal: 20,
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  contactInfo: {
    backgroundColor: 'rgba(0, 0, 0, 0.6)',
    paddingHorizontal: 16,
    paddingVertical: 8,
    borderRadius: 20,
  },
  contactName: {
    color: '#FFFFFF',
    fontSize: 18,
    fontWeight: '600',
  },
  duration: {
    color: 'rgba(255, 255, 255, 0.8)',
    fontSize: 14,
    marginTop: 2,
  },
  bottomControls: {
    position: 'absolute',
    bottom: 40,
    left: 0,
    right: 0,
    flexDirection: 'row',
    justifyContent: 'space-around',
    alignItems: 'center',
    paddingHorizontal: 20,
  },
  controlButton: {
    alignItems: 'center',
    backgroundColor: 'rgba(255, 255, 255, 0.1)',
    borderRadius: 30,
    padding: 16,
    width: 70,
    height: 70,
    justifyContent: 'center',
  },
  controlButtonActive: {
    backgroundColor: '#007AFF',
  },
  controlText: {
    color: '#FFFFFF',
    fontSize: 12,
    marginTop: 6,
  },
  endCallButton: {
    backgroundColor: '#DC3545',
    borderRadius: 35,
    padding: 20,
    width: 70,
    height: 70,
    justifyContent: 'center',
    alignItems: 'center',
  },
  endCallText: {
    color: '#FFFFFF',
    fontSize: 12,
    marginTop: 6,
  },
  tapIndicator: {
    position: 'absolute',
    bottom: 100,
    left: 0,
    right: 0,
    alignItems: 'center',
  },
  tapIndicatorText: {
    color: 'rgba(255, 255, 255, 0.6)',
    fontSize: 14,
    backgroundColor: 'rgba(0, 0, 0, 0.5)',
    paddingHorizontal: 16,
    paddingVertical: 8,
    borderRadius: 16,
  },
});

export default VideoCallScreen;
