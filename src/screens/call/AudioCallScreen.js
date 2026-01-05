// src/screens/call/AudioCallScreen.js
import React, { useState, useEffect, useCallback } from 'react';
import {
  View,
  StyleSheet,
  Text,
  TouchableOpacity,
  ImageBackground,
  StatusBar,
  Alert,
} from 'react-native';
import Icon from 'react-native-vector-icons/MaterialIcons';
import { useNavigation, useRoute } from '@react-navigation/native';
import { useCall } from '../../context/CallContext';
import useWebRTCCall from '../../hooks/useWebRTCCall';

const AudioCallScreen = () => {
  const navigation = useNavigation();
  const route = useRoute();
  const { activeCall, endCall } = useCall();
  const {
    callState,
    isMuted,
    isSpeakerOn,
    toggleMute,
    toggleSpeaker,
    cleanupCall,
  } = useWebRTCCall();

  const [callDuration, setCallDuration] = useState(0);
  const contact = activeCall?.contact || route.params?.contact;

  useEffect(() => {
    // Start call timer
    const timer = setInterval(() => {
      setCallDuration(prev => prev + 1);
    }, 1000);

    return () => {
      clearInterval(timer);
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

  const handleEndCall = useCallback(() => {
    cleanupCall();
    endCall();
    navigation.goBack();
  }, [cleanupCall, endCall, navigation]);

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
        return 'In Call';
      default:
        return 'Calling...';
    }
  };

  return (
    <ImageBackground
      source={require('../../assets/images/cancel.png')}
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
                {contact.name.charAt(0).toUpperCase()}
              </Text>
            </View>
          </View>

          <Text style={styles.contactName}>{contact.name}</Text>
          <Text style={styles.callStatus}>{getCallStatusText()}</Text>
          <Text style={styles.duration}>{formatDuration(callDuration)}</Text>

          <View style={styles.controlsContainer}>
            <TouchableOpacity
              style={[
                styles.controlButton,
                isMuted && styles.controlButtonActive,
              ]}
              onPress={toggleMute}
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
              onPress={toggleSpeaker}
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
