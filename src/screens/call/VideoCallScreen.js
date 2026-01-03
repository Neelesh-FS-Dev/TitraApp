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
  Alert,
} from 'react-native';
import { RTCView } from 'react-native-webrtc';
import Icon from 'react-native-vector-icons/MaterialIcons';
import { useNavigation, useRoute } from '@react-navigation/native';
import { useCall } from '../../context/CallContext';
import useWebRTCCall from '../../hooks/useWebRTCCall';

const { width, height } = Dimensions.get('window');

const VideoCallScreen = () => {
  const navigation = useNavigation();
  const route = useRoute();
  const { activeCall, endCall } = useCall();
  const {
    localStream,
    remoteStream,
    callState,
    isMuted,
    isSpeakerOn,
    isVideoOn,
    isFrontCamera,
    toggleMute,
    toggleVideo,
    toggleSpeaker,
    switchCamera,
    cleanupCall,
  } = useWebRTCCall();

  const [callDuration, setCallDuration] = useState(0);
  const [showControls, setShowControls] = useState(true);
  const controlsOpacity = useRef(new Animated.Value(1)).current;
  const controlsTimeout = useRef(null);
  const contact = activeCall?.contact || route.params?.contact;

  useEffect(() => {
    // Start call timer
    const timer = setInterval(() => {
      setCallDuration(prev => prev + 1);
    }, 1000);

    // Auto-hide controls after 3 seconds
    hideControlsAfterTimeout();

    return () => {
      clearInterval(timer);
      if (controlsTimeout.current) {
        clearTimeout(controlsTimeout.current);
      }
    };
  }, []);

  useEffect(() => {
    // Handle call state changes
    if (callState === 'ended') {
      Alert.alert(
        'Call Ended',
        `Call duration: ${formatDuration(callDuration)}`,
        [{ text: 'OK', onPress: () => navigation.goBack() }],
      );
    }
  }, [callState, callDuration, navigation]);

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

  const handleEndCall = () => {
    cleanupCall();
    endCall();
    navigation.goBack();
  };

  const formatDuration = seconds => {
    const mins = Math.floor(seconds / 60);
    const secs = seconds % 60;
    return `${mins.toString().padStart(2, '0')}:${secs
      .toString()
      .padStart(2, '0')}`;
  };

  if (!contact) {
    return null;
  }

  const getCallStatusText = () => {
    switch (callState) {
      case 'ringing':
        return 'Ringing...';
      case 'connecting':
        return 'Connecting...';
      case 'connected':
        return '';
      default:
        return 'Calling...';
    }
  };

  return (
    <View style={styles.container} onTouchStart={showControlsWithTimeout}>
      <StatusBar
        barStyle="light-content"
        translucent
        backgroundColor="transparent"
      />

      {/* Remote Video Stream */}
      {remoteStream ? (
        <RTCView
          streamURL={remoteStream.toURL()}
          style={styles.remoteVideo}
          objectFit="cover"
        />
      ) : (
        <View style={styles.remoteVideoPlaceholder}>
          <View style={styles.placeholderAvatar}>
            <Text style={styles.placeholderAvatarText}>
              {contact.name.charAt(0).toUpperCase()}
            </Text>
          </View>
          <Text style={styles.placeholderName}>{contact.name}</Text>
          <Text style={styles.placeholderStatus}>{getCallStatusText()}</Text>
        </View>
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
              <Text style={styles.contactName}>{contact.name}</Text>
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
              onPress={toggleMute}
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
              onPress={toggleVideo}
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
              onPress={toggleSpeaker}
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
              onPress={switchCamera}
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
  remoteVideoPlaceholder: {
    position: 'absolute',
    top: 0,
    left: 0,
    right: 0,
    bottom: 0,
    backgroundColor: '#1a1a1a',
    justifyContent: 'center',
    alignItems: 'center',
  },
  placeholderAvatar: {
    width: 120,
    height: 120,
    borderRadius: 60,
    backgroundColor: '#007AFF',
    justifyContent: 'center',
    alignItems: 'center',
    marginBottom: 20,
  },
  placeholderAvatarText: {
    fontSize: 48,
    fontWeight: 'bold',
    color: '#FFFFFF',
  },
  placeholderName: {
    fontSize: 28,
    fontWeight: 'bold',
    color: '#FFFFFF',
    marginBottom: 8,
  },
  placeholderStatus: {
    fontSize: 16,
    color: 'rgba(255, 255, 255, 0.7)',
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
