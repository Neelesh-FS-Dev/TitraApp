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

import MaskInputText from 'react-native-mask-input';
import useIsRTL from '../../hooks/useIsRTL';
import useCustomTheme from '../../hooks/useCustomTheme';
import { useAppSelector } from '../../redux/store/hooks';
import {
  createRoom,
  getAllRooms,
  getDB,
  readMessages,
} from '../../database/db';
import { API } from '../../services/Api';
import helper from '../../utils/helpers';
import { requestPermissionAndGetToken } from '../../fcm/Notifications';
import socketServices from '../../services/socketService';
import { useFocusEffect } from '@react-navigation/native';
import { images } from '../../assets/images/index';
import FlatListComponent from './components/FlatListComponent';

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

  // Use getDB safely with error handling
  const [db, setDb] = useState(null);

  useEffect(() => {
    try {
      const database = getDB();
      setDb(database);
      console.log('Database initialized successfully');
    } catch (error) {
      console.error('Failed to get database instance:', error);
    }
  }, []);

  useEffect(() => {
    if (phone?.length <= 5) return;

    const debounceTimer = setTimeout(async () => {
      console.log('[SEARCH] Triggered with query:', defferedQuery);

      const phoneMatched = backupData?.filter(item =>
        item?.titra_no?.includes(defferedQuery),
      );

      console.log('[SEARCH] Local DB match count:', phoneMatched.length);

      setData(phoneMatched);

      if (phoneMatched.length === 0) {
        try {
          console.log('[API] Calling searchUserInDb with:', defferedQuery);

          const { data: userData } = await API.searchUserInDb({
            phoneNumber: defferedQuery,
          });

          console.log('[API] searchUserInDb success:', userData);

          const roomObject = {
            roomId: user?._id + '_' + userData?._id,
            my_Id: user?._id || '',
            friend_id: userData?._id,
            my_name: `${user?.firstName} ${user?.lastName}`,
            friend_name: '',
            picture: userData?.profileImage,
            titra_no: userData?.phoneNumber,
            unreadCount: 0,
            lastMessage: '',
            date: '',
            msgStatus: 'delivered',
            senderId: '',
            msgType: 'text',
            fileName: '',
            total: '',
          };

          console.log('[DB] Creating new room:', roomObject.roomId);

          setData(prevData => [roomObject, ...prevData]);
          setBackupData(prevData => [roomObject, ...prevData]);

          if (db) {
            await createRoom(db, roomObject);
          }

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
  }, [defferedQuery, backupData, db, user]);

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

  const fetchAllRooms = async () => {
    if (!db) {
      console.log('Database not initialized yet');
      return;
    }

    try {
      const fetchedAllRooms = await getAllRooms(db);
      console.log('Fetched rooms:', fetchedAllRooms);

      if (fetchedAllRooms?.length > 0) {
        const messages = await readMessages(db);
        const allRooms = await helper.groupRoomData(
          contacts,
          fetchedAllRooms,
          messages,
          user?._id || '',
        );
        setData(allRooms);
        setBackupData(allRooms);
        console.log('Messages:', messages);
        console.log('All rooms:', allRooms);
      }
    } catch (error) {
      console.error('Error while reading rooms:', error);
    }
  };

  const connectSocket = async () => {
    try {
      console.log('[SOCKET] Attempting socket registration');

      const fcmToken = await requestPermissionAndGetToken();

      console.log('[SOCKET] FCM Token:', fcmToken);

      socketServices.emit('register', {
        userId: user?._id,
        fcmToken,
        existingUser: user,
      });

      console.log('[SOCKET] Register event emitted');
    } catch (err) {
      console.log('[SOCKET ERROR] register failed:', err);
    }
  };

  useEffect(() => {
    const onConnect = () => {
      console.log('[SOCKET] Connected:', socketServices.id);
    };

    const onDisconnect = reason => {
      console.log('[SOCKET] Disconnected:', reason);
    };

    const onReconnect = attempt => {
      console.log('[SOCKET] Reconnected after attempt:', attempt);
    };

    socketServices.on('connect', onConnect);
    socketServices.on('disconnect', onDisconnect);
    socketServices.on('reconnect', onReconnect);

    return () => {
      socketServices.off('connect', onConnect);
      socketServices.off('disconnect', onDisconnect);
      socketServices.off('reconnect', onReconnect);
    };
  }, []);

  // Read All Rooms From Local Database
  useFocusEffect(
    useCallback(() => {
      connectSocket();
      fetchAllRooms();
    }, [contacts, db]),
  );

  useEffect(() => {
    if (user?._id) {
      socketServices.emit('userOnline', user._id);
    }
  }, [user?._id]);

  // Receive Message From Friend
  useFocusEffect(
    useCallback(() => {
      const handleReceiveMessage = async msg => {
        const roomId = `${msg.receiverId}_${msg.senderId}`;
        setData(prevRooms => {
          if (prevRooms.length === 0) {
            const roomObject = {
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

            if (db) {
              createRoom(db, roomObject);
            }
            return [roomObject];
          } else {
            const isRoomExist = prevRooms.find(item => item?.roomId === roomId);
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
                (a, b) =>
                  new Date(b.date).getTime() - new Date(a.date).getTime(),
              );
            } else {
              const roomObject = {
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

              if (db) {
                createRoom(db, roomObject);
              }
              return [roomObject, ...prevRooms].sort(
                (a, b) =>
                  new Date(b.date).getTime() - new Date(a.date).getTime(),
              );
            }
          }
        });
      };

      socketServices.on('receiveMessage', handleReceiveMessage);

      return () => {
        socketServices.off('receiveMessage', handleReceiveMessage);
      };
    }, [user, db]),
  );

  // Delete Message From Friend
  useFocusEffect(
    useCallback(() => {
      const handleDeleteMessage = async () => {
        setTimeout(() => {
          fetchAllRooms();
        }, 800);
      };

      socketServices.on('deleteMessages', handleDeleteMessage);

      return () => {
        socketServices.off('deleteMessages', handleDeleteMessage);
      };
    }, [db]),
  );

  // Update All Messages as Seen
  useFocusEffect(
    useCallback(() => {
      const handleUpdateAllMessageStatus = async () => {
        setTimeout(() => {
          fetchAllRooms();
        }, 800);
      };

      socketServices.on('allMessageSeen', handleUpdateAllMessageStatus);

      return () => {
        socketServices.off('allMessageSeen', handleUpdateAllMessageStatus);
      };
    }, [db]),
  );

  // Update Message status
  useFocusEffect(
    useCallback(() => {
      const handleUpdateMessageStatus = async () => {
        setTimeout(() => {
          fetchAllRooms();
        }, 800);
      };

      socketServices.on('messageStatusUpdated', handleUpdateMessageStatus);

      return () => {
        socketServices.off('messageStatusUpdated', handleUpdateMessageStatus);
      };
    }, [db]),
  );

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

  // Event for Ping/Pong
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

  const handleSelectionChange = e => {
    const { start, end } = e.nativeEvent.selection;
    if (start < 3 || end < 3) {
      phoneRef.current?.setNativeProps({
        selection: { start: 3, end: 3 },
      });
    }
  };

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
                borderColor: theme === 'light' ? colors.White : colors.Black,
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
              <Image
                source={images.Cross}
                style={{ width: 16, height: 16 }}
                resizeMode="contain"
              />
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
                  style={{ width: 18, height: 18 }}
                  resizeMode="contain"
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
        bottomView: {
          flex: 1,
          paddingHorizontal: 16,
          paddingTop: 20,
        },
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
