// src/screens/call/IncomingCallScreen.js
import React, { useEffect, useState } from 'react';
import {
  View,
  StyleSheet,
  Text,
  TouchableOpacity,
  ImageBackground,
  Animated,
  Vibration,
  Platform,
} from 'react-native';
import Icon from 'react-native-vector-icons/MaterialIcons';
import { useCall } from '../../context/CallContext';

const IncomingCallScreen = ({ route, navigation }) => {
  const { incomingCall, acceptCall, rejectCall } = useCall();
  const [pulseAnim] = useState(new Animated.Value(1));
  const [ringing, setRinging] = useState(true);

  useEffect(() => {
    if (Platform.OS === 'android') {
      Vibration.vibrate([1000, 1000], true); // Vibrate pattern
    }

    // Pulse animation
    Animated.loop(
      Animated.sequence([
        Animated.timing(pulseAnim, {
          toValue: 1.2,
          duration: 1000,
          useNativeDriver: true,
        }),
        Animated.timing(pulseAnim, {
          toValue: 1,
          duration: 1000,
          useNativeDriver: true,
        }),
      ]),
    ).start();

    // Auto reject after 30 seconds
    const timeout = setTimeout(() => {
      if (ringing) {
        handleReject();
      }
    }, 30000);

    return () => {
      clearTimeout(timeout);
      if (Platform.OS === 'android') {
        Vibration.cancel();
      }
    };
  }, [pulseAnim, ringing]);

  const handleAccept = () => {
    setRinging(false);
    if (Platform.OS === 'android') {
      Vibration.cancel();
    }
    acceptCall(incomingCall);
  };

  const handleReject = () => {
    setRinging(false);
    if (Platform.OS === 'android') {
      Vibration.cancel();
    }
    rejectCall(incomingCall);
  };

  if (!incomingCall) {
    return null;
  }

  const callTypeText =
    incomingCall.type === 'video' ? 'Video Call' : 'Audio Call';

  return (
    <ImageBackground
      source={require('../../assets/images/GetStarted.png')}
      style={styles.container}
      blurRadius={10}
    >
      <View style={styles.overlay}>
        <View style={styles.content}>
          <Animated.View
            style={[
              styles.avatarContainer,
              { transform: [{ scale: pulseAnim }] },
            ]}
          >
            <View style={styles.avatar}>
              <Text style={styles.avatarText}>
                {incomingCall.callerName?.charAt(0).toUpperCase() || 'U'}
              </Text>
            </View>
          </Animated.View>

          <Text style={styles.callerName}>
            {incomingCall.callerName || 'Unknown'}
          </Text>
          <Text style={styles.callType}>{callTypeText}</Text>
          <Text style={styles.ringingText}>Ringing...</Text>

          <View style={styles.buttonsContainer}>
            <TouchableOpacity
              style={[styles.button, styles.rejectButton]}
              onPress={handleReject}
            >
              <Icon name="call-end" size={32} color="#FFFFFF" />
              <Text style={styles.buttonText}>Reject</Text>
            </TouchableOpacity>

            <TouchableOpacity
              style={[styles.button, styles.acceptButton]}
              onPress={handleAccept}
            >
              <Icon
                name={incomingCall.type === 'video' ? 'videocam' : 'call'}
                size={32}
                color="#FFFFFF"
              />
              <Text style={styles.buttonText}>
                {incomingCall.type === 'video' ? 'Video' : 'Audio'}
              </Text>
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
    backgroundColor: 'rgba(0, 0, 0, 0.7)',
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
    width: 120,
    height: 120,
    borderRadius: 60,
    backgroundColor: '#007AFF',
    justifyContent: 'center',
    alignItems: 'center',
    borderWidth: 4,
    borderColor: 'rgba(255, 255, 255, 0.3)',
  },
  avatarText: {
    fontSize: 48,
    fontWeight: 'bold',
    color: '#FFFFFF',
  },
  callerName: {
    fontSize: 32,
    fontWeight: 'bold',
    color: '#FFFFFF',
    textAlign: 'center',
    marginBottom: 8,
  },
  callType: {
    fontSize: 18,
    color: 'rgba(255, 255, 255, 0.8)',
    marginBottom: 8,
  },
  ringingText: {
    fontSize: 16,
    color: 'rgba(255, 255, 255, 0.6)',
    marginBottom: 48,
  },
  buttonsContainer: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    width: '100%',
    maxWidth: 300,
  },
  button: {
    alignItems: 'center',
    padding: 20,
    borderRadius: 40,
    width: 80,
    height: 80,
    justifyContent: 'center',
  },
  rejectButton: {
    backgroundColor: '#DC3545',
  },
  acceptButton: {
    backgroundColor: '#28A745',
  },
  buttonText: {
    color: '#FFFFFF',
    fontSize: 14,
    marginTop: 8,
  },
});

export default IncomingCallScreen;
