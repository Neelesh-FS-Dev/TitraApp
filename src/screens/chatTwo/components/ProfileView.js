import React from 'react';
import { Image, StyleSheet, Text, TouchableOpacity, View } from 'react-native';
import { useNavigation } from '@react-navigation/native';
import useCustomTheme from '../../../hooks/useCustomTheme';
import { useAppSelector } from '../../../redux/store/hooks';
import { images } from '../../../assets/images';
import FastImage from 'react-native-fast-image';
import { strings } from '../../../constants';
import helper from '../../../utils/helpers';

const ProfileView = ({ chatData, isOnline, isTyping }) => {
  const navigation = useNavigation();
  const { colors } = useCustomTheme();
  const { theme } = useAppSelector(state => state.theme);

  return (
    <View style={styles.profileView}>
      {/* Back Button */}
      <TouchableOpacity
        hitSlop={styles.hitSlop}
        style={styles.backButton}
        onPress={() => navigation.goBack()}
      >
        <Image source={images.Back} style={{ width: 25, height: 25 }} />
      </TouchableOpacity>

      {/* Profile Image */}
      <TouchableOpacity
        activeOpacity={0.9}
        style={styles.profileContainer}
        onPress={() => {
          navigation.navigate(strings.ViewChatProfile, { chatData });
        }}
      >
        <FastImage
          uri={chatData?.picture ?? ''}
          style={styles.profilePicture}
        />
      </TouchableOpacity>

      {/* Name + Status */}
      <TouchableOpacity
        activeOpacity={0.9}
        style={styles.messageContainer}
        onPress={() => {
          navigation.navigate(strings.ViewChatProfile, { chatData });
        }}
      >
        <Text
          style={[
            styles.name,
            { color: theme === 'light' ? colors.White : colors.Black },
          ]}
        >
          {chatData.friend_name === ''
            ? chatData.titra_no
            : chatData.friend_name}
        </Text>

        <Text
          style={[
            styles.lastMessage,
            { color: theme === 'light' ? colors.White : colors.Black },
          ]}
          numberOfLines={1}
        >
          {isOnline ? (isTyping ? 'Typing...' : 'online') : ''}
        </Text>
      </TouchableOpacity>

      {/* Call Buttons */}
      <View style={styles.callView}>
        <TouchableOpacity
          hitSlop={styles.hitSlop}
          style={styles.backButton}
          onPress={() => {
            navigation.navigate(strings.ActiveCallScreen, {
              chatData: {
                ...chatData,
                callType: 'video',
                from: true,
                callId: helper.generateMessageId(),
              },
            });
          }}
        >
          <Image source={images.CallVideo} style={{ width: 23, height: 23 }} />
        </TouchableOpacity>

        <TouchableOpacity
          hitSlop={styles.hitSlop}
          style={styles.rightButton}
          onPress={() => {
            navigation.navigate(strings.ActiveCallScreen, {
              chatData: {
                ...chatData,
                callType: 'audio',
                from: true,
                callId: helper.generateMessageId(),
              },
            });
          }}
        >
          <Image source={images.CallAudio} style={{ width: 20, height: 20 }} />
        </TouchableOpacity>
      </View>
    </View>
  );
};

export default ProfileView;

const styles = StyleSheet.create({
  profileView: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 15,
    borderRadius: 8,
  },
  profileContainer: {
    position: 'relative',
  },
  profilePicture: {
    width: 40,
    height: 40,
    borderRadius: 20,
    marginRight: 8,
    resizeMode: 'cover',
    overflow: 'hidden',
  },
  messageContainer: {
    flex: 1,
    marginLeft: 5,
  },
  name: {
    fontSize: 16,
    fontWeight: 'bold',
  },
  lastMessage: {
    fontSize: 14,
    marginTop: 1,
    maxWidth: '80%',
    marginLeft: 5,
  },
  backButton: {
    marginRight: 10,
  },
  rightButton: {
    marginRight: 5,
    marginLeft: 10,
  },
  hitSlop: {
    top: 5,
    bottom: 5,
    left: 5,
    right: 5,
  },
  callView: {
    flexDirection: 'row',
    alignItems: 'center',
  },
});
