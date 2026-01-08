/* eslint-disable react-native/no-unused-styles */
import React from 'react';
import { Text, StyleSheet, View, Image, TouchableOpacity } from 'react-native';
import { useAppSelector } from '../../../redux/store/hooks';
import useCustomTheme from '../../../hooks/useCustomTheme';
import {
  formatDuration,
  formatFileInfo,
  getMessageTypeInfo,
} from '../../../utils/MessageTypeHandler';

const ReplyMessageBar = ({ clearReply, message, chatData }) => {
  const { user } = useAppSelector(state => state.auth);
  const isCurrentUser = message?.senderId === user?._id;
  const { colors } = useCustomTheme();

  // Get message type info using the generic function
  const getMessageDisplayInfo = message => {
    const messageInfo = getMessageTypeInfo(
      message.type,
      message.fileName,
      message.total,
    );

    // Handle special cases for audio and file messages
    let displayText = messageInfo.text;

    if (message.type === 'audio' && message.total) {
      displayText = `Voice message (${formatDuration(
        parseInt(message.total),
      )})`;
    } else if (message.type === 'file' && message.total) {
      displayText = `${messageInfo.text} (${formatFileInfo(
        message.total,
        message.fileName,
      )})`;
    }

    return {
      ...messageInfo,
      text: displayText,
    };
  };

  return (
    <>
      <Text style={[styles.nameStyle, { color: colors.Black }]}>
        {isCurrentUser
          ? 'You'
          : chatData.friend_name === ''
          ? message?.senderName
          : chatData.friend_name}
      </Text>

      <View
        style={[
          styles.container,
          message.type === 'image' ? styles.imageHeight : styles.defaultHeight,
        ]}
      >
        <View style={styles.replyImageContainer}>
          <Image
            tintColor={colors.Black}
            style={styles.replyImage}
            source={require('../../../assets/images/reply.png')}
          />
        </View>

        {/* Text message */}
        {message.type === 'text' && (
          <View style={styles.messageContainer}>
            <Text
              style={[styles.messageText, { color: colors.Black }]}
              numberOfLines={2}
              ellipsizeMode="tail"
            >
              {message.text}
            </Text>
          </View>
        )}

        {/* Call message */}
        {message.type === 'call' && (
          <View style={styles.messageContainer}>
            <Text
              style={[styles.messageText, { color: colors.Black }]}
              numberOfLines={1}
              ellipsizeMode="tail"
            >
              {message.text?.split(',')[0]}
            </Text>
          </View>
        )}

        {/* Generic handler for media & files */}
        {(message.type === 'image' ||
          message.type === 'video' ||
          message.type === 'location' ||
          message.type === 'audio' ||
          message.audio ||
          message.file) && (
          <View style={styles.messageContainer}>
            {(() => {
              const messageInfo = getMessageDisplayInfo(message);
              const isMediaWithPreview =
                message.type === 'image' || message.type === 'video';

              return (
                <View
                  style={
                    isMediaWithPreview
                      ? styles.rowSpaceBetween
                      : styles.rowCenter
                  }
                >
                  <View style={styles.rowCenter}>
                    <Image
                      source={messageInfo.icon}
                      style={styles.mediaIcon}
                      tintColor={colors.Primary}
                      resizeMode="contain"
                    />
                    <View
                      style={
                        message.type === 'audio' || message.audio
                          ? styles.audioInfo
                          : message.file
                          ? styles.fileInfo
                          : {}
                      }
                    >
                      <Text
                        style={[styles.mediaText, { color: colors.Black }]}
                        numberOfLines={1}
                        ellipsizeMode="tail"
                      >
                        {messageInfo.text}
                      </Text>
                    </View>
                  </View>

                  {isMediaWithPreview && message.text && (
                    <Image
                      source={{ uri: message.text }}
                      style={styles.mediaPreview}
                    />
                  )}
                </View>
              );
            })()}
          </View>
        )}

        <TouchableOpacity
          style={styles.crossButton}
          onPress={clearReply}
          accessibilityLabel="Clear Reply"
        >
          <Image
            style={styles.crossButtonIcon}
            tintColor={colors.Black}
            source={require('../../../assets/images/cross-button.png')}
          />
        </TouchableOpacity>
      </View>
    </>
  );
};

export default ReplyMessageBar;

const styles = StyleSheet.create({
  container: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingVertical: 8,
    borderBottomWidth: 1,
    borderBottomColor: 'lightgrey',
  },
  imageHeight: {
    height: 60,
  },
  defaultHeight: {
    height: 50,
  },
  replyImage: {
    width: 20,
    height: 20,
  },
  replyImageContainer: {
    paddingLeft: 8,
    paddingRight: 6,
    borderRightWidth: 2,
    borderRightColor: '#24B38A',
    marginRight: 6,
    height: '100%',
    justifyContent: 'center',
  },
  messageContainer: {
    flex: 1,
    paddingRight: 8,
  },
  messageText: {
    fontSize: 14,
    lineHeight: 18,
  },
  rowSpaceBetween: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  rowCenter: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  mediaIcon: {
    height: 20,
    width: 20,
    marginRight: 8,
    alignSelf: 'center',
    resizeMode: 'contain',
  },
  mediaText: {
    fontSize: 14,
    fontWeight: '500',
    textAlignVertical: 'center',
    includeFontPadding: false,
  },
  mediaPreview: {
    height: 40,
    width: 40,
    borderRadius: 6,
  },
  audioInfo: {
    flex: 1,
    justifyContent: 'center',
  },
  fileInfo: {
    flex: 1,
    justifyContent: 'center',
  },
  crossButton: {
    padding: 4,
  },
  crossButtonIcon: {
    width: 24,
    height: 24,
  },
  nameStyle: {
    fontSize: 16,
    marginLeft: 10,
    fontWeight: 'bold',
  },
});
