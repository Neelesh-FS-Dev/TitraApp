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

// CUSTOM HOOKS & SERVICES
import useCustomTheme from '../../hooks/useCustomTheme';
import { useAppSelector } from '../../redux/store/hooks';
import { useSocket } from '../../context/SocketContext'; // ✅ ADDED

// DATABASE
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

// COMPONENTS
import FlatListComponent from './components/FlatListComponent';

const ChatList = () => {
  const { isRTL } = useIsRTL();
  const { colors } = useCustomTheme();
  const { lastMessage } = useSocket(); // ✅ ADDED
  const { user } = useAppSelector(state => state.auth);
  const { contacts } = useAppSelector(state => state.contact);
  const { theme } = useAppSelector(state => state.theme);

  // STATE
  const [data, setData] = useState([]);
  const [backupData, setBackupData] = useState([]);
  const [showSearch, setShowSearch] = useState(false);
  const [phone, setPhone] = useState('+0 ');
  const [query, setQuery] = useState('');

  // REFS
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
        getAllRooms(),
        readMessages(),
      ]);

      if (rooms?.length > 0) {
        const processed = helper.groupRoomData(
          contacts,
          rooms,
          messages,
          user?._id,
        );

        const validRooms = processed.filter(
          item => item?.roomId && !item.__isPreview,
        );

        dataRef.current = validRooms;
        setData(validRooms);
        setBackupData(validRooms);
      }
    } catch (error) {
      console.error('[DB ERROR] Failed to fetch rooms:', error);
    }
  }, [contacts, user?._id]);

  /* ================= SOCKET LISTENERS ================= */
  useEffect(() => {
    if (!lastMessage) return;

    // Refresh rooms when new message arrives
    if (lastMessage.type === 'receiveMessage') {
      fetchAllRooms();
    }
  }, [lastMessage, fetchAllRooms]);

  useFocusEffect(
    useCallback(() => {
      fetchAllRooms();
    }, [fetchAllRooms]),
  );

  /* ================= SEARCH LOGIC ================= */
  useEffect(() => {
    if (deferredQuery.length <= 5) return;

    const timer = setTimeout(async () => {
      console.log('🔍 SEARCH QUERY:', deferredQuery);
      console.log('📦 BACKUP DATA:', backupData);

      const matched = backupData.filter(item =>
        item?.titra_no?.includes(deferredQuery),
      );

      console.log('✅ MATCHED LOCAL ROOMS:', matched);

      if (matched.length > 0) {
        setData(matched);
      } else {
        try {
          const { data: userData } = await API.searchUserInDb({
            phoneNumber: deferredQuery,
          });

          console.log('🌐 API USER DATA:', userData);

          if (userData) {
            const roomId = `${user?._id}_${userData._id}`;

            // Check if room already exists
            const existingRoom = backupData.find(r => r?.roomId === roomId);

            if (existingRoom) {
              setData([existingRoom]);
              return;
            }

            // Preview room (not created in DB yet)
            const previewRoom = {
              roomId,
              my_Id: user?._id,
              friend_id: userData._id,
              my_name: `${user?.firstName} ${user?.lastName}`,
              friend_name: `${userData.firstName} ${userData.lastName}`,
              picture: userData.profileImage,
              titra_no: userData.phoneNumber,
              unreadCount: 0,
              lastMessage: '',
              date: '',
              msgStatus: 'delivered',
              senderId: '',
              msgType: 'text',
              fileName: '',
              total: '',
              __isPreview: true,
            };

            setData([previewRoom]);
          }
        } catch (err) {
          console.log('❌ Search failed:', err);
        }
      }
    }, 500);

    return () => clearTimeout(timer);
  }, [deferredQuery, backupData, user]);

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
