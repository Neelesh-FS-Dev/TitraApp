/* eslint-disable react-native/no-unused-styles */
import React, { useCallback, useDeferredValue, useEffect, useMemo, useRef, useState } from 'react';
import {
  StatusBar,
  StyleSheet,
  TouchableOpacity,
  View,
  Animated,
  Easing,
  TextInput,
  Keyboard,
  Image,
} from 'react-native';
import useCustomTheme from '../../hooks/useCustomTheme';
import { images } from '../../assets/images';
import FlatListComponent from './components/FlatListComponent';
import { API } from '../../services/Api';
import { useAppSelector } from '../../redux/store/hooks';
import { createRoom, getAllRooms, getDB, readMessages } from '../../database/db';
import { useFocusEffect } from '@react-navigation/native';
import helper from '../../utils/helpers';
import socketServices from '../../services/socketService';
import useIsRTL from '../../hooks/useIsRTL';
import { requestPermissionAndGetToken } from '../../fcm/Notifications';
import MaskInputText from 'react-native-mask-input';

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
  const { user } = useAppSelector((state) => state.auth);
  const { contacts } = useAppSelector((state) => state.contact);
  const { theme } = useAppSelector((state) => state.theme);
  const phoneRef = useRef(null);
  const styles = useRTLStyles(isRTL);
  const db = getDB();

  useEffect(() => {
    if (phone?.length <= 5) return;
    const debounceTimer = setTimeout(async () => {
      const phoneMatched = backupData?.filter((item) => item?.titra_no?.includes(defferedQuery));

      setData(phoneMatched);

      if (phoneMatched.length === 0) {
        try {
          const { data: userData } = await API.searchUserInDb({
            phoneNumber: defferedQuery,
          });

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
          setData((prevData) => [roomObject, ...prevData]);
          setBackupData((prevData) => [roomObject, ...prevData]);
          createRoom(db, roomObject);
          setQuery('');
          setPhone('+0 ');
          setShowSearch(false);
          setInputVisible(false);
          Keyboard.dismiss();
        } catch (error) {
          const err = error;
          const msg = err?.response?.data?.message || err?.message || 'Something went wrong!';
          console.log('Here is the error message: ', msg);
        }
      }
    }, 400);

    return () => clearTimeout(debounceTimer);
  }, [defferedQuery, backupData, user]);

  const openSearch = () => {
    setShowSearch(true);
    setInputVisible(true);
    Animated.parallel([
      Animated.timing(searchAnim, {
        toValue: 1,
        duration: 300,
        useNativeDriver: false,
        easing: Easing.out(Easing.ease),
      }),
      Animated.timing(inputFadeAnim, {
        toValue: 1,
        duration: 300,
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
    try {
      const fetchedAllRooms = await getAllRooms(db);
      if (fetchedAllRooms?.length > 0) {
        const messages = await readMessages(db);
        const allRooms = await helper.groupRoomData(contacts, fetchedAllRooms, messages, user?._id || '');
        setData(allRooms);
        setBackupData(allRooms);
      }
    } catch (error) {
      console.error('error while Reading Rooms :', error);
    }
  };

  const connectSocket = async () => {
    const fcmToken = await requestPermissionAndGetToken();
    socketServices.emit('register', {
      userId: user?._id,
      fcmToken,
      existingUser: user,
    });
  };

  // Read All Rooms From Local Database
  useFocusEffect(
    useCallback(() => {
      connectSocket();
      fetchAllRooms();
    }, [contacts, user]),
  );

  useEffect(() => {
    if (user?._id) {
      socketServices.emit('userOnline', user._id);
    }
    return () => {};
  }, [user?._id]);

  // Receive Message From Friend
  useFocusEffect(
    useCallback(() => {
      const handleReceiveMessage = async (msg) => {
        const roomId = `${msg.receiverId}_${msg.senderId}`;
        setData((prevRooms) => {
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

            createRoom(db, roomObject);
            return [roomObject];
          } else {
            const isRoomExist = prevRooms.find((item) => item?.roomId == roomId);
            if (isRoomExist) {
              const arr = prevRooms.map((room) =>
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
              return arr.sort((a, b) => new Date(b.date).getTime() - new Date(a.date).getTime());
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

              createRoom(db, roomObject);
              return [roomObject, ...prevRooms].sort(
                (a, b) => new Date(b.date).getTime() - new Date(a.date).getTime(),
              );
            }
          }
        });
      };

      socketServices.on('receiveMessage', handleReceiveMessage);

      return () => {
        socketServices.off('receiveMessage', handleReceiveMessage);
      };
    }, [user]),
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
    }, []),
  );

  // Update All Messages From as Seen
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
    }, []),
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
    }, []),
  );

  // Receive Missed Call From Friend
  useFocusEffect(
    useCallback(() => {
      const handleReceiveCallMessage = () => {
        // save in messages as well
        //save in calls as well
      };
      socketServices.on('receiveCallMessage', handleReceiveCallMessage);

      return () => {
        socketServices.off('receiveCallMessage', handleReceiveCallMessage);
      };
    }, [user]),
  );

  // EventFor Pin/Pong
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

  const handleSelectionChange = (e) => {
    const { start, end } = e.nativeEvent.selection;
    if (start < 3 || end < 3) {
      phoneRef.current?.setNativeProps({
        selection: { start: 3, end: 3 },
      });
    }
  };

  const handleInputChange = (value) => {
    if (value.length === 1 && !/^[A-Za-z]/.test(value)) {
      return;
    }
    setPhone(value);
    setQuery(value);
  };

  return (
    <View style={styles.container}>
      <StatusBar translucent backgroundColor="transparent" barStyle="light-content" />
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
              <Animated.View style={[styles.inputFade, { opacity: inputFadeAnim }]}>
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
                  onChangeText={(masked) => {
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
                style={{ width: 16, height: 16, tintColor: colors.White }}
              />
            ) : (
              <Image
                source={images.Search}
                style={{ width: 20, height: 20, tintColor: colors.White }}
              />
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

const useRTLStyles = (isRTL) => {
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