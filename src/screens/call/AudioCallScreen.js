// src/screens/call/AudioCallScreen.js
import React, { useState, useEffect } from 'react';
import {
  View,
  StyleSheet,
  Text,
  TouchableOpacity,
  ImageBackground,
  StatusBar,
} from 'react-native';
import Icon from 'react-native-vector-icons/MaterialIcons';
import { useCall } from '../../context/CallContext';
import useWebRTC from '../../hooks/useWebRTC';

const AudioCallScreen = ({ route, navigation }) => {
  const { activeCall, endCall } = useCall();
  const [callDuration, setCallDuration] = useState(0);
  const [isMuted, setIsMuted] = useState(false);
  const [isSpeakerOn, setIsSpeakerOn] = useState(false);

  const {
    setupLocalMedia,
    createOffer,
    createAnswer,
    handleAnswer,
    addIceCandidate,
    toggleMute,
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
        await setupLocalMedia(false); // Audio only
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

    return () => {
      clearInterval(timer);
      endWebRTCCall();
    };
  }, []);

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

  const handleToggleSpeaker = () => {
    setIsSpeakerOn(!isSpeakerOn);
    // Implement speaker toggle logic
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
    <ImageBackground
      source={require('../../assets/images/bg.jpg')}
      style={styles.container}
      blurRadius={5}
    >
      <StatusBar
        barStyle="light-content"
        translucent
        backgroundColor="transparent"
      />

      <View style={styles.overlay}>
        <View style={styles.content}>
          <View style={styles.avatarContainer}>
            <View style={styles.avatar}>
              <Text style={styles.avatarText}>
                {contactName.charAt(0).toUpperCase()}
              </Text>
            </View>
          </View>

          <Text style={styles.contactName}>{contactName}</Text>
          <Text style={styles.callStatus}>
            {activeCall.direction === 'outgoing' ? 'Calling...' : 'In Call'}
          </Text>
          <Text style={styles.duration}>{formatDuration(callDuration)}</Text>

          <View style={styles.controlsContainer}>
            <TouchableOpacity
              style={[
                styles.controlButton,
                isMuted && styles.controlButtonActive,
              ]}
              onPress={handleToggleMute}
            >
              <Icon
                name={isMuted ? 'mic-off' : 'mic'}
                size={32}
                color={isMuted ? '#FFFFFF' : '#007AFF'}
              />
              <Text style={styles.controlText}>
                {isMuted ? 'Unmute' : 'Mute'}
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
                size={32}
                color={isSpeakerOn ? '#FFFFFF' : '#007AFF'}
              />
              <Text style={styles.controlText}>Speaker</Text>
            </TouchableOpacity>

            <TouchableOpacity
              style={styles.endCallButton}
              onPress={handleEndCall}
            >
              <Icon name="call-end" size={36} color="#FFFFFF" />
            </TouchableOpacity>
          </View>
        </View>
      </View>
    </ImageBackground>
  );
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
  },
  overlay: {
    flex: 1,
    backgroundColor: 'rgba(0, 0, 0, 0.8)',
    justifyContent: 'center',
    alignItems: 'center',
  },
  content: {
    alignItems: 'center',
    paddingHorizontal: 32,
  },
  avatarContainer: {
    marginBottom: 32,
  },
  avatar: {
    width: 140,
    height: 140,
    borderRadius: 70,
    backgroundColor: '#007AFF',
    justifyContent: 'center',
    alignItems: 'center',
    borderWidth: 4,
    borderColor: 'rgba(255, 255, 255, 0.3)',
  },
  avatarText: {
    fontSize: 60,
    fontWeight: 'bold',
    color: '#FFFFFF',
  },
  contactName: {
    fontSize: 36,
    fontWeight: 'bold',
    color: '#FFFFFF',
    textAlign: 'center',
    marginBottom: 8,
  },
  callStatus: {
    fontSize: 18,
    color: 'rgba(255, 255, 255, 0.8)',
    marginBottom: 8,
  },
  duration: {
    fontSize: 24,
    color: 'rgba(255, 255, 255, 0.9)',
    marginBottom: 48,
  },
  controlsContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    width: '100%',
    maxWidth: 400,
  },
  controlButton: {
    alignItems: 'center',
    backgroundColor: 'rgba(255, 255, 255, 0.1)',
    borderRadius: 30,
    padding: 16,
    marginHorizontal: 12,
    width: 80,
    height: 80,
    justifyContent: 'center',
  },
  controlButtonActive: {
    backgroundColor: '#007AFF',
  },
  controlText: {
    color: '#FFFFFF',
    fontSize: 12,
    marginTop: 8,
  },
  endCallButton: {
    backgroundColor: '#DC3545',
    borderRadius: 35,
    padding: 20,
    marginLeft: 24,
    width: 70,
    height: 70,
    justifyContent: 'center',
    alignItems: 'center',
  },
});

export default AudioCallScreen;
