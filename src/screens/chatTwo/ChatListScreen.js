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
import { useFocusEffect } from '@react-navigation/native';
import MaskInputText from 'react-native-mask-input';

// Custom Hooks & Services
import useCustomTheme from '../../hooks/useCustomTheme';
import { useAppSelector } from '../../redux/store/hooks';
import { useSocket } from '../../context/SocketContext';
import {
  createRoom,
  getAllRooms,
  getDB,
  readMessages,
} from '../../database/db';
import { API } from '../../services/Api';
import helper from '../../utils/helpers';
import { images } from '../../assets/images/index';
import useIsRTL from '../../hooks/useIsRTL';

// Components
import FlatListComponent from './components/FlatListComponent';

const ChatList = () => {
  const { isRTL } = useIsRTL();
  const { colors } = useCustomTheme();
  const { isConnected } = useSocket();
  const { user } = useAppSelector(state => state.auth);
  const { contacts } = useAppSelector(state => state.contact);
  const { theme } = useAppSelector(state => state.theme);

  // State
  const [data, setData] = useState([]);
  const [backupData, setBackupData] = useState([]);
  const [showSearch, setShowSearch] = useState(false);
  const [phone, setPhone] = useState('+0 ');
  const [query, setQuery] = useState('');

  // Refs for performance
  const dataRef = useRef([]);
  const phoneRef = useRef(null);
  const searchAnim = useRef(new Animated.Value(0)).current;
  const inputFadeAnim = useRef(new Animated.Value(0)).current;

  const styles = useRTLStyles(isRTL);
  const db = getDB();
  const deferredQuery = useDeferredValue(query);

  /* ================= ROOM DATA ENGINE ================= */

  const fetchAllRooms = useCallback(async () => {
    try {
      const [rooms, messages] = await Promise.all([
        getAllRooms(db),
        readMessages(db),
      ]);

      if (rooms?.length > 0) {
        const processed = helper.groupRoomData(
          contacts,
          rooms,
          messages,
          user?._id,
        );
        dataRef.current = processed;
        setData(processed);
        setBackupData(processed);
      }
    } catch (error) {
      console.error('[DB ERROR] Failed to fetch rooms:', error);
    }
  }, [contacts, user?._id, db]);

  const handleIncomingMessage = useCallback(
    msg => {
      const roomId = `${msg.receiverId}_${msg.senderId}`;

      // 1. Update UI state immediately using optimized helper
      const updated = helper.updateSingleRoomInMemory(
        dataRef.current,
        roomId,
        msg,
        user,
      );
      dataRef.current = updated;
      setData([...updated]);

      // 2. Persist to DB in background
      const roomObj = helper.createRoomObject(roomId, msg, user);
      createRoom(db, roomObj);
    },
    [user, db],
  );

  /* ================= SOCKET LISTENERS ================= */

  useFocusEffect(
    useCallback(() => {
      const socket = helper.getSocketInstance(); // Accessing global instance

      const events = {
        receiveMessage: handleIncomingMessage,
        deleteMessages: fetchAllRooms,
        allMessageSeen: fetchAllRooms,
        messageStatusUpdated: fetchAllRooms,
      };

      Object.entries(events).forEach(([ev, fn]) => socket.on(ev, fn));
      fetchAllRooms();

      return () => {
        Object.keys(events).forEach(ev => socket.off(ev));
      };
    }, [handleIncomingMessage, fetchAllRooms]),
  );

  /* ================= SEARCH LOGIC ================= */

  useEffect(() => {
    if (deferredQuery.length <= 5) return;

    const timer = setTimeout(async () => {
      const matched = backupData.filter(item =>
        item.titra_no.includes(deferredQuery),
      );

      if (matched.length > 0) {
        setData(matched);
      } else {
        try {
          const { data: userData } = await API.searchUserInDb({
            phoneNumber: deferredQuery,
          });
          if (userData) {
            const newRoom = helper.createRoomObject(
              `${user?._id}_${userData._id}`,
              { senderId: userData._id },
              user,
            );
            setData(prev => [newRoom, ...prev]);
            createRoom(db, newRoom);
          }
        } catch (err) {
          console.log('Search failed:', err);
        }
      }
    }, 500);

    return () => clearTimeout(timer);
  }, [deferredQuery, backupData, user, db]);

  /* ================= ANIMATIONS ================= */

  const toggleSearch = open => {
    if (open) setShowSearch(true);

    Animated.parallel([
      Animated.timing(searchAnim, {
        toValue: open ? 1 : 0,
        duration: 200,
        useNativeDriver: false,
        easing: Easing.out(Easing.ease),
      }),
      Animated.timing(inputFadeAnim, {
        toValue: open ? 1 : 0,
        duration: 200,
        useNativeDriver: true,
      }),
    ]).start(() => {
      if (!open) {
        setShowSearch(false);
        setPhone('+0 ');
        setData(backupData);
        Keyboard.dismiss();
      } else {
        phoneRef.current?.focus();
      }
    });
  };

  const inputWidth = searchAnim.interpolate({
    inputRange: [0, 1],
    outputRange: ['0%', '85%'],
  });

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
              { width: inputWidth, borderColor: colors.White },
            ]}
          >
            <Animated.View style={{ opacity: inputFadeAnim, flex: 1 }}>
              <MaskInputText
                ref={phoneRef}
                style={[styles.input, { color: colors.White }]}
                placeholder="+0 000 000 0000"
                placeholderTextColor="rgba(255,255,255,0.6)"
                value={phone}
                onChangeText={masked => {
                  setPhone(masked);
                  setQuery(masked);
                }}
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
                keyboardType="phone-pad"
              />
            </Animated.View>
          </Animated.View>
        )}

        <TouchableOpacity
          onPress={() => toggleSearch(!showSearch)}
          style={styles.searchIconWrapper}
        >
          <Image
            source={showSearch ? images.Cross : images.Search}
            style={{ width: 20, height: 20, tintColor: colors.White }}
          />
        </TouchableOpacity>
      </View>

      <View style={styles.bottomView}>
        <FlatListComponent chatData={data} myId={user?._id ?? ''} />
      </View>
    </View>
  );
};

const useRTLStyles = isRTL =>
  useMemo(
    () =>
      StyleSheet.create({
        container: { flex: 1 },
        topView: {
          height: 110,
          borderBottomLeftRadius: 20,
          borderBottomRightRadius: 20,
          flexDirection: isRTL ? 'row-reverse' : 'row',
          alignItems: 'center',
          paddingHorizontal: 20,
          paddingTop: 30,
        },
        searchContainer: {
          height: 45,
          borderWidth: 1,
          borderRadius: 12,
          paddingHorizontal: 15,
          justifyContent: 'center',
        },
        input: { fontSize: 16, height: '100%' },
        searchIconWrapper: {
          padding: 10,
          marginLeft: 'auto',
        },
        bottomView: { flex: 1, paddingHorizontal: 10 },
      }),
    [isRTL],
  );

export default React.memo(ChatList);
