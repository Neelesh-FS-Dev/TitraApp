// src/screens/call/CallInitiateScreen.js
import React, { useEffect, useState } from 'react';
import { View, StyleSheet, Text, ActivityIndicator, Alert } from 'react-native';
import { useNavigation, useRoute } from '@react-navigation/native';
import { useCall } from '../../context/CallContext';
import useWebRTCCall from '../../hooks/useWebRTCCall';

const CallInitiateScreen = () => {
  const navigation = useNavigation();
  const route = useRoute();
  const { contact, callType } = route.params;
  const { startCall } = useCall();
  const { startCall: startWebRTCCall } = useWebRTCCall();
  const [isInitializing, setIsInitializing] = useState(true);

  useEffect(() => {
    const initiateCall = async () => {
      try {
        console.log('Initiating call to:', contact.name, 'Type:', callType);

        // Start call via context
        const callData = await startCall(contact, callType);

        if (callData) {
          // Start WebRTC call
          const result = await startWebRTCCall(contact.contact_id, callType);

          if (result.success) {
            // Navigate to appropriate call screen
            if (callType === 'audio') {
              navigation.replace('AudioCall', {
                contact,
                callId: callData.callId,
              });
            } else {
              navigation.replace('VideoCall', {
                contact,
                callId: callData.callId,
              });
            }
          } else {
            throw new Error('Failed to establish WebRTC connection');
          }
        }
      } catch (error) {
        console.error('Call initiation failed:', error);
        Alert.alert(
          'Call Failed',
          'Unable to establish call. Please try again.',
          [{ text: 'OK', onPress: () => navigation.goBack() }],
        );
      } finally {
        setIsInitializing(false);
      }
    };

    initiateCall();
  }, []);

  return (
    <View style={styles.container}>
      <Text style={styles.title}>Calling {contact.name}...</Text>
      <Text style={styles.subtitle}>
        {callType === 'audio' ? 'Audio Call' : 'Video Call'}
      </Text>
      <ActivityIndicator size="large" color="#007AFF" style={styles.spinner} />
    </View>
  );
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    backgroundColor: '#F8F9FA',
  },
  title: {
    fontSize: 24,
    fontWeight: 'bold',
    color: '#212529',
    marginBottom: 8,
  },
  subtitle: {
    fontSize: 16,
    color: '#6C757D',
    marginBottom: 32,
  },
  spinner: {
    marginTop: 20,
  },
});

export default CallInitiateScreen;
