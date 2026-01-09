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
import React, { useCallback, useEffect, useMemo, useState } from 'react';
import { useFocusEffect, useRoute } from '@react-navigation/native';
import CustomChatFooter from './components/CustomChatFooter';
import MessageList from './components/MessagesList';
import { BlurView } from '@react-native-community/blur';

import ProfileView from './components/ProfileView';
import OperationView from './components/OperationView';
import NetInfo from '@react-native-community/netinfo';
import { useNavigation } from '@react-navigation/native';
import { useAppDispatch, useAppSelector } from '../../redux/store/hooks';
import useCustomTheme from '../../hooks/useCustomTheme';
import { useImage } from '../../hooks/useImage';
import socketServices from '../../services/socketService';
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
import helper from '../../utils/helpers';
import { requestPermissionAndGetToken } from '../../fcm/Notifications';
import { API } from '../../services/Api';
import { storage, User_KEY } from '../../utils/storage';
import { setCredentials } from '../../redux/slices/authSlice';
import { pick, types } from '@react-native-documents/picker';
import { strings } from '../../constants';
import { FilePreviewModal, LoadingPage } from '../../components';
import { DeleteMessagesModal, DocumentViewer } from '../../components/sheets';
import { PreviewModal } from '../../components/sheets/PreviewModal';
import { useFile } from '../../hooks/useFile';

const ChatScreen = () => {
  // All hooks must be called unconditionally at the top
  const route = useRoute();
  const { colors } = useCustomTheme();
  const dispatch = useAppDispatch();
  const navigation = useNavigation();
  const { user } = useAppSelector(state => state.auth);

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

  // Get chatData from route params
  const chatData = route.params?.chatData;

  // Check if chatData exists
  const isBlocked = useMemo(() => {
    if (!user || !chatData) return false;
    return user?.blockedUsers?.some(
      blocked => blocked.user === chatData?.friend_id,
    );
  }, [user, chatData]);

  // Socket event handlers - moved inside component but using useCallback for optimization
  const handleReceiveMessage = useCallback(
    msg => {
      if (!chatData) return;

      const db = getDB();
      const roomId = `${msg.receiverId}_${msg.senderId}`;
      const messageToSave = { ...msg, roomId };

      if (roomId == chatData.my_Id + '_' + chatData.friend_id) {
        const currentAppState = AppState.currentState;
        const status = currentAppState === 'active' ? 'seen' : 'delivered';

        socketServices.emit('messageStatusUpdate', {
          messageId: msg?._id,
          receiverId: msg?.receiverId,
          status: status,
          senderId: msg?.senderId,
        });

        setAllMessages(prev => [messageToSave, ...prev]);
        updateMessage(db, { _id: msg?._id, msgStatus: 'seen' });
      } else {
        socketServices.emit('messageStatusUpdate', {
          messageId: msg?._id,
          receiverId: msg?.receiverId,
          status: 'delivered',
          senderId: msg?.senderId,
        });
        updateMessage(db, { _id: msg?._id, msgStatus: 'delivered' });
      }
    },
    [chatData],
  );

  const handleUpdateMessageStatus = useCallback(({ messageId, status }) => {
    const statusArr = ['pending', 'sent', 'delivered', 'seen'];

    setAllMessages(prev =>
      prev.map(msg => {
        if (msg._id === messageId) {
          const existingIndex = statusArr.indexOf(msg.msgStatus);
          const newIndex = statusArr.indexOf(status);
          if (newIndex > existingIndex) {
            return { ...msg, msgStatus: status };
          }
        }
        return msg;
      }),
    );

    const db = getDB();
    updateMessage(db, { _id: messageId, msgStatus: status });
  }, []);

  const handleDeleteMessage = useCallback(
    ({ messageIds, senderId, receiverId }) => {
      if (!chatData) return;

      const roomId = `${receiverId}_${senderId}`;

      if (roomId == chatData.my_Id + '_' + chatData.friend_id) {
        setAllMessages(prevMessages => {
          if (prevMessages.length === 1) return [];

          const updated = prevMessages
            .map(msg => {
              const selected = messageIds.find(sel => sel === msg._id);
              if (!selected) return msg;

              if (msg.isDeleted) return null;

              return {
                ...msg,
                isDeleted: true,
                deletedAt: String(new Date()),
              };
            })
            .filter(msg => msg !== null);

          return updated;
        });
      }

      helper.deleteMessage(messageIds);
    },
    [chatData],
  );

  const handleUpdateAllMessageStatus = useCallback(
    ({ senderId, receiverId, status }) => {
      if (!chatData) return;

      if (
        chatData.my_Id + '_' + chatData.friend_id ==
        receiverId + '_' + senderId
      ) {
        setAllMessages(prev =>
          prev.map(msg => ({ ...msg, msgStatus: status })),
        );
      }

      const db = getDB();
      updateAllMessagesStatus(db, {
        roomId: receiverId + '_' + senderId,
        receiverId: senderId,
        msgStatus: status,
      });
    },
    [chatData],
  );

  const handleUpdateMessageReaction = useCallback(
    ({ senderId, receiverId, messageId, reaction }) => {
      if (!chatData) return;

      if (
        chatData.my_Id + '_' + chatData.friend_id ==
        receiverId + '_' + senderId
      ) {
        setAllMessages(prevMessages =>
          prevMessages.map(msg =>
            msg._id === messageId ? { ...msg, reaction } : msg,
          ),
        );
      }

      const db = getDB();
      updateMessageReaction(db, { _id: messageId, reaction: reaction });
    },
    [chatData],
  );

  // Socket event handlers memoized
  const socketHandlers = useMemo(
    () => ({
      userOnline: ({ userId }) => {
        if (chatData?.friend_id === userId && !isBlocked) {
          setIsOnline(true);
        }
      },
      userOffline: ({ userId }) => {
        if (chatData?.friend_id === userId) {
          setIsOnline(false);
        }
      },
      friendOnline: ({ friendId, isOnline: onlineStatus }) => {
        if (chatData?.friend_id === friendId) {
          setIsOnline(onlineStatus == 0 ? false : isBlocked ? false : true);
        }
      },
      typing: ({ userId, typing }) => {
        if (chatData?.friend_id === userId) {
          setIsTyping(typing);
        }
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
      user,
      isBlocked,
      handleReceiveMessage,
      handleUpdateMessageStatus,
      handleDeleteMessage,
      handleUpdateAllMessageStatus,
      handleUpdateMessageReaction,
    ],
  );

  // Socket connection management
  useFocusEffect(
    useCallback(() => {
      if (!socketServices.isConnected()) {
        socketServices.forceReconnect();
      }
    }, []),
  );

  // Reset states
  useFocusEffect(
    useCallback(() => {
      setAllMessages([]);
      setSelectedMessages([]);
    }, []),
  );

  // Join/leave chat room
  useFocusEffect(
    useCallback(() => {
      if (!chatData) return;

      const joinRoomForChat = async () => {
        try {
          const fcmToken = await requestPermissionAndGetToken();
          socketServices.emit('register', {
            userId: chatData?.my_Id,
            fcmToken,
            existingUser: user,
          });

          setTimeout(() => {
            socketServices.emit('joinRoom', {
              userA: chatData?.my_Id,
              userB: chatData?.friend_id,
            });
          }, 80);

          setTimeout(() => {
            socketServices.emit('checkOnlineStatusOfFriend', {
              friendId: chatData?.friend_id,
              myId: chatData?.my_Id,
            });
          }, 100);
        } catch (error) {
          console.error('error while Reading Rooms :', error);
        }
      };

      getAllRoomMessages();
      joinRoomForChat();

      return () => {
        try {
          socketServices.emit('leaveRoom', {
            userA: chatData?.my_Id,
            userB: chatData?.friend_id,
          });
          Keyboard.dismiss();
        } catch (error) {
          console.error('error while leaving room:', error);
        }
      };
    }, [chatData, user]),
  );

  // Network status
  useEffect(() => {
    const unsubscribe = NetInfo.addEventListener(async state => {
      if (!state.isConnected) {
        setIsOnline(false);
      }
    });

    return () => unsubscribe();
  }, []);

  // Socket event listeners
  useEffect(() => {
    const events = [
      ['userOnline', socketHandlers.userOnline],
      ['userOffline', socketHandlers.userOffline],
      ['friendOnline', socketHandlers.friendOnline],
      ['typing', socketHandlers.typing],
      ['ping', socketHandlers.ping],
      ['receiveMessage', socketHandlers.receiveMessage],
      ['messageStatusUpdated', socketHandlers.messageStatusUpdated],
      ['deleteMessages', socketHandlers.deleteMessages],
      ['allMessageSeen', socketHandlers.allMessageSeen],
      ['updateReaction', socketHandlers.updateReaction],
      ['receiveCallMessage', socketHandlers.receiveCallMessage],
    ];

    events.forEach(([event, handler]) => {
      socketServices.on(event, handler);
    });

    return () => {
      events.forEach(([event, handler]) => {
        socketServices.off(event, handler);
      });
    };
  }, [socketHandlers]);

  // Send all messages as seen
  useFocusEffect(
    useCallback(() => {
      if (!chatData) return;

      socketServices.emit('allMessageSeen', {
        senderId: chatData.my_Id,
        receiverId: chatData?.friend_id,
        status: 'seen',
      });

      const db = getDB();
      updateAllMessagesStatus(db, {
        roomId: chatData.my_Id + '_' + chatData.friend_id,
        receiverId: chatData.my_Id,
        msgStatus: 'seen',
      });
    }, [chatData]),
  );

  // App state listener
  useEffect(() => {
    if (!chatData || !user) return;

    const appStateListener = AppState.addEventListener(
      'change',
      async nextAppState => {
        if (nextAppState === 'background') {
          socketServices.emit('leaveRoom', {
            userA: chatData?.my_Id,
            userB: chatData?.friend_id,
          });
        } else if (nextAppState === 'active') {
          const fcmToken = await requestPermissionAndGetToken();
          socketServices.emit('register', {
            userId: chatData?.my_Id,
            fcmToken,
            existingUser: user,
          });

          setTimeout(() => {
            socketServices.emit('joinRoom', {
              userA: chatData?.my_Id,
              userB: chatData?.friend_id,
            });
          }, 150);

          setTimeout(() => {
            socketServices.emit('checkOnlineStatusOfFriend', {
              friendId: chatData?.friend_id,
              myId: chatData?.my_Id,
            });
          }, 200);

          setTimeout(() => {
            socketServices.emit('allMessageSeen', {
              senderId: chatData.my_Id,
              receiverId: chatData?.friend_id,
              status: 'seen',
            });
          }, 300);
        }
      },
    );

    return () => appStateListener.remove();
  }, [chatData, user]);

  // Read all messages for this room
  const getAllRoomMessages = async () => {
    if (!chatData) {
      console.log('No chatData available');
      return;
    }

    try {
      const db = getDB();
      const roomId = chatData.my_Id + '_' + chatData.friend_id;

      console.log('Fetching messages for room:', roomId);
      console.log('chatData:', {
        my_Id: chatData.my_Id,
        friend_id: chatData.friend_id,
        roomId: roomId,
      });

      const messages = await readMessages(db, roomId);

      console.log(`Retrieved ${messages.length} messages from database`);
      console.log('Sample message:', messages[0]);

      if (messages.length > 0) {
        setAllMessages(messages);
      } else {
        console.log('No messages found in database for this room');
        setAllMessages([]);
      }
    } catch (error) {
      console.error('Error reading messages from database:', error);
      console.error('Error stack:', error.stack);
      setAllMessages([]);
    }
  };
  // Handle chat clear
  const handleChatClear = async () => {
    if (!chatData) return;

    Alert.alert(
      'Confirmation',
      'Are you sure you want to Delete this chat?',
      [
        { text: 'Cancel', style: 'cancel' },
        {
          text: 'Yes',
          onPress: () => {
            helper.clearChat(chatData.my_Id + '_' + chatData.friend_id);
            setAllMessages([]);
            setSelectedMessages([]);
          },
        },
      ],
      { cancelable: false },
    );
  };

  // Handle unblock user
  const handleUnblockUser = async () => {
    if (!chatData) return;

    try {
      Alert.alert(
        'Confirmation',
        'Are you sure you want to unBlock this user?',
        [
          { text: 'Cancel', style: 'cancel' },
          {
            text: 'Yes',
            onPress: async () => {
              setIsLoading(true);
              const { data } = await API.unblock_User({
                targetUserId: chatData?.friend_id,
              });

              storage.setItem(User_KEY, JSON.stringify(data?.user));
              dispatch(setCredentials(data?.user));

              socketServices.emit('updateRedis', {
                userId: data?.user?._id,
                existingUser: data?.user,
              });

              setIsLoading(false);
              Alert.alert('Success', 'User unBlocked Successfully!');
            },
          },
        ],
        { cancelable: false },
      );
    } catch (error) {
      console.log('Error while blocking friend', error);
    }
  };

  // Create message object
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
        receiverName:
          chatData.friend_name == ''
            ? chatData?.titra_no
            : chatData.friend_name,
        receiverAvatar: chatData?.picture,
        receiverFCM: '',
        roomId: chatData.my_Id + '_' + chatData.friend_id,
        createdAt: String(msg?.createdAt),
        deletedAt: '',
        isDeleted: false,
        reaction: '',
        isChild: swipeableMessage != null,
        replyMessage: swipeableMessage != null ? swipeableMessage?._id : '',
        fileName: msg?.fileName || '',
        image: msg?.image || '',
        video: msg?.video || '',
        location: msg?.location || '',
        contact: msg?.contact || '',
        audio: msg?.audio || '',
        file: msg?.file || '',
        total: msg?.total || '',
        progress: msg?.progress || '',
      };
    },
    [chatData, user, swipeableMessage],
  );

  // Send message
  const handleSendMessage = useCallback(
    async msg => {
      if (!chatData || !user) return;

      const newMessage = createMessageObject(msg);
      if (!newMessage) return;

      setAllMessages(prev => [newMessage, ...prev]);
      const db = getDB();

      if (socketServices.isConnected()) {
        socketServices.emit('sendMessage', newMessage);
      } else {
        const fcmToken = await requestPermissionAndGetToken();
        socketServices.emit('register', {
          userId: user?._id,
          fcmToken,
          existingUser: user,
        });
        socketServices.emit('sendMessage', newMessage);
      }

      await saveMessages(db, newMessage);
      setSwipeAbleMessage(null);
    },
    [chatData, user, createMessageObject],
  );

  // Send media message
  const handleSendMediaMessage = useCallback(
    async msg => {
      if (!chatData || !user) return;

      let newMessage = createMessageObject(msg);
      if (!newMessage) return;

      newMessage.msgStatus = 'uploading';
      newMessage.image = msg?.image?.uri || '';
      newMessage.video = msg?.video?.uri || '';

      setAllMessages(prev => [newMessage, ...prev]);
      const db = getDB();
      await saveMessages(db, newMessage);
      setSwipeAbleMessage(null);

      const uri =
        Platform.OS === 'ios'
          ? newMessage?.type === 'image'
            ? msg?.image?.uri.replace('file://', '')
            : msg?.video?.uri.replace('file://', '')
          : newMessage?.type === 'image'
          ? msg?.image?.uri
          : msg?.video?.uri;

      const name =
        newMessage?.type === 'image'
          ? msg?.image?.fileName
          : msg?.video?.fileName;
      const type =
        newMessage?.type === 'image' ? msg?.image.type : msg?.video.type;

      const uploadResult = await helper.uploadImageOnRNS3(
        { uri, name, type },
        total => {
          updateMediaUploadingTotal(db, {
            _id: String(msg?._id),
            total: String(total),
          });
        },
        progress => {
          updateMediaUploadingProgress(db, {
            _id: String(msg?._id),
            progress: String(progress),
          });
        },
      );

      if (newMessage?.type === 'image') {
        const resultUrl = uploadResult.result;
        await updateImageMessage(db, {
          _id: String(msg?._id),
          msgStatus: 'pending',
          image: String(resultUrl),
        });
        newMessage.image = resultUrl;
      } else if (newMessage?.type === 'video') {
        const resultUrl = uploadResult.result;
        await updateVideoMessage(db, {
          _id: String(msg?._id),
          msgStatus: 'pending',
          video: String(resultUrl),
        });
        newMessage.video = resultUrl;
      }

      if (socketServices.isConnected()) {
        socketServices.emit('sendMessage', newMessage);
      } else {
        const fcmToken = await requestPermissionAndGetToken();
        socketServices.emit('register', {
          userId: user?._id,
          fcmToken,
          existingUser: user,
        });
        socketServices.emit('sendMessage', newMessage);
      }
    },
    [chatData, user, createMessageObject],
  );

  // Send file message
  const handleSendFileMessage = useCallback(
    async msg => {
      if (!chatData || !user) return;

      let newMessage = createMessageObject(msg);
      if (!newMessage) return;

      newMessage.msgStatus = 'uploading';
      newMessage.file = msg?.file?.uri || '';

      setAllMessages(prev => [newMessage, ...prev]);
      const db = getDB();
      await saveMessages(db, newMessage);
      setSwipeAbleMessage(null);

      const uri =
        Platform.OS === 'ios'
          ? msg?.file?.uri.replace('file://', '')
          : msg?.file?.uri;

      const uploadResult = await helper.uploadImageOnRNS3(
        { uri, name: msg?.file?.name, type: msg?.file?.type },
        total => {
          updateMediaUploadingTotal(db, {
            _id: String(msg?._id),
            total: String(total),
          });
        },
        progress => {
          updateMediaUploadingProgress(db, {
            _id: String(msg?._id),
            progress: String(progress),
          });
        },
      );

      const resultUrl = uploadResult.result;
      await updateFileMessage(db, {
        _id: String(msg?._id),
        msgStatus: 'pending',
        file: String(resultUrl),
      });

      newMessage.file = resultUrl;

      if (socketServices.isConnected()) {
        socketServices.emit('sendMessage', newMessage);
      } else {
        const fcmToken = await requestPermissionAndGetToken();
        socketServices.emit('register', {
          userId: user?._id,
          fcmToken,
          existingUser: user,
        });
        socketServices.emit('sendMessage', newMessage);
      }
    },
    [chatData, user, createMessageObject],
  );

  // Pick and send audio
  const handlePickAndSendAudio = useCallback(async () => {
    if (!chatData || !user) return;

    try {
      const result = await pick({
        type: [types.audio],
        allowMultiSelection: true,
        copyTo: 'cachesDirectory',
      });

      if (result && result.length > 0) {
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
              _id: chatData?.my_Id,
              name: user ? user?.phoneNumber : '',
              avatar: user ? user?.profileImage : '',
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
      if (error.code === 'DOCUMENT_PICKER_CANCELED') {
        return;
      }
      Alert.alert('Error', 'Failed to pick audio files. Please try again.', [
        { text: 'OK' },
      ]);
    }
  }, [chatData, user, handleSendFileMessage]);

  // Send recorded audio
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
            _id: chatData?.my_Id,
            name: user ? user?.phoneNumber : '',
            avatar: user ? user?.profileImage : '',
          },
          fileName: fileName,
          location: '',
          contact: '',
          audio: '',
          image: null,
          video: null,
          file: {
            uri: audioUri,
            name: fileName,
            type: 'audio/m4a',
            size: 0,
          },
          total: '',
          progress: '',
        };

        await handleSendFileMessage(msg);
      } catch (error) {
        Alert.alert(
          'Error',
          'Failed to send audio recording. Please try again.',
          [{ text: 'OK' }],
        );
      }
    },
    [chatData, user, handleSendFileMessage],
  );

  // Open file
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

  // Handle message press
  const handleMessagePress = useCallback(
    (msg, reaction) => {
      if (!chatData || !user) return;

      if (msg?.type === 'call') {
        const mess = msg?.text?.split(',');
        if (mess[1] == 'No answer' && msg?.senderId != user?._id) {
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
      } else if (
        msg.type === 'application/pdf' ||
        msg.type === 'application/msword' ||
        msg.type ===
          'application/vnd.openxmlformats-officedocument.wordprocessingml.document' ||
        msg.type === 'application/vnd.ms-excel' ||
        msg.type ===
          'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet' ||
        msg.type === 'application/vnd.ms-powerpoint' ||
        msg.type ===
          'application/vnd.openxmlformats-officedocument.presentationml.presentation'
      ) {
        handleOpenFile(msg);
      }

      if (reaction !== undefined) {
        setAllMessages(prevMessages =>
          prevMessages.map(item =>
            item._id === msg._id
              ? { ...item, reaction: String(reaction) }
              : item,
          ),
        );

        const db = getDB();
        updateMessageReaction(db, {
          _id: msg?._id,
          reaction: String(reaction),
        });

        if (msg?.senderId !== chatData.my_Id) {
          socketServices.emit('updateReaction', {
            senderId: chatData.my_Id,
            receiverId: chatData?.friend_id,
            messageId: msg?._id,
            reaction: reaction,
            senderName: user ? user?.phoneNumber : '',
            message: msg.text,
            msg: msg,
          });
        }
      }

      setSelectedMessages((prev = []) => {
        if (prev.length > 0) {
          return prev.some(item => item._id === msg._id)
            ? prev.filter(item => item._id !== msg._id)
            : [msg, ...prev];
        }
        return prev;
      });
    },
    [chatData, user, navigation, handleOpenFile],
  );

  // Handle send text message
  const handleSendTextMessage = useCallback(() => {
    if (!chatData || !user || currentMessage.trim() === '') return;

    const msg = {
      _id: helper.generateMessageId(),
      text: currentMessage,
      type: 'text',
      createdAt: new Date(),
      sent: true,
      delivered: false,
      seen: false,
      user: {
        _id: chatData?.my_Id,
        name: user ? user?.phoneNumber : '',
        avatar: user ? user?.profileImage : '',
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

  // Early return if no chatData
  if (!chatData) {
    return null;
  }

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
          {selectedMessages?.length > 0 ? (
            <OperationView
              length={selectedMessages?.length}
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
        keyboardVerticalOffset={Platform.OS === 'ios' ? 0 : 0}
      >
        <View style={styles.bottomView}>
          <MessageList
            chatData={chatData}
            allMessages={allMessages}
            selectedMessages={selectedMessages}
            onLongPress={newMessage => {
              setSelectedMessages((prev = []) => {
                const exists = prev.some(item => item._id === newMessage._id);
                return exists ? prev : [newMessage, ...prev];
              });
            }}
            onPress={handleMessagePress}
            onSwipe={msg => setSwipeAbleMessage(msg)}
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
          visible={true}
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
        deleteForEveryOne={() => {
          if (!chatData) return;

          setIsVisibleDeleteModal(false);
          setAllMessages(prevMessages => {
            if (prevMessages.length === 1) return [];

            const updated = prevMessages
              .map(msg => {
                const selected = selectedMessages.find(
                  sel => sel._id === msg._id,
                );
                if (!selected) return msg;

                if (msg.isDeleted) return null;

                return {
                  ...msg,
                  isDeleted: true,
                  deletedAt: String(new Date()),
                };
              })
              .filter(msg => msg !== null);

            return updated;
          });

          socketServices.emit('deleteMessages', {
            messageIds: selectedMessages.map(msg => msg._id),
            senderId: chatData.my_Id,
            receiverId: chatData.friend_id,
          });

          setSelectedMessages([]);
          helper.deleteMessage(selectedMessages.map(msg => msg._id));
        }}
        deleteForMe={() => {
          setIsVisibleDeleteModal(false);
          setAllMessages(prevMessages => {
            if (prevMessages.length === 1) return [];

            const updated = prevMessages
              .map(msg => {
                const selected = selectedMessages.find(
                  sel => sel._id === msg._id,
                );
                if (!selected) return msg;

                if (msg.isDeleted) return null;

                return {
                  ...msg,
                  isDeleted: true,
                  deletedAt: String(new Date()),
                };
              })
              .filter(msg => msg !== null);

            return updated;
          });

          setSelectedMessages([]);
          helper.deleteMessage(selectedMessages.map(msg => msg._id));
        }}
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
                _id: chatData?.my_Id,
                name: user ? user?.phoneNumber : '',
                avatar: user ? user?.profileImage : '',
              },
              fileName: item?.fileName,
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
              type: file?.type,
              createdAt: new Date(),
              sent: true,
              delivered: false,
              seen: false,
              user: {
                _id: chatData?.my_Id,
                name: user ? user?.phoneNumber : '',
                avatar: user ? user?.profileImage : '',
              },
              fileName: file.name,
              location: '',
              contact: '',
              audio: '',
              image: null,
              video: null,
              file: file,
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
