import React, { useCallback } from 'react';
import {
  FlatList,
  StyleSheet,
  Text,
  View,
  TouchableOpacity,
  Image,
  Dimensions,
} from 'react-native';
import { formatDistanceToNow } from 'date-fns';
import Animated, { FadeInDown, FadeOut } from 'react-native-reanimated';
import Ionicons from 'react-native-vector-icons/Ionicons';
import MaterialIcons from 'react-native-vector-icons/MaterialCommunityIcons';
import FastImage from 'react-native-fast-image';
import { useNavigation } from '@react-navigation/native';

import useCustomTheme from '../../../hooks/useCustomTheme';
import { useAppSelector } from '../../../redux/store/hooks';
import { strings } from '../../../constants';
import { images } from '../../../assets/images';
import { FONTS } from '../../../theme/GlobalStyle';
import {
  formatDuration,
  formatFileInfo,
  getMessageTypeInfo,
} from '../../../utils/MessageTypeHandler';

const { width } = Dimensions.get('screen');

const FlatListComponent = ({ chatData, myId }) => {
  console.log(chatData, 'sdavfcghjdesvah');
  const { colors } = useCustomTheme();
  const { user } = useAppSelector(state => state.auth);
  const { theme } = useAppSelector(state => state.theme);
  const navigation = useNavigation();

  // Message status icon
  const checkMessageStatus = message => {
    switch (message.msgStatus) {
      case 'sent':
        return <Ionicons name="checkmark" size={15} color="#000" />;
      case 'delivered':
        return <Ionicons name="checkmark-done" size={15} color="#000" />;
      case 'seen':
        return (
          <Ionicons name="checkmark-done" size={15} color={colors.Primary} />
        );
      case 'pending':
        return (
          <MaterialIcons
            name="clock-time-four-outline"
            size={12}
            color="#000"
            style={styles.pendingIcon}
          />
        );
      default:
        return null;
    }
  };

  // Navigate to chat
  const handleNavigation = useCallback(
    item => () => {
      navigation.navigate(strings.ChatScreen, { chatData: item });
    },
    [navigation],
  );

  // Call message icon style
  const getLastMessageStyle = isMissedCall => ({
    height: 14,
    width: 14,
    tintColor: isMissedCall ? 'red' : '#000',
    marginTop: 4,
    marginLeft: 5,
    marginRight: 4,
  });

  // Last message renderer
  const getLastMessage = item => {
    if (item.msgType === 'text') {
      return (
        <Text
          style={[styles.lastMessage, { color: colors.BlackA }]}
          numberOfLines={1}
        >
          {item.lastMessage}
        </Text>
      );
    }

    if (item.msgType === 'call') {
      const msg = item.lastMessage?.split(',') || [];
      const isMissedCall =
        msg[1] === 'No answer' && user?._id !== item.senderId;
      const isVoiceCall = msg[0] === 'Voice Call';

      return (
        <View style={styles.callView}>
          <Image
            source={
              user?._id === item.senderId
                ? images.OutgoingCall
                : images.IncomingCall
            }
            style={getLastMessageStyle(isMissedCall)}
          />
          <Text
            style={[styles.lastMessage, { color: colors.BlackA }]}
            numberOfLines={1}
          >
            {isMissedCall
              ? `Missed ${isVoiceCall ? 'voice' : 'video'} call`
              : isVoiceCall
              ? 'Voice call'
              : 'Video call'}
          </Text>
        </View>
      );
    }

    const messageInfo = getMessageTypeInfo(
      item.msgType,
      item.fileName,
      item.total,
    );

    let displayText = messageInfo.text;

    if (item.msgType === 'audio' && item.total) {
      displayText = `Audio (${formatDuration(parseInt(item.total, 10))})`;
    }

    if (item.msgType === 'file' && item.total) {
      displayText = `${messageInfo.text} (${formatFileInfo(
        item.total,
        item.fileName,
      )})`;
    }

    return (
      <View style={styles.mediaMessageView}>
        <Image
          source={messageInfo.icon}
          style={styles.mediaIcon}
          tintColor={colors.Primary}
        />
        <Text
          style={[styles.lastMessage, { color: colors.BlackA }]}
          numberOfLines={1}
        >
          {displayText}
        </Text>
      </View>
    );
  };

  // Render each chat item
  const renderItem = useCallback(
    ({ item, index }) => {
      const relativeDate =
        item.date && item.date.trim()
          ? formatDistanceToNow(new Date(item.date), { addSuffix: true })
          : '';

      const friendName = item.fullName || item.titra_no || 'User';

      return (
        <TouchableOpacity onPress={handleNavigation(item)}>
          <Animated.View
            style={[styles.chatItem, { backgroundColor: colors.TileBgColor }]}
            entering={FadeInDown.delay((index % 20) * 100).springify()}
            exiting={FadeOut}
          >
            <View style={styles.profileContainer}>
              <FastImage
                source={{ uri: item.picture || '' }}
                style={styles.profilePicture}
              />
              {item.unreadCount > 0 && (
                <View
                  style={[
                    styles.unreadIndicator,
                    { backgroundColor: colors.Primary },
                  ]}
                >
                  <Text
                    style={[
                      styles.unreadText,
                      {
                        color: theme === 'light' ? colors.White : colors.Black,
                      },
                    ]}
                  >
                    {item.unreadCount}
                  </Text>
                </View>
              )}
            </View>

            <View style={styles.messageContainer}>
              <Text style={[styles.name, { color: colors.Primary }]}>
                {friendName}
              </Text>
              <View style={styles.lastMessageContainer}>
                {item.senderId === myId &&
                  item.msgType !== 'call' &&
                  checkMessageStatus(item)}
                {item.msgType ? (
                  getLastMessage(item)
                ) : (
                  <Text
                    style={[styles.lastMessage, { color: colors.BlackA }]}
                    numberOfLines={1}
                  >
                    No messages yet
                  </Text>
                )}
              </View>
            </View>

            <Text style={[styles.date, { color: colors.BlackA }]}>
              {relativeDate}
            </Text>
          </Animated.View>
        </TouchableOpacity>
      );
    },
    [colors, theme, myId, user, handleNavigation],
  );

  const renderEmptyComponent = () => (
    <View style={styles.emptyContainer}>
      <Image source={images.NoChatFound} style={styles.emptyImage} />
      <Text style={[FONTS.h18, { color: colors.Primary }, styles.heading]}>
        No Conversation
      </Text>
      <Text style={[FONTS.h12_, { color: colors.Primary }]}>
        There are no chats in your feed
      </Text>
    </View>
  );

  return (
    <View style={styles.container}>
      <FlatList
        data={chatData}
        renderItem={renderItem}
        keyExtractor={item => item.roomId}
        contentContainerStyle={[
          styles.flatListContent,
          !chatData?.length && styles.emptyListContent,
        ]}
        showsVerticalScrollIndicator={false}
        ListEmptyComponent={renderEmptyComponent}
      />
    </View>
  );
};

export default FlatListComponent;

const styles = StyleSheet.create({
  container: {
    flex: 1,
  },
  flatListContent: {
    paddingTop: 10,
    paddingBottom: 20,
  },
  emptyListContent: {
    flexGrow: 1,
    justifyContent: 'center',
    alignItems: 'center',
  },
  chatItem: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 15,
    paddingHorizontal: 16,
    paddingVertical: 12,
    borderRadius: 8,
  },
  profileContainer: {
    position: 'relative',
  },
  profilePicture: {
    width: 45,
    height: 45,
    borderRadius: 22.5,
    marginRight: 12,
    resizeMode: 'cover',
    overflow: 'hidden',
  },
  unreadIndicator: {
    position: 'absolute',
    top: 0,
    right: 0,
    width: 22,
    height: 22,
    borderRadius: 11,
    alignItems: 'center',
    justifyContent: 'center',
  },
  unreadText: {
    fontSize: 12,
    fontWeight: 'bold',
  },
  messageContainer: {
    flex: 1,
    marginLeft: 8,
  },
  name: {
    fontSize: 14,
    fontWeight: 'bold',
  },
  lastMessage: {
    fontSize: 14,
    marginTop: 4,
    width: '90%',
    marginLeft: 0,
    textAlignVertical: 'center',
    includeFontPadding: false,
  },
  date: {
    fontSize: 10,
  },
  emptyContainer: {
    alignItems: 'center',
  },
  emptyImage: {
    height: 300,
    width: width - 50,
    resizeMode: 'contain',
  },
  lastMessageContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    width: '100%',
  },
  pendingIcon: {
    marginTop: 5,
  },
  heading: {
    marginTop: -20,
    marginBottom: 5,
  },
  callView: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  mediaMessageView: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'flex-start',
    flex: 1,
  },
  mediaIcon: {
    height: 18,
    width: 18,
    marginHorizontal: 5,
    alignSelf: 'center',
    resizeMode: 'contain',
  },
});
