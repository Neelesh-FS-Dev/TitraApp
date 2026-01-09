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
}) => {
  const { colors } = useCustomTheme();
  const { theme } = useAppSelector(state => state.theme);

  const textInputRef = useRef(null);

  const [isRecording, setIsRecording] = useState(false);
  const [recordingDuration, setRecordingDuration] = useState(0);

  const slideAnimX = useRef(new Animated.Value(0)).current;
  const scaleAnim = useRef(new Animated.Value(1)).current;

  /* ---------------- TEXT INPUT ---------------- */

  const onChangeText = text => {
    LayoutAnimation.configureNext(LayoutAnimation.Presets.easeInEaseOut);
    setCurrentMessage(text);
  };

  /* ---------------- RECORDING ---------------- */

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

      if (uri && onSendRecordedAudio) {
        onSendRecordedAudio(uri, duration);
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
    };
  }, []);

  /* ---------------- UI ---------------- */

  return (
    <>
      {swipeableMessage && (
        <ReplyMessageBar
          chatData={chatData}
          message={swipeableMessage}
          clearReply={clearReply}
        />
      )}

      <View style={styles.footerContainer}>
        {!isRecording && (
          <FloaButton
            onPickImage={onPickImage}
            onPickDocument={onPickDocument}
            onPickAudio={onPickAudio}
            navigation={navigation}
            setSelectedData={setSelectedData}
          />
        )}

        {isRecording ? (
          <Animated.View
            {...panResponder.panHandlers}
            style={[
              styles.recordingContainer,
              { transform: [{ translateX: slideAnimX }] },
            ]}
          >
            <Text style={styles.recordingText}>
              ⏺ {Sound.mmss(recordingDuration)} ← Slide to cancel
            </Text>
          </Animated.View>
        ) : (
          <View style={styles.inputWrapper}>
            <TextInput
              ref={textInputRef}
              value={currentMessage}
              onChangeText={onChangeText}
              placeholder="Type here..."
              placeholderTextColor={colors.Placeholder}
              multiline
              style={[
                styles.textInput,
                {
                  color: theme === 'light' ? colors.Black : colors.White,
                  backgroundColor: colors.Gray,
                },
              ]}
            />
          </View>
        )}

        <Animated.View style={{ transform: [{ scale: scaleAnim }] }}>
          {currentMessage.trim().length === 0 ? (
            <TouchableOpacity
              style={styles.sendButtonView}
              onLongPress={startRecording}
              delayLongPress={300}
            >
              <Image source={images.voice} style={styles.sendImage} />
            </TouchableOpacity>
          ) : (
            <TouchableOpacity
              style={styles.sendButtonView}
              onPress={handleSend}
            >
              <Image source={images.Send} style={styles.sendImage} />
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
    backgroundColor: '#F2F2F2',
  },
  recordingText: {
    fontSize: 16,
    fontWeight: '600',
  },
});
