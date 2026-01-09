/* eslint-disable react-native/no-unused-styles */
import React, {
  useCallback,
  useDeferredValue,
  useEffect,
  useMemo,
  useRef,
  useState,
} from 'react';
import {
  StatusBar,
  StyleSheet,
  TouchableOpacity,
  View,
  Animated,
  Easing,
  TextInput,
  Keyboard,
  Text,
  Image,
} from 'react-native';
import FlatListComponent from './components/FlatListComponent';

import MaskInputText from 'react-native-mask-input';
import useCustomTheme from '../../hooks/useCustomTheme';
import { useAppSelector } from '../../redux/store/hooks';
import {
  createRoom,
  getAllRooms,
  getDB,
  initDB,
  readMessages,
} from '../../database/db';
import socketServices from '../../services/socketService';
import { API } from '../../services/Api';
import helper from '../../utils/helpers';
import { requestPermissionAndGetToken } from '../../fcm/Notifications';
import { useFocusEffect } from '@react-navigation/native';
import { images } from '../../assets/images/index';
import useIsRTL from '../../hooks/useIsRTL';

const ChatList = () => {
  const { isRTL } = useIsRTL();
  const { colors } = useCustomTheme();
  const [showSearch, setShowSearch] = useState(false);
  const [inputVisible, setInputVisible] = useState(false);
  const searchAnim = useRef(new Animated.Value(0)).current;
  const inputFadeAnim = useRef(new Animated.Value(0)).current;
  const [data, setData] = useState([]);
  const [backupData, setBackupData] = useState([]);
  const [phone, setPhone] = useState('+0 ');
  const [query, setQuery] = useState('');
  const defferedQuery = useDeferredValue(query);
  const { user } = useAppSelector(state => state.auth);
  const { contacts } = useAppSelector(state => state.contact);
  const { theme } = useAppSelector(state => state.theme);
  const phoneRef = useRef(null);
  const styles = useRTLStyles(isRTL);
  const db = getDB();

  // Socket event handlers
  const socketEventHandlers = useMemo(
    () => ({
      connect: () => console.log('[SOCKET] Connected:', socketServices.id),
      disconnect: reason => console.log('[SOCKET] Disconnected:', reason),
      reconnect: attempt =>
        console.log('[SOCKET] Reconnected after attempt:', attempt),
      receiveMessage: handleReceiveMessage,
      deleteMessages: () => setTimeout(fetchAllRooms, 800),
      allMessageSeen: () => setTimeout(fetchAllRooms, 800),
      messageStatusUpdated: () => setTimeout(fetchAllRooms, 800),
      receiveCallMessage: () => {},
      ping: () => socketServices.emit('pong'),
    }),
    [user],
  );

  // Handle incoming messages
  function handleReceiveMessage(msg) {
    const roomId = `${msg.receiverId}_${msg.senderId}`;

    setData(prevRooms => {
      if (prevRooms.length === 0) {
        const roomObject = createRoomObject(roomId, msg);
        createRoom(db, roomObject);
        return [roomObject];
      }

      const isRoomExist = prevRooms.find(item => item?.roomId == roomId);

      if (isRoomExist) {
        const arr = prevRooms.map(room =>
          room.roomId === roomId
            ? {
                ...room,
                lastMessage: msg?.text,
                date: msg?.createdAt,
                unreadCount: 1 + room.unreadCount,
                senderId: msg.senderId,
                msgType: msg?.type,
                fileName: msg?.fileName || '',
                total: msg?.total || '',
              }
            : room,
        );
        return arr.sort(
          (a, b) => new Date(b.date).getTime() - new Date(a.date).getTime(),
        );
      }

      const roomObject = createRoomObject(roomId, msg);
      createRoom(db, roomObject);
      return [roomObject, ...prevRooms].sort(
        (a, b) => new Date(b.date).getTime() - new Date(a.date).getTime(),
      );
    });
  }

  // Create room object
  function createRoomObject(roomId, msg) {
    return {
      roomId: roomId,
      my_Id: msg.receiverId || '',
      friend_id: msg.senderId,
      my_name: `${user?.firstName} ${user?.lastName}`,
      friend_name: '',
      picture: msg?.senderAvatar,
      titra_no: msg?.senderNumber,
      unreadCount: 1,
      lastMessage: msg?.text,
      date: msg?.createdAt,
      msgStatus: 'delivered',
      senderId: msg.senderId,
      msgType: msg?.type,
      fileName: msg?.fileName || '',
      total: msg?.total || '',
    };
  }

  // Search users
  useEffect(() => {
    if (phone?.length <= 5) return;

    const debounceTimer = setTimeout(async () => {
      const phoneMatched = backupData?.filter(item =>
        item?.titra_no.includes(defferedQuery),
      );
      setData(phoneMatched);

      if (phoneMatched.length === 0) {
        try {
          const { data } = await API.searchUserInDb({
            phoneNumber: defferedQuery,
          });

          const roomObject = {
            roomId: user?._id + '_' + data?._id,
            my_Id: user?._id || '',
            friend_id: data?._id,
            my_name: `${user?.firstName} ${user?.lastName}`,
            friend_name: '',
            picture: data?.profileImage,
            titra_no: data?.phoneNumber,
            unreadCount: 0,
            lastMessage: '',
            date: '',
            msgStatus: 'delivered',
            senderId: '',
            msgType: 'text',
            fileName: '',
            total: '',
          };

          setData(prevData => [roomObject, ...prevData]);
          setBackupData(prevData => [roomObject, ...prevData]);
          createRoom(db, roomObject);

          setQuery('');
          setPhone('+0 ');
          setShowSearch(false);
          setInputVisible(false);
          Keyboard.dismiss();
        } catch (error) {
          console.log('[API ERROR] searchUserInDb failed:', error);
        }
      }
    }, 400);

    return () => clearTimeout(debounceTimer);
  }, [defferedQuery, backupData]);

  // Open search animation
  const openSearch = () => {
    setShowSearch(true);
    setInputVisible(true);
    Animated.parallel([
      Animated.timing(searchAnim, {
        toValue: 1,
        duration: 150,
        useNativeDriver: false,
        easing: Easing.out(Easing.ease),
      }),
      Animated.timing(inputFadeAnim, {
        toValue: 1,
        duration: 150,
        useNativeDriver: true,
      }),
    ]).start(() => {
      phoneRef.current?.focus();
    });
  };

  // Close search animation
  const closeSearch = () => {
    setPhone('+0 ');
    setData(backupData);
    Animated.parallel([
      Animated.timing(searchAnim, {
        toValue: 0,
        duration: 250,
        useNativeDriver: false,
        easing: Easing.in(Easing.ease),
      }),
      Animated.timing(inputFadeAnim, {
        toValue: 0,
        duration: 200,
        useNativeDriver: true,
      }),
    ]).start(() => {
      setInputVisible(false);
      setShowSearch(false);
      Keyboard.dismiss();
    });
  };

  const inputWidth = searchAnim.interpolate({
    inputRange: [0, 1],
    outputRange: ['0%', '90%'],
  });

  // Fetch all rooms
  const fetchAllRooms = async () => {
    try {
      const fetchedAllRooms = await getAllRooms(db);
      console.log('Fetched rooms count:', fetchedAllRooms?.length);

      if (fetchedAllRooms?.length > 0) {
        const messages = await readMessages(db);
        console.log('Fetched messages count:', messages?.length);

        const allRooms = await helper.groupRoomData(
          contacts,
          fetchedAllRooms,
          messages,
          user?._id || '',
        );

        console.log('Processed rooms:', allRooms?.length);
        setData(allRooms);
        setBackupData(allRooms);
      } else {
        console.log('No rooms found in database');
        setData([]);
        setBackupData([]);
      }
    } catch (error) {
      console.error('Error while Reading Rooms:', error);
    }
  };
  useEffect(() => {
    // Initialize database on component mount
    const initialize = async () => {
      try {
        await initDB();
        console.log('Database initialized on mount');
      } catch (error) {
        console.error('Failed to initialize database on mount:', error);
      }
    };

    initialize();
  }, []);
  // Connect socket
  const connectSocket = async () => {
    try {
      const fcmToken = await requestPermissionAndGetToken();
      socketServices.emit('register', {
        userId: user?._id,
        fcmToken,
        existingUser: user,
      });
    } catch (err) {
      console.log('[SOCKET ERROR] register failed:', err);
    }
  };

  // Socket setup
  useEffect(() => {
    const socketEvents = [
      ['connect', socketEventHandlers.connect],
      ['disconnect', socketEventHandlers.disconnect],
      ['reconnect', socketEventHandlers.reconnect],
    ];

    socketEvents.forEach(([event, handler]) => {
      socketServices.on(event, handler);
    });

    return () => {
      socketEvents.forEach(([event, handler]) => {
        socketServices.off(event, handler);
      });
    };
  }, []);

  // Focus effect for initial load
  useFocusEffect(
    useCallback(() => {
      connectSocket();
      fetchAllRooms();
    }, [contacts]),
  );

  // Set user online
  useEffect(() => {
    if (user?._id) {
      socketServices.emit('userOnline', user._id);
    }
  }, [user?._id]);

  // Socket event listeners
  useFocusEffect(
    useCallback(() => {
      const events = [
        ['receiveMessage', socketEventHandlers.receiveMessage],
        ['deleteMessages', socketEventHandlers.deleteMessages],
        ['allMessageSeen', socketEventHandlers.allMessageSeen],
        ['messageStatusUpdated', socketEventHandlers.messageStatusUpdated],
        ['receiveCallMessage', socketEventHandlers.receiveCallMessage],
        ['ping', socketEventHandlers.ping],
      ];

      events.forEach(([event, handler]) => {
        socketServices.on(event, handler);
      });

      return () => {
        events.forEach(([event, handler]) => {
          socketServices.off(event, handler);
        });
      };
    }, [user]),
  );

  // Handle phone input selection
  const handleSelectionChange = e => {
    const { start, end } = e.nativeEvent.selection;
    if (start < 3 || end < 3) {
      phoneRef.current?.setNativeProps({
        selection: { start: 3, end: 3 },
      });
    }
  };

  // Handle phone input change
  const handleInputChange = value => {
    if (value.length === 1 && !/^[A-Za-z]/.test(value)) {
      return;
    }
    setPhone(value);
    setQuery(value);
  };

  return (
    <View style={styles.container}>
      <StatusBar
        translucent
        backgroundColor="transparent"
        barStyle="light-content"
      />
      <View style={[styles.topView, { backgroundColor: colors.Primary }]}>
        {showSearch && (
          <Animated.View
            style={[
              styles.searchContainer,
              {
                width: inputWidth,
                borderColor: theme == 'light' ? colors.White : colors.Black,
              },
            ]}
          >
            {inputVisible && (
              <Animated.View
                style={[styles.inputFade, { opacity: inputFadeAnim }]}
              >
                <MaskInputText
                  ref={phoneRef}
                  style={[styles.input, { color: colors.White }]}
                  placeholder="+0 000 000 0000"
                  placeholderTextColor={colors.White}
                  cursorColor={colors.White}
                  selectionColor={colors.White}
                  value={phone}
                  mask={[
                    '+',
                    '0',
                    ' ',
                    /\d/,
                    /\d/,
                    /\d/,
                    ' ',
                    /\d/,
                    /\d/,
                    /\d/,
                    ' ',
                    /\d/,
                    /\d/,
                    /\d/,
                    /\d/,
                  ]}
                  onChangeText={masked => {
                    if (!masked.startsWith('+0 ')) return;
                    handleInputChange(masked);
                  }}
                  onSelectionChange={handleSelectionChange}
                  keyboardType="phone-pad"
                  returnKeyType="done"
                />
              </Animated.View>
            )}
          </Animated.View>
        )}

        <View style={styles.searchIconWrapper}>
          <TouchableOpacity
            hitSlop={{ top: 25, bottom: 25, right: 25, left: 25 }}
            onPress={showSearch ? closeSearch : openSearch}
          >
            {showSearch ? (
              <Image source={images.Cross} style={{ width: 16, height: 16 }} />
            ) : (
              <View
                style={{
                  flexDirection: 'row',
                  alignItems: 'center',
                  paddingHorizontal: 12,
                  paddingVertical: 6,
                  borderRadius: 18,
                  borderWidth: 1,
                  borderColor: '#E0E0E2',
                }}
              >
                <Text
                  style={{
                    fontSize: 14,
                    color: '#FDFDFDFF',
                    marginRight: 6,
                    fontWeight: '500',
                  }}
                >
                  Tap to search
                </Text>
                <Image
                  source={images.Search}
                  style={{ width: 16, height: 16 }}
                />
              </View>
            )}
          </TouchableOpacity>
        </View>
      </View>

      <View style={styles.bottomView}>
        <FlatListComponent chatData={data} myId={user?._id ?? ''} />
      </View>
    </View>
  );
};

const useRTLStyles = isRTL => {
  return useMemo(
    () =>
      StyleSheet.create({
        container: {
          flex: 1,
        },
        topView: {
          height: 125,
          borderBottomLeftRadius: 15,
          borderBottomRightRadius: 15,
          flexDirection: isRTL ? 'row-reverse' : 'row',
          alignItems: 'center',
          justifyContent: 'space-between',
          paddingHorizontal: 16,
          paddingTop: 40,
        },
        bottomView: { flex: 1, paddingHorizontal: 16, paddingTop: 20 },
        searchContainer: {
          height: 40,
          borderWidth: 1,
          borderRadius: 8,
          paddingHorizontal: 10,
          overflow: 'hidden',
        },
        inputFade: {
          flex: 1,
          flexDirection: isRTL ? 'row-reverse' : 'row',
        },
        input: {
          fontSize: 16,
          height: 40,
          width: '100%',
        },
        searchIconWrapper: {
          flex: 1,
          alignItems: isRTL ? 'flex-start' : 'flex-end',
        },
      }),
    [isRTL],
  );
};

export default React.memo(ChatList);
