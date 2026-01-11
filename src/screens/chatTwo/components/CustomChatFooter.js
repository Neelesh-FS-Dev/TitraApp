import React, { useRef, useEffect, useState } from 'react';
import {
  View,
  TextInput,
  TouchableOpacity,
  StyleSheet,
  Image,
  Platform,
  LayoutAnimation,
  Animated,
  Text,
  PanResponder,
  Alert,
} from 'react-native';

import Sound from 'react-native-nitro-sound';
import { images } from '@src/assets/images';
import useCustomTheme from '@src/hooks/useCustomTheme';
import { useAppSelector } from '@src/redux/store/hooks';

import ReplyMessageBar from './ReplyMessageBar';
import FloaButton from './FloatingModal';

let typingTimeout;

const CustomChatFooter = ({
  chatData,
  currentMessage,
  setCurrentMessage,
  handleSend,
  swipeableMessage,
  clearReply,
  onPickImage,
  onPickDocument,
  onPickAudio,
  navigation,
  setSelectedData,
  onSendRecordedAudio,
  isConnected = true, // NEW: Add isConnected prop with default value
}) => {
  const { colors } = useCustomTheme();
  const { theme } = useAppSelector(state => state.theme);

  const textInputRef = useRef(null);
  const connectionAlertRef = useRef(null);

  const [isRecording, setIsRecording] = useState(false);
  const [recordingDuration, setRecordingDuration] = useState(0);
  const [showConnectionWarning, setShowConnectionWarning] = useState(false);

  const slideAnimX = useRef(new Animated.Value(0)).current;
  const scaleAnim = useRef(new Animated.Value(1)).current;
  const warningAnim = useRef(new Animated.Value(0)).current;

  /* ---------------- CONNECTION HANDLING ---------------- */

  // Show connection warning when not connected
  useEffect(() => {
    if (!isConnected && !showConnectionWarning) {
      setShowConnectionWarning(true);
      Animated.timing(warningAnim, {
        toValue: 1,
        duration: 300,
        useNativeDriver: true,
      }).start();
      
      // Auto-hide warning after 3 seconds
      connectionAlertRef.current = setTimeout(() => {
        Animated.timing(warningAnim, {
          toValue: 0,
          duration: 300,
          useNativeDriver: true,
        }).start(() => {
          setShowConnectionWarning(false);
        });
      }, 3000);
    } else if (isConnected && showConnectionWarning) {
      // Hide warning when reconnected
      Animated.timing(warningAnim, {
        toValue: 0,
        duration: 200,
        useNativeDriver: true,
      }).start(() => {
        setShowConnectionWarning(false);
      });
    }

    return () => {
      if (connectionAlertRef.current) {
        clearTimeout(connectionAlertRef.current);
      }
    };
  }, [isConnected, showConnectionWarning]);

  /* ---------------- TEXT INPUT ---------------- */

  const onChangeText = text => {
    LayoutAnimation.configureNext(LayoutAnimation.Presets.easeInEaseOut);
    setCurrentMessage(text);
  };

  /* ---------------- HANDLE SEND ---------------- */

  const handleSendWithConnectionCheck = () => {
    if (!isConnected) {
      Alert.alert(
        'Connection Lost',
        'Please check your internet connection and try again.',
        [{ text: 'OK', style: 'default' }]
      );
      return;
    }
    
    if (handleSend) {
      handleSend();
    }
  };

  /* ---------------- HANDLE RECORDING ---------------- */

  const handleStartRecording = async () => {
    if (!isConnected) {
      Alert.alert(
        'Connection Lost',
        'Cannot record audio while offline. Please check your connection.',
        [{ text: 'OK', style: 'default' }]
      );
      return;
    }
    
    await startRecording();
  };

  const startRecording = async () => {
    try {
      setIsRecording(true);
      setRecordingDuration(0);

      Sound.addRecordBackListener(e => {
        setRecordingDuration(Math.floor(e.currentPosition / 1000));
      });

      await Sound.startRecorder();
    } catch (err) {
      console.error(err);
      setIsRecording(false);
      Alert.alert('Error', 'Failed to start recording');
    }
  };

  const stopRecording = async () => {
    try {
      const uri = await Sound.stopRecorder();
      Sound.removeRecordBackListener();

      const duration = recordingDuration;

      setIsRecording(false);
      setRecordingDuration(0);

      if (uri && onSendRecordedAudio && isConnected) {
        onSendRecordedAudio(uri, duration);
      } else if (uri && !isConnected) {
        Alert.alert(
          'Offline',
          'Audio recorded but cannot be sent while offline. It will be sent when you reconnect.',
          [{ text: 'OK', style: 'default' }]
        );
      }
    } catch (err) {
      console.error(err);
      setIsRecording(false);
    }
  };

  const cancelRecording = async () => {
    try {
      await Sound.stopRecorder();
    } catch (_) {}
    Sound.removeRecordBackListener();
    setIsRecording(false);
    setRecordingDuration(0);
  };

  /* ---------------- SLIDE TO CANCEL ---------------- */

  const panResponder = useRef(
    PanResponder.create({
      onMoveShouldSetPanResponder: () => true,
      onPanResponderMove: (_, g) => {
        if (g.dx < 0) slideAnimX.setValue(g.dx);
      },
      onPanResponderRelease: (_, g) => {
        if (g.dx < -150) {
          Animated.timing(slideAnimX, {
            toValue: -400,
            duration: 200,
            useNativeDriver: true,
          }).start(() => {
            slideAnimX.setValue(0);
            cancelRecording();
          });
        } else {
          Animated.spring(slideAnimX, {
            toValue: 0,
            useNativeDriver: true,
          }).start(stopRecording);
        }
      },
    }),
  ).current;

  /* ---------------- CLEANUP ---------------- */

  useEffect(() => {
    return () => {
      Sound.removeRecordBackListener();
      if (typingTimeout) clearTimeout(typingTimeout);
      if (connectionAlertRef.current) clearTimeout(connectionAlertRef.current);
    };
  }, []);

  /* ---------------- UI ---------------- */

  const isSendDisabled = currentMessage.trim().length === 0 || !isConnected;
  const isRecordingDisabled = !isConnected;

  return (
    <>
      {swipeableMessage && (
        <ReplyMessageBar
          chatData={chatData}
          message={swipeableMessage}
          clearReply={clearReply}
        />
      )}

      {/* Connection Warning Banner */}
      {showConnectionWarning && (
        <Animated.View 
          style={[
            styles.connectionWarning,
            { 
              backgroundColor: colors.Red,
              opacity: warningAnim,
              transform: [{
                translateY: warningAnim.interpolate({
                  inputRange: [0, 1],
                  outputRange: [-20, 0]
                })
              }]
            }
          ]}
        >
          <Text style={[styles.connectionWarningText, { color: colors.White }]}>
            ⚠️ You're offline. Messages will be sent when reconnected.
          </Text>
        </Animated.View>
      )}

      <View style={styles.footerContainer}>
        {!isRecording && (
          <FloaButton
            onPickImage={onPickImage}
            onPickDocument={onPickDocument}
            onPickAudio={onPickAudio}
            navigation={navigation}
            setSelectedData={setSelectedData}
            isConnected={isConnected} // Pass to child component
          />
        )}

        {isRecording ? (
          <Animated.View
            {...panResponder.panHandlers}
            style={[
              styles.recordingContainer,
              { 
                backgroundColor: isConnected ? '#F2F2F2' : '#FFCCCB',
                transform: [{ translateX: slideAnimX }] 
              },
            ]}
          >
            <Text style={[
              styles.recordingText,
              { color: isConnected ? '#000' : '#666' }
            ]}>
              ⏺ {Sound.mmss(recordingDuration)} ← Slide to cancel
              {!isConnected && ' (Offline)'}
            </Text>
          </Animated.View>
        ) : (
          <View style={styles.inputWrapper}>
            <TextInput
              ref={textInputRef}
              value={currentMessage}
              onChangeText={onChangeText}
              placeholder={isConnected ? "Type here..." : "Offline - Type to queue..."}
              placeholderTextColor={isConnected ? colors.Placeholder : colors.Red}
              multiline
              editable={isConnected} // Disable input when offline if desired
              style={[
                styles.textInput,
                {
                  color: theme === 'light' ? colors.Black : colors.White,
                  backgroundColor: isConnected ? colors.Gray : '#FFE6E6',
                  borderWidth: 1,
                  borderColor: isConnected ? 'transparent' : colors.Red,
                },
              ]}
            />
          </View>
        )}

        <Animated.View style={{ transform: [{ scale: scaleAnim }] }}>
          {currentMessage.trim().length === 0 ? (
            <TouchableOpacity
              style={[
                styles.sendButtonView,
                isRecordingDisabled && styles.disabledButton
              ]}
              onLongPress={handleStartRecording}
              delayLongPress={300}
              disabled={isRecordingDisabled}
            >
              <Image 
                source={images.voice} 
                style={[
                  styles.sendImage,
                  isRecordingDisabled && styles.disabledIcon
                ]} 
              />
            </TouchableOpacity>
          ) : (
            <TouchableOpacity
              style={[
                styles.sendButtonView,
                isSendDisabled && styles.disabledButton
              ]}
              onPress={handleSendWithConnectionCheck}
              disabled={isSendDisabled}
            >
              <Image 
                source={images.Send} 
                style={[
                  styles.sendImage,
                  isSendDisabled && styles.disabledIcon
                ]} 
              />
            </TouchableOpacity>
          )}
        </Animated.View>
      </View>
    </>
  );
};

export default CustomChatFooter;

/* ---------------- STYLES ---------------- */

const styles = StyleSheet.create({
  footerContainer: {
    flexDirection: 'row',
    alignItems: 'flex-end',
    padding: 10,
    paddingTop: 5,
  },
  inputWrapper: {
    flex: 1,
    marginHorizontal: 8,
  },
  textInput: {
    borderRadius: 20,
    padding: 12,
    fontSize: 16,
    maxHeight: 100,
  },
  sendButtonView: {
    height: 44,
    width: 44,
    borderRadius: 22,
    backgroundColor: '#0A84FF',
    alignItems: 'center',
    justifyContent: 'center',
  },
  sendImage: {
    height: 22,
    width: 22,
    tintColor: 'white',
  },
  recordingContainer: {
    flex: 1,
    height: 44,
    justifyContent: 'center',
    paddingHorizontal: 16,
    borderRadius: 22,
  },
  recordingText: {
    fontSize: 16,
    fontWeight: '600',
  },
  disabledButton: {
    backgroundColor: '#CCCCCC',
    opacity: 0.7,
  },
  disabledIcon: {
    tintColor: '#666666',
  },
  connectionWarning: {
    position: 'absolute',
    top: -35,
    left: 10,
    right: 10,
    paddingVertical: 6,
    paddingHorizontal: 12,
    borderRadius: 15,
    alignItems: 'center',
    justifyContent: 'center',
    zIndex: 10,
    elevation: 3,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 1 },
    shadowOpacity: 0.2,
    shadowRadius: 1.5,
  },
  connectionWarningText: {
    fontSize: 12,
    fontWeight: '500',
    textAlign: 'center',
  },
});