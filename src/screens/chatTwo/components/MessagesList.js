import React, { useCallback, useEffect, useRef, useState } from 'react';
import {
  StyleSheet,
  View,
  ActivityIndicator,
  TouchableOpacity,
  LayoutAnimation,
  FlatList,
} from 'react-native';

import useCustomTheme from '../../../hooks/useCustomTheme';
import SwipeableMessage from './SwipeableMessageWrapper';
import ReplyMessage from './ReplyMessage';
import TextMessage from './TextMessage';
import FileMessage from './FileMessage';
import ImageMessage from './ImageMessage';
import VideoMessage from './VideoMessage';
import AudioFile from './AudioFile';
import CallMessage from './CallMessage';
import AnimatedReaction from './AnimatedReaction';
import DeletedMessageComponent from './DeletedMessageComponent';
import ReactionContainer from './ReactionContainer';

const PER_PAGE = 10;

const MessageList = ({
  chatData,
  allMessages,
  onLongPress,
  onPress,
  selectedMessages,
  onSwipe,
}) => {
  const { colors } = useCustomTheme();

  const [messages, setMessages] = useState([]);
  const [page, setPage] = useState(1);
  const [hasMore, setHasMore] = useState(true);
  const [loadingMore, setLoadingMore] = useState(false);

  const listRef = useRef(null);
  const messageRefs = useRef({});

  const [reactionPosition, setReactionPosition] = useState({ x: 0, y: 0 });
  const [selectedMessage, setSelectedMessage] = useState(null);

  const totalPages = Math.ceil(allMessages.length / PER_PAGE);

  const fetchMessages = useCallback(
    (pageNumber, append = false) => {
      if (pageNumber > totalPages) {
        setHasMore(false);
        return;
      }

      const start = (pageNumber - 1) * PER_PAGE;
      const newMessages = allMessages.slice(start, start + PER_PAGE);

      setMessages(prev => (append ? [...prev, ...newMessages] : newMessages));
      setPage(pageNumber);
      setHasMore(pageNumber < totalPages);
    },
    [allMessages, totalPages],
  );

  useEffect(() => {
    fetchMessages(1);
  }, [fetchMessages]);

  useEffect(() => {
    if (messages.length > 0 && allMessages.length === 0) {
      setMessages([]);
    }
  }, [allMessages]);

  useEffect(() => {
    if (selectedMessages.length === 0) {
      setSelectedMessage(null);
    }
  }, [selectedMessages]);

  const loadMore = () => {
    if (hasMore && !loadingMore) {
      setLoadingMore(true);
      const nextPage = page + 1;

      setTimeout(() => {
        fetchMessages(nextPage, true);
        setLoadingMore(false);
      }, 500);
    }
  };

  const handleLongPress = msg => {
    if (!msg.isDeleted) {
      const ref = messageRefs.current[msg._id];
      if (ref) {
        ref.measureInWindow((x, y) => {
          setReactionPosition({ x, y: y + 150 });
          setSelectedMessage(msg);
        });
      }
    }
    onLongPress(msg);
  };

  const handleReactionSelect = reaction => {
    if (selectedMessage) {
      LayoutAnimation.configureNext(LayoutAnimation.Presets.easeInEaseOut);
      onPress(selectedMessage, reaction);
      setSelectedMessage(null);
    }
  };

  const renderItem = useCallback(
    ({ item, index }) => {
      const isCurrentUser = item?.senderId === chatData?.my_Id;
      const messageAlignmentStyle = isCurrentUser
        ? styles.alignEnd
        : styles.alignStart;

      const isSelected = selectedMessages.some(msg => msg._id === item._id);

      const selectedStyle = isSelected
        ? styles.selectedStyle
        : { backgroundColor: colors.White };

      return (
        <SwipeableMessage
          message={item}
          onSwipe={onSwipe}
          disabled={item.isDeleted}
        >
          <View
            ref={ref => {
              if (ref) messageRefs.current[item._id] = ref;
            }}
            style={[styles.messageTile, messageAlignmentStyle, selectedStyle]}
          >
            {/* Reply */}
            {item.isChild && !item.isDeleted && (
              <ReplyMessage
                selectedMessages={selectedMessages}
                message={item}
                index={index}
                isCurrentUser={isCurrentUser}
                allMessages={allMessages}
                myId={chatData?.my_Id}
                chatData={chatData}
              />
            )}

            {/* Text */}
            {!item.isChild && item.type === 'text' && !item.isDeleted && (
              <TouchableOpacity
                onLongPress={() => handleLongPress(item)}
                onPress={() => {
                  setSelectedMessage(null);
                  onPress(item);
                }}
              >
                <TextMessage
                  selectedMessages={selectedMessages}
                  message={item}
                  index={index}
                  isCurrentUser={isCurrentUser}
                />
              </TouchableOpacity>
            )}

            {/* Files */}
            {!item.isChild &&
              item.type?.startsWith('application/') &&
              !item.isDeleted && (
                <TouchableOpacity
                  onLongPress={() => handleLongPress(item)}
                  onPress={() => {
                    setSelectedMessage(null);
                    onPress(item);
                  }}
                >
                  <FileMessage
                    selectedMessages={selectedMessages}
                    message={item}
                    index={index}
                    isCurrentUser={isCurrentUser}
                  />
                </TouchableOpacity>
              )}

            {/* Image */}
            {!item.isChild && item.type === 'image' && !item.isDeleted && (
              <ImageMessage
                selectedMessages={selectedMessages}
                message={item}
                index={index}
                isCurrentUser={isCurrentUser}
                onLongPress={() => handleLongPress(item)}
              />
            )}

            {/* Video */}
            {!item.isChild && item.type === 'video' && !item.isDeleted && (
              <VideoMessage
                selectedMessages={selectedMessages}
                message={item}
                index={index}
                isCurrentUser={isCurrentUser}
                onLongPress={() => handleLongPress(item)}
              />
            )}

            {/* Audio */}
            {!item.isChild &&
              item.type?.startsWith('audio/') &&
              !item.isDeleted && (
                <TouchableOpacity
                  onLongPress={() => handleLongPress(item)}
                  onPress={() => {
                    setSelectedMessage(null);
                    onPress(item);
                  }}
                >
                  <AudioFile
                    selectedMessages={selectedMessages}
                    message={item}
                    index={index}
                    isCurrentUser={isCurrentUser}
                  />
                </TouchableOpacity>
              )}

            {/* Call */}
            {!item.isChild && item.type === 'call' && !item.isDeleted && (
              <CallMessage
                selectedMessages={selectedMessages}
                message={item}
                index={index}
                isCurrentUser={isCurrentUser}
              />
            )}

            {/* Deleted */}
            {item.isDeleted && (
              <DeletedMessageComponent
                selectedMessages={selectedMessages}
                message={item}
                index={index}
                isCurrentUser={isCurrentUser}
              />
            )}

            {/* Reaction */}
            {!item.isDeleted && item.reaction !== '' && (
              <AnimatedReaction
                isCurrentUser={isCurrentUser}
                emoji={item.reaction}
              />
            )}
          </View>
        </SwipeableMessage>
      );
    },
    [chatData?.my_Id, selectedMessages, allMessages],
  );

  const renderTopLoader = () =>
    loadingMore ? (
      <View style={styles.loaderContainer}>
        <ActivityIndicator size="large" color={colors.Primary} />
      </View>
    ) : null;

  return (
    <View style={[styles.container, styles.padTop]}>
      <FlatList
        ref={listRef}
        data={messages}
        renderItem={renderItem}
        keyExtractor={item => item._id}
        inverted
        onEndReached={loadMore}
        onEndReachedThreshold={0.1}
        ListFooterComponent={renderTopLoader}
        showsVerticalScrollIndicator={false}
        scrollEventThrottle={100}
        extraData={{ selectedMessages, allMessages }}
        removeClippedSubviews
        initialNumToRender={20}
        maxToRenderPerBatch={20}
        windowSize={10}
      />

      {selectedMessage && (
        <ReactionContainer
          position={reactionPosition}
          onClose={() => setSelectedMessage(null)}
          messageId={selectedMessage._id}
          onSelectReaction={handleReactionSelect}
        />
      )}
    </View>
  );
};

export default MessageList;

const styles = StyleSheet.create({
  container: { flex: 1 },
  padTop: { paddingTop: 105 },
  messageTile: {
    flex: 1,
    paddingHorizontal: 10,
  },
  alignStart: {
    alignItems: 'flex-start',
  },
  alignEnd: {
    alignItems: 'flex-end',
  },
  loaderContainer: {
    paddingVertical: 15,
    justifyContent: 'center',
    alignItems: 'center',
  },
  selectedStyle: {
    backgroundColor: 'rgba(36, 179, 138, 0.5)',
    marginBottom: 5,
  },
});
