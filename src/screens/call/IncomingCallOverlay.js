// src/components/call/IncomingCallOverlay.js
import React from 'react';
import {
  View,
  StyleSheet,
  Text,
  TouchableOpacity,
  Animated,
  Vibration,
  Platform,
} from 'react-native';
import Icon from 'react-native-vector-icons/MaterialIcons';
import { useCall } from '../../context/CallContext';

const IncomingCallOverlay = () => {
  const { incomingCall, acceptCall, rejectCall } = useCall();
  const [pulseAnim] = React.useState(new Animated.Value(1));

  React.useEffect(() => {
    if (incomingCall) {
      // Start pulse animation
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

      // Vibrate on Android
      if (Platform.OS === 'android') {
        Vibration.vibrate([1000, 1000], true);
      }
    }

    return () => {
      if (Platform.OS === 'android') {
        Vibration.cancel();
      }
    };
  }, [incomingCall, pulseAnim]);

  if (!incomingCall) {
    return null;
  }

  const callTypeText =
    incomingCall.type === 'video' ? 'Video Call' : 'Audio Call';

  return (
    <View style={styles.container}>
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
            onPress={rejectCall}
          >
            <Icon name="call-end" size={32} color="#FFFFFF" />
            <Text style={styles.buttonText}>Reject</Text>
          </TouchableOpacity>

          <TouchableOpacity
            style={[styles.button, styles.acceptButton]}
            onPress={acceptCall}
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
  );
};

const styles = StyleSheet.create({
  container: {
    position: 'absolute',
    top: 0,
    left: 0,
    right: 0,
    bottom: 0,
    backgroundColor: 'rgba(0, 0, 0, 0.9)',
    justifyContent: 'center',
    alignItems: 'center',
    zIndex: 9999,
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

export default IncomingCallOverlay;
