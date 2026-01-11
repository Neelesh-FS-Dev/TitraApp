import {
  useFocusEffect,
  useNavigation,
  useRoute,
} from '@react-navigation/native';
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
import useCustomTheme from '../../hooks/useCustomTheme';
import { useAppDispatch, useAppSelector } from '../../redux/store/hooks';
import { useCallback, useEffect, useState } from 'react';
import { useImage } from '../../hooks/useImage';
import { useFile } from '../../hooks/useFile';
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
import socketServices from '../../services/socketService';
import { requestPermissionAndGetToken } from '../../fcm/Notifications';
import NetInfo from '@react-native-community/netinfo';
import helper from '../../utils/helpers';
import { API } from '../../services/Api';
import { storage, User_KEY } from '../../utils/storage';
import { setCredentials } from '../../redux/slices/authSlice';
import { pick, types } from '@react-native-documents/picker';
import { FilePreviewModal, LoadingPage } from '../../components';
import { BlurView } from '@react-native-community/blur';
import OperationView from './components/OperationView';
import ProfileView from './components/ProfileView';
import MessageList from './components/MessagesList';
import { strings } from '../../constants';
import CustomChatFooter from './components/CustomChatFooter';
import { DeleteMessagesModal, DocumentViewer } from '../../components/sheets';
import { PreviewModal } from '../../components/sheets/PreviewModal';

const ChatScreen = () => {
  const route = useRoute();
  const { colors } = useCustomTheme();
  const dispatch = useAppDispatch();
  const navigation = useNavigation();

  // All hooks must be called before any conditional returns
  const [isOnline, setIsOnline] = useState(false);
  const [isLoading, setIsLoading] = useState(false);
  const [isTyping, setIsTyping] = useState(false);
  const [allMessages, setAllMessages] = useState([]);
  const [currentMessage, setCurrentMessage] = useState('');
  const [selectedMessages, setSelectedMessages] = useState([]);
  const { user } = useAppSelector(state => state.auth);
  const [isVisibleDeleteModal, setIsVisibleDeleteModal] = useState(false);
  const [swipeableMessage, setSwipeAbleMessage] = useState(null);
  const [viewingFile, setViewingFile] = useState(null);
  const [db, setDb] = useState(null);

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
  const chatData =
    'chatData' in route.params ? route.params.chatData : undefined;

  // Compute isBlocked after all hooks
  const isBlocked = user?.blockedUsers?.some(
    blocked => blocked.user === chatData?.friend_id,
  );

  // Early return AFTER all hooks have been called
  if (!chatData) {
    return null;
  }

  // Initialize database
  useEffect(() => {
    try {
      const database = getDB();
      setDb(database);
      console.log('Database initialized successfully');
    } catch (error) {
      console.error('Failed to get database instance:', error);
    }
  }, []);

  useFocusEffect(
    useCallback(() => {
      if (!socketServices.isConnected()) {
        socketServices.forceReconnect();
      }

      return () => {
        // optional cleanup
      };
    }, []),
  );

  // Debug: Monitor selectedData changes
  useEffect(() => {
    console.log('📊 ChatScreen - selectedData changed:', selectedData);
    console.log('📊 ChatScreen - selectedData length:', selectedData?.length);
  }, [selectedData]);

  // Reset States
  useFocusEffect(
    useCallback(() => {
      setAllMessages([]);
      setSelectedMessages([]);
    }, []),
  );

  // 📩 Handle user joining a chat room and 🚶‍♂️ leaving a chat room
  useFocusEffect(
    useCallback(() => {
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
    }, [chatData, db]),
  );

  // online/offline emmiter
  useEffect(() => {
    const unsubscribe = NetInfo.addEventListener(async state => {
      if (!state.isConnected) {
        setIsOnline(false);
      }
    });

    return () => {
      unsubscribe();
    };
  }, []);

  // 🌐 User Status: 🟢 Online / 🔴 Offline Event
  useEffect(() => {
    const handleUserOnline = ({ userId }) => {
      if (chatData?.friend_id === userId && !isBlocked) {
        setIsOnline(true);
      }
    };

    const handleUserOffline = ({ userId }) => {
      if (chatData?.friend_id === userId) {
        setIsOnline(false);
      }
    };

    const handleFriendOnline = ({ friendId, isOnline: friendIsOnline }) => {
      if (chatData?.friend_id === friendId) {
        setIsOnline(friendIsOnline === 0 ? false : isBlocked ? false : true);
      }
    };

    socketServices.on('userOnline', handleUserOnline);
    socketServices.on('userOffline', handleUserOffline);
    socketServices.on('friendOnline', handleFriendOnline);
    return () => {
      socketServices.off('userOnline', handleUserOnline);
      socketServices.off('userOffline', handleUserOffline);
      socketServices.off('friendOnline', handleFriendOnline);
    };
  }, [chatData, isBlocked]);

  // User Typing Status
  useEffect(() => {
    const handleUserTyping = ({ userId, typing }) => {
      if (chatData?.friend_id === userId) {
        setIsTyping(typing);
      }
    };

    socketServices.on('typing', handleUserTyping);
    return () => {
      socketServices.off('typing', handleUserTyping);
    };
  }, [chatData]);

  // EventFor Ping/Pong
  useFocusEffect(
    useCallback(() => {
      const handlePing = () => {
        socketServices.emit('pong');
      };

      socketServices.on('ping', handlePing);

      return () => {
        socketServices.off('ping', handlePing);
      };
    }, []),
  );

  // Receive Message From Friend and update status
  useFocusEffect(
    useCallback(() => {
      const handleReceiveMessage = async msg => {
        if (!db) return;

        const roomId = `${msg.receiverId}_${msg.senderId}`;
        const messageToSave = { ...msg, roomId };
        if (roomId === chatData.my_Id + '_' + chatData.friend_id) {
          const currentAppState = AppState.currentState;
          const status = currentAppState === 'active' ? 'seen' : 'delivered';
          socketServices.emit('messageStatusUpdate', {
            messageId: msg?._id,
            receiverId: msg?.receiverId,
            status: status,
            senderId: msg?.senderId,
          });
          setAllMessages(prev => [messageToSave, ...prev]);
        } else {
          socketServices.emit('messageStatusUpdate', {
            messageId: msg?._id,
            receiverId: msg?.receiverId,
            status: 'delivered',
            senderId: msg?.senderId,
          });
        }

        if (roomId === chatData.my_Id + '_' + chatData.friend_id) {
          await updateMessage(db, { _id: msg?._id, msgStatus: 'seen' });
        } else {
          await updateMessage(db, { _id: msg?._id, msgStatus: 'delivered' });
        }
      };

      socketServices.on('receiveMessage', handleReceiveMessage);

      return () => {
        socketServices.off('receiveMessage', handleReceiveMessage);
      };
    }, [chatData, db]),
  );

  // Update Single message status
  useFocusEffect(
    useCallback(() => {
      const handleUpdateMessageStatus = async ({ messageId, status }) => {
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

        if (db) {
          await updateMessage(db, { _id: messageId, msgStatus: status });
        }
      };

      socketServices.on('messageStatusUpdated', handleUpdateMessageStatus);

      return () => {
        socketServices.off('messageStatusUpdated', handleUpdateMessageStatus);
      };
    }, [db]),
  );

  // delete Message
  useFocusEffect(
    useCallback(() => {
      const handleDeleteMessage = async ({
        messageIds,
        senderId,
        receiverId,
      }) => {
        const roomId = `${receiverId}_${senderId}`;
        if (roomId === chatData.my_Id + '_' + chatData.friend_id) {
          setAllMessages(prevMessages => {
            if (prevMessages.length === 1) {
              return [];
            }

            const updated = prevMessages
              .map(msg => {
                const selected = messageIds.find(sel => sel === msg._id);
                if (!selected) return msg;

                if (msg.isDeleted) {
                  return null;
                }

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
      };

      socketServices.on('deleteMessages', handleDeleteMessage);

      return () => {
        socketServices.off('deleteMessages', handleDeleteMessage);
      };
    }, [chatData]),
  );

  // Update All message status
  useFocusEffect(
    useCallback(() => {
      const handleUpdateAllMessageStatus = async ({
        senderId,
        receiverId,
        status,
      }) => {
        if (
          chatData.my_Id + '_' + chatData.friend_id ===
          receiverId + '_' + senderId
        ) {
          setAllMessages(prev =>
            prev.map(msg => ({ ...msg, msgStatus: status })),
          );
        }

        if (db) {
          await updateAllMessagesStatus(db, {
            roomId: receiverId + '_' + senderId,
            receiverId: senderId,
            msgStatus: status,
          });
        }
      };

      socketServices.on('allMessageSeen', handleUpdateAllMessageStatus);

      return () => {
        socketServices.off('allMessageSeen', handleUpdateAllMessageStatus);
      };
    }, [chatData, db]),
  );

  // Update Message Reaction
  useFocusEffect(
    useCallback(() => {
      const handleUpdateMessageReaction = async ({
        senderId,
        receiverId,
        messageId,
        reaction,
      }) => {
        if (
          chatData.my_Id + '_' + chatData.friend_id ===
          receiverId + '_' + senderId
        ) {
          setAllMessages(prevMessages =>
            prevMessages.map(msg =>
              msg._id === messageId ? { ...msg, reaction } : msg,
            ),
          );
        }

        if (db) {
          await updateMessageReaction(db, {
            _id: messageId,
            reaction: reaction,
          });
        }
      };

      socketServices.on('updateReaction', handleUpdateMessageReaction);

      return () => {
        socketServices.off('updateReaction', handleUpdateMessageReaction);
      };
    }, [chatData, db]),
  );

  //Send Event to Update All message status
  useFocusEffect(
    useCallback(() => {
      socketServices.emit('allMessageSeen', {
        senderId: chatData.my_Id,
        receiverId: chatData?.friend_id,
        status: 'seen',
      });

      if (db) {
        updateAllMessagesStatus(db, {
          roomId: chatData.my_Id + '_' + chatData.friend_id,
          receiverId: chatData.my_Id,
          msgStatus: 'seen',
        });
      }
      return () => {};
    }, [chatData, db]),
  );

  // 🔄 App State Change Listener (Going to background or becoming active)
  useEffect(() => {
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

    return () => {
      appStateListener.remove();
    };
  }, [chatData, user]);

  // Read All Message of this Room From Local Database
  const getAllRoomMessages = async () => {
    if (!db) {
      console.log('Database not initialized yet');
      return;
    }

    try {
      const messages = await readMessages(
        db,
        chatData.my_Id + '_' + chatData.friend_id,
      );
      setAllMessages(messages);
    } catch (error) {
      console.error('Error reading messages:', error);
    }
  };

  // handle chat clear
  const handleChatClear = async () => {
    Alert.alert(
      'Confirmation',
      'Are you sure you want to Delete this chat?',
      [
        {
          text: 'Cancel',
          onPress: () => {},
          style: 'cancel',
        },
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

  // handle Block and unblock user
  const handleUnblockUser = async () => {
    try {
      Alert.alert(
        'Confirmation',
        'Are you sure you want to unBlock this user?',
        [
          {
            text: 'Cancel',
            onPress: () => {},
            style: 'cancel',
          },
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

  // Receive Missed Call From Friend
  useFocusEffect(
    useCallback(() => {
      const handleReceiveCallMessage = () => {
        // save in messages as well
        // save in calls as well
      };
      socketServices.on('receiveCallMessage', handleReceiveCallMessage);

      return () => {
        socketServices.off('receiveCallMessage', handleReceiveCallMessage);
      };
    }, [user]),
  );

  // save message in local database and send to friend
  const handleSendMessage = async msg => {
    if (!db) {
      console.log('Database not initialized');
      return;
    }

    const newMessage = {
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
        chatData.friend_name === '' ? chatData?.titra_no : chatData.friend_name,
      receiverAvatar: chatData?.picture,
      receiverFCM: '',
      roomId: chatData.my_Id + '_' + chatData.friend_id,
      createdAt: String(msg?.createdAt),
      deletedAt: '',
      isDeleted: false,
      reaction: '',
      isChild: swipeableMessage != null ? true : false,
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

    setAllMessages(prev => [newMessage, ...prev]);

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
  };

  const handleSendMediaMessage = async msg => {
    if (!db) {
      console.log('Database not initialized');
      return;
    }

    let newMessage = {
      _id: String(msg._id),
      text: msg.text,
      type: msg.type,
      msgStatus: 'uploading',
      senderId: String(msg.user._id),
      senderName: msg.user.name,
      senderNumber: user?.phoneNumber ?? '',
      senderAvatar: msg.user.avatar,
      receiverId: chatData.friend_id,
      receiverName:
        chatData.friend_name === '' ? chatData?.titra_no : chatData.friend_name,
      receiverAvatar: chatData?.picture,
      receiverFCM: '',
      roomId: chatData.my_Id + '_' + chatData.friend_id,
      createdAt: String(msg?.createdAt),
      deletedAt: '',
      isDeleted: false,
      reaction: '',
      isChild: swipeableMessage != null ? true : false,
      replyMessage: swipeableMessage != null ? swipeableMessage?._id : '',
      fileName: msg?.fileName || '',
      image: msg?.image?.uri || '',
      video: msg?.video?.uri || '',
      location: msg?.location || '',
      contact: msg?.contact || '',
      audio: msg?.audio || '',
      file: msg?.file || '',
      total: msg?.total || '',
      progress: msg?.progress || '',
    };

    setAllMessages(prev => [newMessage, ...prev]);
    await saveMessages(db, newMessage);
    setSwipeAbleMessage(null);

    const uploadResult = await helper.uploadImageOnRNS3(
      {
        uri:
          Platform.OS === 'ios'
            ? newMessage?.type === 'image'
              ? msg?.image?.uri.replace('file://', '')
              : msg?.video?.uri.replace('file://', '')
            : newMessage?.type === 'image'
            ? msg?.image?.uri
            : msg?.video?.uri,
        name:
          newMessage?.type === 'image'
            ? msg?.image?.fileName
            : msg?.video?.fileName,
        type: newMessage?.type === 'image' ? msg?.image.type : msg?.video.type,
      },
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
      const obj = { ...newMessage };
      obj.image = resultUrl;
      newMessage = { ...obj };
    } else if (newMessage?.type === 'video') {
      const resultUrl = uploadResult.result;
      await updateVideoMessage(db, {
        _id: String(msg?._id),
        msgStatus: 'pending',
        video: String(resultUrl),
      });

      const obj = { ...newMessage };
      obj.video = resultUrl;
      newMessage = { ...obj };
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
  };

  const handleSendFileMessage = async msg => {
    if (!db) {
      console.log('Database not initialized');
      return;
    }

    let newMessage = {
      _id: String(msg._id),
      text: msg.text,
      type: msg.type,
      msgStatus: 'uploading',
      senderId: String(msg.user._id),
      senderName: msg.user.name,
      senderNumber: user?.phoneNumber ?? '',
      senderAvatar: msg.user.avatar,
      receiverId: chatData.friend_id,
      receiverName:
        chatData.friend_name === '' ? chatData?.titra_no : chatData.friend_name,
      receiverAvatar: chatData?.picture,
      receiverFCM: '',
      roomId: chatData.my_Id + '_' + chatData.friend_id,
      createdAt: String(msg?.createdAt),
      deletedAt: '',
      isDeleted: false,
      reaction: '',
      isChild: swipeableMessage != null ? true : false,
      replyMessage: swipeableMessage != null ? swipeableMessage?._id : '',
      fileName: msg?.fileName || '',
      image: '',
      video: '',
      location: '',
      contact: '',
      audio: '',
      file: msg?.file?.uri || '',
      total: '',
      progress: '',
    };

    setAllMessages(prev => [newMessage, ...prev]);
    await saveMessages(db, newMessage);
    setSwipeAbleMessage(null);

    // Upload file to S3
    const uploadResult = await helper.uploadImageOnRNS3(
      {
        uri:
          Platform.OS === 'ios'
            ? msg?.file?.uri.replace('file://', '')
            : msg?.file?.uri,
        name: msg?.file?.name,
        type: msg?.file?.type,
      },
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
    const obj = { ...newMessage };
    obj.file = resultUrl;
    newMessage = { ...obj };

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
  };

  // Handle picking and sending audio files directly
  const handlePickAndSendAudio = async () => {
    try {
      const result = await pick({
        type: [types.audio],
        allowMultiSelection: true,
        copyTo: 'cachesDirectory',
      });

      if (result && result.length > 0) {
        console.log('🎵 Audio files picked:', result);

        // Send each audio file immediately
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
      console.error('Error picking audio files:', error);

      // Handle user cancellation
      if (
        error &&
        typeof error === 'object' &&
        'code' in error &&
        error.code === 'DOCUMENT_PICKER_CANCELED'
      ) {
        console.log('Audio picker cancelled');
        return;
      }

      Alert.alert('Error', 'Failed to pick audio files. Please try again.', [
        { text: 'OK' },
      ]);
    }
  };

  // Handle sending recorded audio
  const handleSendRecordedAudio = async (audioUri, duration) => {
    try {
      console.log(
        '🎤 Sending recorded audio:',
        audioUri,
        'Duration:',
        duration,
      );

      // Get file info from URI
      const fileName = `recording_${Date.now()}.m4a`;
      const fileSize = 0; // We don't have the size immediately, will be calculated during upload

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
          size: fileSize,
        },
        total: '',
        progress: '',
      };

      await handleSendFileMessage(msg);
      console.log('✅ Recorded audio sent successfully');
    } catch (error) {
      console.error('Error sending recorded audio:', error);
      Alert.alert(
        'Error',
        'Failed to send audio recording. Please try again.',
        [{ text: 'OK' }],
      );
    }
  };

  // Handle opening file in-app (PDF, Excel, Word, etc.)
  const handleOpenFile = async message => {
    try {
      if (!message.file) {
        Alert.alert('Error', 'File URL not found');
        return;
      }

      // Open file in in-app viewer
      setViewingFile({
        url: message.file,
        name: message.fileName || 'document',
        type: message.type,
      });

      console.log('✅ Opening file in viewer:', message.fileName);
    } catch (error) {
      console.error('❌ Error opening file:', error);
      Alert.alert('Error', 'Failed to open the file. Please try again.');
    }
  };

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
              onBackPress={() => {
                setSelectedMessages([]);
              }}
              onDeletePress={() => {
                setIsVisibleDeleteModal(true);
              }}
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
            onPress={(msg, reaction) => {
              if (msg?.type === 'call') {
                const mess = msg?.text?.split(',');
                if (mess[1] === 'No answer' && msg?.senderId !== user?._id) {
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
                // Handle file opening (PDF, Word, Excel, PowerPoint)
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

                if (db) {
                  updateMessageReaction(db, {
                    _id: msg?._id,
                    reaction: String(reaction),
                  });
                }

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
                } else {
                  return prev;
                }
              });
            }}
            onSwipe={msg => {
              setSwipeAbleMessage(msg);
            }}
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
              handleAdd={() => {
                pickImageData();
              }}
              handleSend={() => {
                if (currentMessage.trim() !== '') {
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
                } else {
                  console.log('You can not send empty messages');
                }
              }}
              clearReply={() => {
                setSwipeAbleMessage(null);
              }}
            />
          )}
        </View>
      </KeyboardAvoidingView>

      {/* In-App Document Viewer */}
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
        onClose={() => {
          setIsVisibleDeleteModal(false);
        }}
        onCancel={() => {
          setIsVisibleDeleteModal(false);
          setSelectedMessages([]);
        }}
        deleteForEveryOne={() => {
          setIsVisibleDeleteModal(false);
          setAllMessages(prevMessages => {
            if (prevMessages.length === 1) {
              return [];
            }

            const updated = prevMessages
              .map(msg => {
                const selected = selectedMessages.find(
                  sel => sel._id === msg._id,
                );
                if (!selected) return msg;

                if (msg.isDeleted) {
                  return null;
                }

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
            if (prevMessages.length === 1) {
              return [];
            }

            const updated = prevMessages
              .map(msg => {
                const selected = selectedMessages.find(
                  sel => sel._id === msg._id,
                );
                if (!selected) return msg;

                if (msg.isDeleted) {
                  return null;
                }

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
            await handleSendMediaMessage(msg);
          });
          clearSelection();
        }}
      />
      <FilePreviewModal
        visible={selectedFiles?.length > 0}
        files={selectedFiles}
        onClose={clearSelectedFiles}
        onAddMore={async () => {
          await pickDocuments(true);
        }}
        onRemove={removeFileAtIndex}
        onSend={(files, caption) => {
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
            await handleSendFileMessage(msg);
          });
          clearSelectedFiles();
        }}
      />
    </View>
  );
};

export default ChatScreen;

const styles = StyleSheet.create({
  container: {
    flex: 1,
  },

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
