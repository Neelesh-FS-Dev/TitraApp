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

// COMPONENTS
import CustomChatFooter from './components/CustomChatFooter';
import MessageList from './components/MessagesList';
import ProfileView from './components/ProfileView';
import OperationView from './components/OperationView';
import { FilePreviewModal, LoadingPage } from '../../components';
import { DeleteMessagesModal, DocumentViewer } from '../../components/sheets';
import { PreviewModal } from '../../components/sheets/PreviewModal';

// REDUX & HOOKS
import { useAppDispatch, useAppSelector } from '../../redux/store/hooks';
import { setCredentials } from '../../redux/slices/authSlice';
import useCustomTheme from '../../hooks/useCustomTheme';
import { useImage } from '../../hooks/useImage';
import { useFile } from '../../hooks/useFile';
import { useSocket } from '../../context/SocketContext'; // ✅ ADDED

// SERVICES & UTILS
import { API } from '../../services/Api';
import { storage, User_KEY } from '../../utils/storage';
import { requestPermissionAndGetToken } from '../../fcm/Notifications';
import helper from '../../utils/helpers';
import { strings } from '../../constants';

// DATABASE
import {
  createRoom,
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
import WSService from '../../api/websocket';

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

  // ✅ SOCKET CONTEXT
  const { emitEvent, lastMessage, isConnected } = useSocket();

  const chatData = route.params?.chatData;
  const appStateRef = useRef(AppState.currentState);
  const joinedRoomRef = useRef(false);

  // STATE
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
  useEffect(() => {
    // Reconnect socket when app comes to foreground
    const handleAppStateChange = nextAppState => {
      if (nextAppState === 'active') {
        console.log('📱 App active, checking socket connection...');

        // Check socket status
        const status = WSService.getConnectionStatus();
        console.log('🔌 Socket status on resume:', status);

        // Reconnect if not connected
        if (!status.isConnected && !status.isConnecting) {
          console.log('🔄 Reconnecting socket...');
          WSService.connect();
        }
      }
    };

    const subscription = AppState.addEventListener(
      'change',
      handleAppStateChange,
    );

    return () => subscription.remove();
  }, []);
  // ============= SOCKET MESSAGE HANDLER =============
  useEffect(() => {
    if (!lastMessage || !chatData) {
      console.log('⚠️ No lastMessage or chatData');
      return;
    }

    console.log('📥 ChatScreen processing:', {
      type: lastMessage.type,
      data: lastMessage.data,
      roomId,
      myId: chatData.my_Id,
      friendId: chatData.friend_id,
      lastMessageType: lastMessage.type, // Add this
    });

    const msg = lastMessage.data;

    // CRITICAL FIX: Check BOTH possible room ID combinations
    const msgRoomId1 = `${msg.receiverId}_${msg.senderId}`;
    const msgRoomId2 = `${msg.senderId}_${msg.receiverId}`;

    console.log('🔍 Room comparison:', {
      currentRoom: roomId,
      msgRoom1: msgRoomId1,
      msgRoom2: msgRoomId2,
      matches1: msgRoomId1 === roomId,
      matches2: msgRoomId2 === roomId,
      msgDirection: `From ${msg.senderId} to ${msg.receiverId}`,
    });

    switch (lastMessage.type) {
      case 'receiveMessage':
        // FIX: Check if message is for current user in either direction
        if (msgRoomId1 === roomId || msgRoomId2 === roomId) {
          console.log('✅ Message belongs to current room! Processing...');

          // Check if this message is FROM the friend TO me
          const isMessageFromFriend = msg.senderId === chatData.friend_id;
          const isMessageToMe = msg.receiverId === chatData.my_Id;

          console.log('📩 Message details:', {
            isMessageFromFriend,
            isMessageToMe,
            shouldProcess: isMessageFromFriend && isMessageToMe,
          });

          if (isMessageFromFriend && isMessageToMe) {
            const status =
              appStateRef.current === 'active' ? 'seen' : 'delivered';

            // Update status back to sender
            emitEvent('messageStatusUpdate', {
              messageId: msg._id,
              receiverId: msg.receiverId,
              status,
              senderId: msg.senderId,
            });

            ensureRoomExists();

            // CRITICAL: Check if message already exists before adding
            setAllMessages(prev => {
              const exists = prev.some(m => m._id === msg._id);
              if (exists) {
                console.log('⚠️ Message already in state, skipping');
                return prev;
              }
              console.log('➕ Adding new message to state:', msg._id);
              return [msg, ...prev];
            });

            // Update in database
            updateMessage({ _id: msg._id, msgStatus: status });
          } else {
            console.log('⚠️ Message is not from friend to me, ignoring');
          }
        } else {
          console.log('❌ Message for different room, skipping');
        }
        break;

      case 'messageStatusUpdated':
        handleUpdateMessageStatus(msg);
        break;

      case 'deleteMessages':
        handleDeleteMessage(msg);
        break;

      case 'allMessageSeen':
        handleUpdateAllMessageStatus(msg);
        break;

      case 'updateReaction':
        handleUpdateMessageReaction(msg);
        break;

      case 'userOnline':
        if (chatData?.friend_id === msg.userId && !isBlocked) setIsOnline(true);
        break;

      case 'userOffline':
        if (chatData?.friend_id === msg.userId) setIsOnline(false);
        break;

      case 'friendOnline':
        if (chatData?.friend_id === msg.friendId) {
          setIsOnline(msg.isOnline !== 0 && !isBlocked);
        }
        break;

      case 'typing':
        if (chatData?.friend_id === msg.userId) setIsTyping(msg.typing);
        break;
    }
  }, [lastMessage, chatData, roomId, isBlocked]);

  // ============= MESSAGE STATUS HANDLERS =============
  const handleUpdateMessageStatus = useCallback(({ messageId, status }) => {
    setAllMessages(prev =>
      prev.map(msg => {
        if (msg._id !== messageId) return msg;
        const currentIdx = MSG_STATUS.indexOf(msg.msgStatus);
        const newIdx = MSG_STATUS.indexOf(status);
        return newIdx > currentIdx ? { ...msg, msgStatus: status } : msg;
      }),
    );

    updateMessage({ _id: messageId, msgStatus: status });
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
      if (roomId && chatData?.my_Id) {
        updateAllMessagesStatus({
          roomId,
          receiverId: chatData.my_Id,
          msgStatus: 'seen',
        });
      }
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

  // ============= ROOM MANAGEMENT =============
  const ensureRoomExists = async () => {
    if (!chatData) return;

    try {
      await createRoom({
        roomId: `${chatData.my_Id}_${chatData.friend_id}`,
        my_Id: chatData.my_Id,
        friend_id: chatData.friend_id,
        my_name: chatData.my_name,
        friend_name: chatData.friend_name,
        picture: chatData.picture,
        titra_no: chatData.titra_no,
      });
    } catch {
      // Room already exists → ignore
    }
  };

  const loadMessages = useCallback(async () => {
    if (!roomId) return;

    try {
      console.log('📂 Loading messages for room:', roomId);
      const messages = await readMessages(roomId);
      console.log(`📊 Loaded ${messages.length} messages from DB`);

      // Log first few messages for debugging
      if (messages.length > 0) {
        console.log(
          'Sample messages:',
          messages.slice(0, 3).map(m => ({
            id: m._id,
            text: m.text,
            from: m.senderId,
            to: m.receiverId,
          })),
        );
      }

      setAllMessages(messages);
    } catch (error) {
      console.error('Load messages error:', error);
      setAllMessages([]);
    }
  }, [roomId]);

  // ============= LIFECYCLE =============
  useFocusEffect(
    useCallback(() => {
      setAllMessages([]);
      setSelectedMessages([]);
      loadMessages();

      // Register user with socket
      if (chatData && user) {
        registerUserWithSocket();
      }

      // Mark all messages as seen
      if (chatData) {
        markAllMessagesAsSeen();
      }
    }, [loadMessages, chatData, user]),
  );

  const registerUserWithSocket = async () => {
    try {
      const fcmToken = await requestPermissionAndGetToken();

      emitEvent('register', {
        userId: chatData.my_Id,
        fcmToken,
        existingUser: user,
      });
    } catch (error) {
      console.error('Register socket error:', error);
    }
  };

  const markAllMessagesAsSeen = () => {
    if (!chatData) return;

    emitEvent('allMessageSeen', {
      senderId: chatData.my_Id,
      receiverId: chatData.friend_id,
      status: 'seen',
    });

    const db = getDB();
    if (roomId && chatData?.my_Id) {
      updateAllMessagesStatus({
        roomId,
        receiverId: chatData.my_Id,
        msgStatus: 'seen',
      });
    }
  };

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

        if (nextAppState === 'active') {
          await registerUserWithSocket();

          setTimeout(() => {
            markAllMessagesAsSeen();
          }, 300);
        }
      },
    );

    return () => subscription.remove();
  }, [chatData, user]);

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

  // const sendSocketMessage = useCallback(
  //   async message => {
  //     try {
  //       if (isConnected) {
  //         emitEvent('sendMessage', message);
  //       } else {
  //         // Re-register and retry
  //         const fcmToken = await requestPermissionAndGetToken();
  //         emitEvent('register', {
  //           userId: user._id,
  //           fcmToken,
  //           existingUser: user,
  //         });

  //         // Small delay before sending
  //         setTimeout(() => {
  //           emitEvent('sendMessage', message);
  //         }, 100);
  //       }
  //     } catch (error) {
  //       console.error('Send socket message error:', error);
  //     }
  //   },
  //   [isConnected, user, emitEvent],
  // );
  // ChatScreen.js - Fix the sendSocketMessage function
  // ChatScreen.js - FIXED sendSocketMessage
  const sendSocketMessage = useCallback(
    async message => {
      try {
        console.log('📤 Attempting to send message:', message._id);

        // Check connection status
        const status = WSService.getConnectionStatus();
        console.log('🔌 Connection status:', status);

        // If not connected, connect first
        if (!status.isConnected && !status.isConnecting) {
          console.log('🔌 Connecting socket...');
          WSService.connect();

          // Wait a bit for connection
          await new Promise(resolve => setTimeout(resolve, 1500));
        }

        // Check again
        const newStatus = WSService.getConnectionStatus();
        if (!newStatus.isConnected) {
          console.error(
            '❌ Cannot send: Socket still not connected after retry',
          );

          // Update message status to failed
          updateMessage({
            _id: message._id,
            msgStatus: 'failed',
          });

          setAllMessages(prev =>
            prev.map(msg =>
              msg._id === message._id ? { ...msg, msgStatus: 'failed' } : msg,
            ),
          );

          // Try to save to pending queue for later
          saveMessages([{ ...message, msgStatus: 'failed' }]);
          return;
        }

        console.log('✅ Socket connected, emitting message...');
        emitEvent('sendMessage', message);
        console.log('✅ Message sent via socket:', message._id);
      } catch (error) {
        console.error('❌ Send socket message error:', error);
      }
    },
    [emitEvent],
  );
  const handleSendMessage = useCallback(
    async msg => {
      if (!chatData || !user) return;

      const newMessage = createMessageObject(msg);
      if (!newMessage) return;

      await ensureRoomExists();
      setAllMessages(prev => [newMessage, ...prev]);
      await saveMessages([newMessage]);
      setSwipeAbleMessage(null);

      // Send via socket
      await sendSocketMessage(newMessage);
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

      // Save locally first
      await ensureRoomExists();
      setAllMessages(prev => [newMessage, ...prev]);
      await saveMessages([newMessage]);
      setSwipeAbleMessage(null);

      const isImage = newMessage.type === 'image';
      const media = isImage ? msg.image : msg.video;
      const uri =
        Platform.OS === 'ios' ? media.uri.replace('file://', '') : media.uri;

      const uploadResult = await helper.uploadImageOnRNS3(
        { uri, name: media.fileName, type: media.type },
        total =>
          updateMediaUploadingTotal(getDB(), {
            _id: String(msg._id),
            total: String(total),
          }),
        progress =>
          updateMediaUploadingProgress(getDB(), {
            _id: String(msg._id),
            progress: String(progress),
          }),
      );

      const resultUrl = uploadResult.result;

      if (isImage) {
        await updateImageMessage(getDB(), {
          _id: String(msg._id),
          msgStatus: 'pending',
          image: String(resultUrl),
        });
        newMessage.image = resultUrl;
      } else {
        await updateVideoMessage(getDB(), {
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

      await ensureRoomExists();
      setAllMessages(prev => [newMessage, ...prev]);
      await saveMessages([newMessage]);
      setSwipeAbleMessage(null);

      const uri =
        Platform.OS === 'ios'
          ? msg.file.uri.replace('file://', '')
          : msg.file.uri;

      const uploadResult = await helper.uploadImageOnRNS3(
        { uri, name: msg.file.name, type: msg.file.type },
        total =>
          updateMediaUploadingTotal(getDB(), {
            _id: String(msg._id),
            total: String(total),
          }),
        progress =>
          updateMediaUploadingProgress(getDB(), {
            _id: String(msg._id),
            progress: String(progress),
          }),
      );

      await updateFileMessage(getDB(), {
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

              emitEvent('updateRedis', {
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
  }, [chatData, dispatch, emitEvent]);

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

        updateMessageReaction(getDB(), {
          _id: msg._id,
          reaction: String(reaction),
        });

        if (msg.senderId !== chatData.my_Id) {
          emitEvent('updateReaction', {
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
    [chatData, user, navigation, handleOpenFile, emitEvent],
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
        emitEvent('deleteMessages', {
          messageIds: selectedMessages.map(msg => msg._id),
          senderId: chatData.my_Id,
          receiverId: chatData.friend_id,
        });
      }

      helper.deleteMessage(selectedMessages.map(msg => msg._id));
      setSelectedMessages([]);
    },
    [chatData, selectedMessages, emitEvent],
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
      <View
        style={{
          position: 'absolute',
          top: 50,
          left: 10,
          backgroundColor: 'rgba(0,0,0,0.8)',
          padding: 10,
          borderRadius: 5,
          zIndex: 1000,
        }}
      >
        <Text style={{ color: 'white', fontSize: 10 }}>
          Debug:{'\n'}• Room: {roomId}
          {'\n'}• My ID: {chatData?.my_Id}
          {'\n'}• Friend ID: {chatData?.friend_id}
          {'\n'}• Msgs: {allMessages.length}
          {'\n'}• Last: {lastMessage?.type}
        </Text>
      </View>
      {__DEV__ && (
        <TouchableOpacity
          style={{
            position: 'absolute',
            top: 150,
            right: 10,
            backgroundColor: 'blue',
            padding: 10,
            borderRadius: 5,
            zIndex: 1000,
          }}
          onPress={() => {
            // Simulate receiving a message from friend
            const testMsg = {
              _id: 'test_' + Date.now(),
              text: 'Test from friend at ' + new Date().toLocaleTimeString(),
              type: 'text',
              msgStatus: 'delivered',
              senderId: chatData.friend_id, // Friend's ID
              senderName: chatData.friend_name,
              receiverId: chatData.my_Id, // My ID
              receiverName: chatData.my_name,
              roomId: roomId,
              createdAt: new Date().toISOString(),
            };

            console.log('🧪 Simulating message:', {
              from: testMsg.senderId,
              to: testMsg.receiverId,
              room: testMsg.roomId,
            });

            // Manually trigger the socket handler
            // You need to expose setLastMessage from SocketContext or use a workaround
            // For now, let's directly update state
            setAllMessages(prev => {
              const exists = prev.some(m => m._id === testMsg._id);
              if (exists) return prev;
              return [testMsg, ...prev];
            });
          }}
        >
          <Text style={{ color: 'white' }}>Test Receive</Text>
        </TouchableOpacity>
      )}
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
