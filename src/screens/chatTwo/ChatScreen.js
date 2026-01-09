import {
  StatusBar,
  StyleSheet,
  View,
  AppState,
  KeyboardAvoidingView,
  Platform,
  TouchableOpacity,
  Text,
  Alert,
  Keyboard,
} from 'react-native';
import React, {
  useCallback,
  useEffect,
  useMemo,
  useState,
  useRef,
} from 'react';
import { useFocusEffect, useRoute } from '@react-navigation/native';
import { BlurView } from '@react-native-community/blur';
import { useNavigation } from '@react-navigation/native';
import NetInfo from '@react-native-community/netinfo';
import { pick, types } from '@react-native-documents/picker';

import CustomChatFooter from './components/CustomChatFooter';
import MessageList from './components/MessagesList';
import ProfileView from './components/ProfileView';
import OperationView from './components/OperationView';
import { FilePreviewModal, LoadingPage } from '../../components';
import { DeleteMessagesModal, DocumentViewer } from '../../components/sheets';
import { PreviewModal } from '../../components/sheets/PreviewModal';

import { useAppDispatch, useAppSelector } from '../../redux/store/hooks';
import { setCredentials } from '../../redux/slices/authSlice';
import useCustomTheme from '../../hooks/useCustomTheme';
import { useImage } from '../../hooks/useImage';
import { useFile } from '../../hooks/useFile';

import socketServices from '../../services/socketService';
import { API } from '../../services/Api';
import { storage, User_KEY } from '../../utils/storage';
import { requestPermissionAndGetToken } from '../../fcm/Notifications';
import helper from '../../utils/helpers';
import { strings } from '../../constants';

import {
  getDB,
  readMessages,
  saveMessages,
  updateAllMessagesStatus,
  updateFileMessage,
  updateImageMessage,
  updateMediaUploadingProgress,
  updateMediaUploadingTotal,
  updateMessage,
  updateMessageReaction,
  updateVideoMessage,
} from '../../database/db';

const MSG_STATUS = ['pending', 'sent', 'delivered', 'seen'];
const DOC_TYPES = [
  'application/pdf',
  'application/msword',
  'application/vnd.openxmlformats-officedocument.wordprocessingml.document',
  'application/vnd.ms-excel',
  'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',
  'application/vnd.ms-powerpoint',
  'application/vnd.openxmlformats-officedocument.presentationml.presentation',
];

const ChatScreen = () => {
  const route = useRoute();
  const { colors } = useCustomTheme();
  const dispatch = useAppDispatch();
  const navigation = useNavigation();
  const { user } = useAppSelector(state => state.auth);

  const chatData = route.params?.chatData;
  const appStateRef = useRef(AppState.currentState);
  const joinedRoomRef = useRef(false);

  // State
  const [isOnline, setIsOnline] = useState(false);
  const [isLoading, setIsLoading] = useState(false);
  const [isTyping, setIsTyping] = useState(false);
  const [allMessages, setAllMessages] = useState([]);
  const [currentMessage, setCurrentMessage] = useState('');
  const [selectedMessages, setSelectedMessages] = useState([]);
  const [isVisibleDeleteModal, setIsVisibleDeleteModal] = useState(false);
  const [swipeableMessage, setSwipeAbleMessage] = useState(null);
  const [viewingFile, setViewingFile] = useState(null);

  const {
    selectedData,
    addMoreImages,
    removeImage,
    clearSelection,
    pickImageData,
    setSelectedData,
  } = useImage();
  const {
    selectedFiles,
    pickDocuments,
    clearSelectedFiles,
    removeFileAtIndex,
  } = useFile();

  const isBlocked = useMemo(
    () =>
      user?.blockedUsers?.some(b => b.user === chatData?.friend_id) ?? false,
    [user?.blockedUsers, chatData?.friend_id],
  );

  const roomId = useMemo(
    () => (chatData ? `${chatData.my_Id}_${chatData.friend_id}` : null),
    [chatData],
  );

  // ============= SOCKET HANDLERS =============
  const handleReceiveMessage = useCallback(
    msg => {
      if (!chatData) return;

      const db = getDB();
      const msgRoomId = `${msg.receiverId}_${msg.senderId}`;
      const messageToSave = { ...msg, roomId: msgRoomId };
      const isCurrentRoom = msgRoomId === roomId;
      const status =
        isCurrentRoom && appStateRef.current === 'active'
          ? 'seen'
          : 'delivered';

      socketServices.emit('messageStatusUpdate', {
        messageId: msg._id,
        receiverId: msg.receiverId,
        status,
        senderId: msg.senderId,
      });

      if (isCurrentRoom) {
        setAllMessages(prev => [messageToSave, ...prev]);
      }

      updateMessage(db, { _id: msg._id, msgStatus: status });
    },
    [chatData, roomId],
  );

  const handleUpdateMessageStatus = useCallback(({ messageId, status }) => {
    setAllMessages(prev =>
      prev.map(msg => {
        if (msg._id !== messageId) return msg;
        const currentIdx = MSG_STATUS.indexOf(msg.msgStatus);
        const newIdx = MSG_STATUS.indexOf(status);
        return newIdx > currentIdx ? { ...msg, msgStatus: status } : msg;
      }),
    );

    const db = getDB();
    updateMessage(db, { _id: messageId, msgStatus: status });
  }, []);

  const handleDeleteMessage = useCallback(
    ({ messageIds, senderId, receiverId }) => {
      if (!chatData) return;

      const msgRoomId = `${receiverId}_${senderId}`;
      if (msgRoomId !== roomId) return;

      setAllMessages(prev => {
        if (prev.length === 1) return [];
        return prev
          .map(msg => {
            if (!messageIds.includes(msg._id) || msg.isDeleted) return msg;
            return { ...msg, isDeleted: true, deletedAt: String(new Date()) };
          })
          .filter(Boolean);
      });

      helper.deleteMessage(messageIds);
    },
    [chatData, roomId],
  );

  const handleUpdateAllMessageStatus = useCallback(
    ({ senderId, receiverId, status }) => {
      if (!chatData || `${receiverId}_${senderId}` !== roomId) return;

      setAllMessages(prev => prev.map(msg => ({ ...msg, msgStatus: status })));

      const db = getDB();
      updateAllMessagesStatus(db, {
        roomId,
        receiverId: senderId,
        msgStatus: status,
      });
    },
    [chatData, roomId],
  );

  const handleUpdateMessageReaction = useCallback(
    ({ senderId, receiverId, messageId, reaction }) => {
      if (!chatData || `${receiverId}_${senderId}` !== roomId) return;

      setAllMessages(prev =>
        prev.map(msg => (msg._id === messageId ? { ...msg, reaction } : msg)),
      );

      const db = getDB();
      updateMessageReaction(db, { _id: messageId, reaction });
    },
    [chatData, roomId],
  );

  // ============= SOCKET EVENT SETUP =============
  const socketHandlers = useMemo(
    () => ({
      userOnline: ({ userId }) => {
        if (chatData?.friend_id === userId && !isBlocked) setIsOnline(true);
      },
      userOffline: ({ userId }) => {
        if (chatData?.friend_id === userId) setIsOnline(false);
      },
      friendOnline: ({ friendId, isOnline: status }) => {
        if (chatData?.friend_id === friendId) {
          setIsOnline(status !== 0 && !isBlocked);
        }
      },
      typing: ({ userId, typing }) => {
        if (chatData?.friend_id === userId) setIsTyping(typing);
      },
      ping: () => socketServices.emit('pong'),
      receiveMessage: handleReceiveMessage,
      messageStatusUpdated: handleUpdateMessageStatus,
      deleteMessages: handleDeleteMessage,
      allMessageSeen: handleUpdateAllMessageStatus,
      updateReaction: handleUpdateMessageReaction,
      receiveCallMessage: () => {},
    }),
    [
      chatData,
      isBlocked,
      handleReceiveMessage,
      handleUpdateMessageStatus,
      handleDeleteMessage,
      handleUpdateAllMessageStatus,
      handleUpdateMessageReaction,
    ],
  );

  useEffect(() => {
    const events = Object.entries(socketHandlers);
    events.forEach(([event, handler]) => socketServices.on(event, handler));
    return () => events.forEach(([event]) => socketServices.off(event));
  }, [socketHandlers]);

  // ============= ROOM MANAGEMENT =============
  const joinRoom = useCallback(async () => {
    if (!chatData || joinedRoomRef.current) return;

    try {
      const fcmToken = await requestPermissionAndGetToken();

      socketServices.emit('register', {
        userId: chatData.my_Id,
        fcmToken,
        existingUser: user,
      });

      setTimeout(() => {
        socketServices.emit('joinRoom', {
          userA: chatData.my_Id,
          userB: chatData.friend_id,
        });
        joinedRoomRef.current = true;
      }, 80);

      setTimeout(() => {
        socketServices.emit('checkOnlineStatusOfFriend', {
          friendId: chatData.friend_id,
          myId: chatData.my_Id,
        });
      }, 100);
    } catch (error) {
      console.error('Join room error:', error);
    }
  }, [chatData, user]);

  const leaveRoom = useCallback(() => {
    if (!chatData || !joinedRoomRef.current) return;

    try {
      socketServices.emit('leaveRoom', {
        userA: chatData.my_Id,
        userB: chatData.friend_id,
      });
      joinedRoomRef.current = false;
      Keyboard.dismiss();
    } catch (error) {
      console.error('Leave room error:', error);
    }
  }, [chatData]);

  const loadMessages = useCallback(async () => {
    if (!roomId) return;

    try {
      const db = getDB();
      const messages = await readMessages(db, roomId);
      setAllMessages(messages);
    } catch (error) {
      console.error('Load messages error:', error);
      setAllMessages([]);
    }
  }, [roomId]);

  // ============= LIFECYCLE =============
  useFocusEffect(
    useCallback(() => {
      if (!socketServices.isConnected()) socketServices.forceReconnect();
    }, []),
  );

  useFocusEffect(
    useCallback(() => {
      setAllMessages([]);
      setSelectedMessages([]);
      loadMessages();
      joinRoom();
      return leaveRoom;
    }, [loadMessages, joinRoom, leaveRoom]),
  );

  useFocusEffect(
    useCallback(() => {
      if (!chatData) return;

      socketServices.emit('allMessageSeen', {
        senderId: chatData.my_Id,
        receiverId: chatData.friend_id,
        status: 'seen',
      });

      const db = getDB();
      updateAllMessagesStatus(db, {
        roomId,
        receiverId: chatData.my_Id,
        msgStatus: 'seen',
      });
    }, [chatData, roomId]),
  );

  useEffect(() => {
    const unsubscribe = NetInfo.addEventListener(async state => {
      if (!state.isConnected) setIsOnline(false);
    });
    return unsubscribe;
  }, []);

  useEffect(() => {
    if (!chatData || !user) return;

    const subscription = AppState.addEventListener(
      'change',
      async nextAppState => {
        appStateRef.current = nextAppState;

        if (nextAppState === 'background') {
          leaveRoom();
        } else if (nextAppState === 'active') {
          const fcmToken = await requestPermissionAndGetToken();

          socketServices.emit('register', {
            userId: chatData.my_Id,
            fcmToken,
            existingUser: user,
          });

          setTimeout(() => {
            socketServices.emit('joinRoom', {
              userA: chatData.my_Id,
              userB: chatData.friend_id,
            });
          }, 150);

          setTimeout(() => {
            socketServices.emit('checkOnlineStatusOfFriend', {
              friendId: chatData.friend_id,
              myId: chatData.my_Id,
            });
          }, 200);

          setTimeout(() => {
            socketServices.emit('allMessageSeen', {
              senderId: chatData.my_Id,
              receiverId: chatData.friend_id,
              status: 'seen',
            });
          }, 300);
        }
      },
    );

    return () => subscription.remove();
  }, [chatData, user, leaveRoom]);

  // ============= MESSAGE OPERATIONS =============
  const createMessageObject = useCallback(
    msg => {
      if (!chatData || !user) return null;

      return {
        _id: String(msg._id),
        text: msg.text,
        type: msg.type,
        msgStatus: 'pending',
        senderId: String(msg.user._id),
        senderName: msg.user.name,
        senderNumber: user?.phoneNumber ?? '',
        senderAvatar: msg.user.avatar,
        receiverId: chatData.friend_id,
        receiverName: chatData.friend_name || chatData.titra_no,
        receiverAvatar: chatData.picture,
        receiverFCM: '',
        roomId,
        createdAt: String(msg.createdAt),
        deletedAt: '',
        isDeleted: false,
        reaction: '',
        isChild: !!swipeableMessage,
        replyMessage: swipeableMessage?._id || '',
        fileName: msg.fileName || '',
        image: msg.image || '',
        video: msg.video || '',
        location: msg.location || '',
        contact: msg.contact || '',
        audio: msg.audio || '',
        file: msg.file || '',
        total: msg.total || '',
        progress: msg.progress || '',
      };
    },
    [chatData, user, roomId, swipeableMessage],
  );

  const sendSocketMessage = useCallback(
    async message => {
      if (socketServices.isConnected()) {
        socketServices.emit('sendMessage', message);
      } else {
        const fcmToken = await requestPermissionAndGetToken();
        socketServices.emit('register', {
          userId: user._id,
          fcmToken,
          existingUser: user,
        });
        socketServices.emit('sendMessage', message);
      }
    },
    [user],
  );

  const handleSendMessage = useCallback(
    async msg => {
      if (!chatData || !user) return;

      const newMessage = createMessageObject(msg);
      if (!newMessage) return;

      setAllMessages(prev => [newMessage, ...prev]);

      const db = getDB();
      await saveMessages(db, newMessage);
      await sendSocketMessage(newMessage);

      setSwipeAbleMessage(null);
    },
    [chatData, user, createMessageObject, sendSocketMessage],
  );

  const handleSendMediaMessage = useCallback(
    async msg => {
      if (!chatData || !user) return;

      let newMessage = createMessageObject(msg);
      if (!newMessage) return;

      newMessage.msgStatus = 'uploading';
      newMessage.image = msg.image?.uri || '';
      newMessage.video = msg.video?.uri || '';

      setAllMessages(prev => [newMessage, ...prev]);

      const db = getDB();
      await saveMessages(db, newMessage);
      setSwipeAbleMessage(null);

      const isImage = newMessage.type === 'image';
      const media = isImage ? msg.image : msg.video;
      const uri =
        Platform.OS === 'ios' ? media.uri.replace('file://', '') : media.uri;

      const uploadResult = await helper.uploadImageOnRNS3(
        { uri, name: media.fileName, type: media.type },
        total =>
          updateMediaUploadingTotal(db, {
            _id: String(msg._id),
            total: String(total),
          }),
        progress =>
          updateMediaUploadingProgress(db, {
            _id: String(msg._id),
            progress: String(progress),
          }),
      );

      const resultUrl = uploadResult.result;

      if (isImage) {
        await updateImageMessage(db, {
          _id: String(msg._id),
          msgStatus: 'pending',
          image: String(resultUrl),
        });
        newMessage.image = resultUrl;
      } else {
        await updateVideoMessage(db, {
          _id: String(msg._id),
          msgStatus: 'pending',
          video: String(resultUrl),
        });
        newMessage.video = resultUrl;
      }

      await sendSocketMessage(newMessage);
    },
    [chatData, user, createMessageObject, sendSocketMessage],
  );

  const handleSendFileMessage = useCallback(
    async msg => {
      if (!chatData || !user) return;

      let newMessage = createMessageObject(msg);
      if (!newMessage) return;

      newMessage.msgStatus = 'uploading';
      newMessage.file = msg.file?.uri || '';

      setAllMessages(prev => [newMessage, ...prev]);

      const db = getDB();
      await saveMessages(db, newMessage);
      setSwipeAbleMessage(null);

      const uri =
        Platform.OS === 'ios'
          ? msg.file.uri.replace('file://', '')
          : msg.file.uri;

      const uploadResult = await helper.uploadImageOnRNS3(
        { uri, name: msg.file.name, type: msg.file.type },
        total =>
          updateMediaUploadingTotal(db, {
            _id: String(msg._id),
            total: String(total),
          }),
        progress =>
          updateMediaUploadingProgress(db, {
            _id: String(msg._id),
            progress: String(progress),
          }),
      );

      await updateFileMessage(db, {
        _id: String(msg._id),
        msgStatus: 'pending',
        file: String(uploadResult.result),
      });

      newMessage.file = uploadResult.result;
      await sendSocketMessage(newMessage);
    },
    [chatData, user, createMessageObject, sendSocketMessage],
  );

  // ============= UI HANDLERS =============
  const handleChatClear = useCallback(() => {
    if (!chatData) return;

    Alert.alert(
      'Confirmation',
      'Are you sure you want to Delete this chat?',
      [
        { text: 'Cancel', style: 'cancel' },
        {
          text: 'Yes',
          onPress: () => {
            helper.clearChat(roomId);
            setAllMessages([]);
            setSelectedMessages([]);
          },
        },
      ],
      { cancelable: false },
    );
  }, [chatData, roomId]);

  const handleUnblockUser = useCallback(async () => {
    if (!chatData) return;

    Alert.alert(
      'Confirmation',
      'Are you sure you want to unBlock this user?',
      [
        { text: 'Cancel', style: 'cancel' },
        {
          text: 'Yes',
          onPress: async () => {
            setIsLoading(true);
            try {
              const { data } = await API.unblock_User({
                targetUserId: chatData.friend_id,
              });
              storage.setItem(User_KEY, JSON.stringify(data.user));
              dispatch(setCredentials(data.user));
              socketServices.emit('updateRedis', {
                userId: data.user._id,
                existingUser: data.user,
              });
              Alert.alert('Success', 'User unBlocked Successfully!');
            } catch (error) {
              console.error('Unblock error:', error);
            } finally {
              setIsLoading(false);
            }
          },
        },
      ],
      { cancelable: false },
    );
  }, [chatData, dispatch]);

  const handlePickAndSendAudio = useCallback(async () => {
    if (!chatData || !user) return;

    try {
      const result = await pick({
        type: [types.audio],
        allowMultiSelection: true,
        copyTo: 'cachesDirectory',
      });

      if (result?.length) {
        result.forEach(async audioFile => {
          const msg = {
            _id: helper.generateMessageId(),
            text: '',
            type: audioFile.type || 'audio/mpeg',
            createdAt: new Date(),
            sent: true,
            delivered: false,
            seen: false,
            user: {
              _id: chatData.my_Id,
              name: user.phoneNumber || '',
              avatar: user.profileImage || '',
            },
            fileName: audioFile.name || 'audio.mp3',
            location: '',
            contact: '',
            audio: '',
            image: null,
            video: null,
            file: {
              uri: audioFile.uri,
              name: audioFile.name || 'audio.mp3',
              type: audioFile.type || 'audio/mpeg',
              size: audioFile.size || 0,
            },
            total: '',
            progress: '',
          };
          await handleSendFileMessage(msg);
        });
      }
    } catch (error) {
      if (error.code !== 'DOCUMENT_PICKER_CANCELED') {
        Alert.alert('Error', 'Failed to pick audio files. Please try again.');
      }
    }
  }, [chatData, user, handleSendFileMessage]);

  const handleSendRecordedAudio = useCallback(
    async (audioUri, duration) => {
      if (!chatData || !user) return;

      try {
        const fileName = `recording_${Date.now()}.m4a`;
        const msg = {
          _id: helper.generateMessageId(),
          text: '',
          type: 'audio/m4a',
          createdAt: new Date(),
          sent: true,
          delivered: false,
          seen: false,
          user: {
            _id: chatData.my_Id,
            name: user.phoneNumber || '',
            avatar: user.profileImage || '',
          },
          fileName,
          location: '',
          contact: '',
          audio: '',
          image: null,
          video: null,
          file: { uri: audioUri, name: fileName, type: 'audio/m4a', size: 0 },
          total: '',
          progress: '',
        };

        await handleSendFileMessage(msg);
      } catch (error) {
        Alert.alert(
          'Error',
          'Failed to send audio recording. Please try again.',
        );
      }
    },
    [chatData, user, handleSendFileMessage],
  );

  const handleOpenFile = useCallback(async message => {
    try {
      if (!message.file) {
        Alert.alert('Error', 'File URL not found');
        return;
      }
      setViewingFile({
        url: message.file,
        name: message.fileName || 'document',
        type: message.type,
      });
    } catch (error) {
      Alert.alert('Error', 'Failed to open the file. Please try again.');
    }
  }, []);

  const handleMessagePress = useCallback(
    (msg, reaction) => {
      if (!chatData || !user) return;

      if (msg.type === 'call') {
        const mess = msg.text.split(',');
        if (mess[1] === 'No answer' && msg.senderId !== user._id) {
          navigation.navigate(strings.ActiveCallScreen, {
            chatData: {
              ...chatData,
              callType: mess[0] === 'Voice Call' ? 'audio' : 'video',
              callId: helper.generateMessageId(),
            },
          });
        }
      } else if (msg.type === 'image') {
        alert('Display Large Image');
      } else if (DOC_TYPES.includes(msg.type)) {
        handleOpenFile(msg);
      }

      if (reaction !== undefined) {
        setAllMessages(prev =>
          prev.map(item =>
            item._id === msg._id
              ? { ...item, reaction: String(reaction) }
              : item,
          ),
        );

        const db = getDB();
        updateMessageReaction(db, { _id: msg._id, reaction: String(reaction) });

        if (msg.senderId !== chatData.my_Id) {
          socketServices.emit('updateReaction', {
            senderId: chatData.my_Id,
            receiverId: chatData.friend_id,
            messageId: msg._id,
            reaction,
            senderName: user.phoneNumber || '',
            message: msg.text,
            msg,
          });
        }
      }

      setSelectedMessages(prev => {
        if (prev.length === 0) return prev;
        const exists = prev.some(item => item._id === msg._id);
        return exists
          ? prev.filter(item => item._id !== msg._id)
          : [msg, ...prev];
      });
    },
    [chatData, user, navigation, handleOpenFile],
  );

  const handleSendTextMessage = useCallback(() => {
    if (!chatData || !user || !currentMessage.trim()) return;

    const msg = {
      _id: helper.generateMessageId(),
      text: currentMessage,
      type: 'text',
      createdAt: new Date(),
      sent: true,
      delivered: false,
      seen: false,
      user: {
        _id: chatData.my_Id,
        name: user.phoneNumber || '',
        avatar: user.profileImage || '',
      },
      fileName: '',
      image: '',
      video: '',
      location: '',
      contact: '',
      audio: '',
      file: '',
      total: '',
      progress: '',
    };

    setCurrentMessage('');
    handleSendMessage(msg);
  }, [chatData, user, currentMessage, handleSendMessage]);

  const handleDeleteMessages = useCallback(
    deleteForEveryone => {
      if (!chatData) return;

      setIsVisibleDeleteModal(false);
      setAllMessages(prev => {
        if (prev.length === 1) return [];
        return prev
          .map(msg => {
            const selected = selectedMessages.find(sel => sel._id === msg._id);
            if (!selected || msg.isDeleted) return msg;
            return { ...msg, isDeleted: true, deletedAt: String(new Date()) };
          })
          .filter(Boolean);
      });

      if (deleteForEveryone) {
        socketServices.emit('deleteMessages', {
          messageIds: selectedMessages.map(msg => msg._id),
          senderId: chatData.my_Id,
          receiverId: chatData.friend_id,
        });
      }

      helper.deleteMessage(selectedMessages.map(msg => msg._id));
      setSelectedMessages([]);
    },
    [chatData, selectedMessages],
  );

  if (!chatData) return null;

  return (
    <View style={[styles.container, { backgroundColor: colors.White }]}>
      <LoadingPage visible={isLoading} />
      <StatusBar
        translucent
        backgroundColor="transparent"
        barStyle="light-content"
      />

      <View style={styles.headerContainer}>
        <BlurView
          style={StyleSheet.absoluteFill}
          blurAmount={2}
          blurType="light"
        />
        <View style={[StyleSheet.absoluteFill, styles.haderBackground]} />
        <View style={styles.headerContent}>
          {selectedMessages.length > 0 ? (
            <OperationView
              length={selectedMessages.length}
              onBackPress={() => setSelectedMessages([])}
              onDeletePress={() => setIsVisibleDeleteModal(true)}
            />
          ) : (
            <ProfileView
              chatData={chatData}
              isOnline={isOnline}
              isTyping={isTyping}
            />
          )}
        </View>
      </View>

      <KeyboardAvoidingView
        style={styles.fleX}
        behavior={Platform.OS === 'ios' ? 'padding' : undefined}
        keyboardVerticalOffset={0}
      >
        <View style={styles.bottomView}>
          <MessageList
            chatData={chatData}
            allMessages={allMessages}
            selectedMessages={selectedMessages}
            onLongPress={msg => {
              setSelectedMessages(prev =>
                prev.some(item => item._id === msg._id) ? prev : [msg, ...prev],
              );
            }}
            onPress={handleMessagePress}
            onSwipe={setSwipeAbleMessage}
          />

          {isBlocked ? (
            <View style={styles.mainBlockedView}>
              <TouchableOpacity
                onPress={handleChatClear}
                activeOpacity={0.5}
                style={[
                  styles.deleteChatView,
                  { backgroundColor: colors.Gray },
                ]}
              >
                <Text style={[styles.deleteText, { color: colors.Red }]}>
                  Delete Chat
                </Text>
              </TouchableOpacity>
              <TouchableOpacity
                onPress={handleUnblockUser}
                activeOpacity={0.5}
                style={[
                  styles.unblockView,
                  { backgroundColor: colors.Primary },
                ]}
              >
                <Text style={[styles.deleteText, { color: colors.White }]}>
                  Unblock
                </Text>
              </TouchableOpacity>
            </View>
          ) : (
            <CustomChatFooter
              chatData={chatData}
              currentMessage={currentMessage}
              setCurrentMessage={setCurrentMessage}
              swipeableMessage={swipeableMessage}
              onPickImage={pickImageData}
              onPickDocument={pickDocuments}
              onPickAudio={handlePickAndSendAudio}
              onSendRecordedAudio={handleSendRecordedAudio}
              navigation={navigation}
              setSelectedData={setSelectedData}
              handleAdd={pickImageData}
              handleSend={handleSendTextMessage}
              clearReply={() => setSwipeAbleMessage(null)}
            />
          )}
        </View>
      </KeyboardAvoidingView>

      {viewingFile && (
        <DocumentViewer
          visible
          fileUrl={viewingFile.url}
          fileName={viewingFile.name}
          fileType={viewingFile.type}
          onClose={() => setViewingFile(null)}
        />
      )}

      <DeleteMessagesModal
        myId={user?._id || ''}
        selectedMessages={selectedMessages}
        visible={isVisibleDeleteModal}
        onClose={() => setIsVisibleDeleteModal(false)}
        onCancel={() => {
          setIsVisibleDeleteModal(false);
          setSelectedMessages([]);
        }}
        deleteForEveryOne={() => handleDeleteMessages(true)}
        deleteForMe={() => handleDeleteMessages(false)}
      />

      <PreviewModal
        visible={selectedData?.length > 0}
        data={selectedData}
        onClose={clearSelection}
        onAddMore={addMoreImages}
        onRemove={removeImage}
        onSend={(media, caption) => {
          if (!chatData || !user) return;
          media.forEach(async (item, index) => {
            const msg = {
              _id: helper.generateMessageId(),
              text: index === 0 ? caption : '',
              type: item.type.startsWith('video') ? 'video' : 'image',
              createdAt: new Date(),
              sent: true,
              delivered: false,
              seen: false,
              user: {
                _id: chatData.my_Id,
                name: user.phoneNumber || '',
                avatar: user.profileImage || '',
              },
              fileName: item.fileName,
              location: '',
              contact: '',
              audio: '',
              image: item,
              video: item,
              file: '',
              total: '',
              progress: '',
            };
            handleSendMediaMessage(msg);
          });
          clearSelection();
        }}
      />

      <FilePreviewModal
        visible={selectedFiles?.length > 0}
        files={selectedFiles}
        onClose={clearSelectedFiles}
        onAddMore={async () => await pickDocuments(true)}
        onRemove={removeFileAtIndex}
        onSend={(files, caption) => {
          if (!chatData || !user) return;
          files.forEach(async (file, index) => {
            const msg = {
              _id: helper.generateMessageId(),
              text: index === 0 ? caption : '',
              type: file.type,
              createdAt: new Date(),
              sent: true,
              delivered: false,
              seen: false,
              user: {
                _id: chatData.my_Id,
                name: user.phoneNumber || '',
                avatar: user.profileImage || '',
              },
              fileName: file.name,
              location: '',
              contact: '',
              audio: '',
              image: null,
              video: null,
              file,
              total: '',
              progress: '',
            };
            handleSendFileMessage(msg);
          });
          clearSelectedFiles();
        }}
      />
    </View>
  );
};

export default ChatScreen;

const styles = StyleSheet.create({
  container: { flex: 1 },
  headerContainer: {
    position: 'absolute',
    top: 0,
    left: 0,
    right: 0,
    height: 125,
    borderBottomLeftRadius: 15,
    borderBottomRightRadius: 15,
    overflow: 'hidden',
    zIndex: 10,
  },
  headerContent: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 14,
    paddingTop: 40,
  },
  haderBackground: { backgroundColor: '#24B38A99' },
  bottomView: { flex: 1 },
  fleX: { flex: 1, paddingTop: 17 },
  mainBlockedView: {
    height: 48,
    marginBottom: 25,
    paddingHorizontal: 20,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  deleteChatView: {
    flex: 1,
    height: 40,
    marginRight: 5,
    borderRadius: 20,
    alignItems: 'center',
    justifyContent: 'center',
  },
  unblockView: {
    flex: 1,
    height: 40,
    marginLeft: 5,
    borderRadius: 20,
    alignItems: 'center',
    justifyContent: 'center',
  },
  deleteText: { fontSize: 16, fontWeight: '400' },
});
