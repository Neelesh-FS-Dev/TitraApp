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
  Text,
  Modal,
  Platform,
} from 'react-native';
import useIsRTL from '../../hooks/useIsRTL';
import useCustomTheme from '../../hooks/useCustomTheme';
import { useAppSelector } from '../../redux/store/hooks';
import { clearCallTable, getDB, readCalls } from '../../database/db';
import { useFocusEffect } from '@react-navigation/native';
import helper from '../../utils/helpers';
import { strings } from '../../constants';
import { images } from '../../assets/images';
import { Image } from 'react-native-svg';
import FlatListComponent from './components/FlatListComponent';

const ChatList = () => {
  const { isRTL, t } = useIsRTL();
  const { colors } = useCustomTheme();
  const [showSearch, setShowSearch] = useState(false);
  const [inputVisible, setInputVisible] = useState(false);
  const searchAnim = useRef(new Animated.Value(0)).current;
  const inputFadeAnim = useRef(new Animated.Value(0)).current;
  const [data, setData] = useState([]);
  const [dataBackup, setDataBackup] = useState([]);
  const inputRef = useRef(null);
  const [phone, setPhone] = useState('');
  const [query, setQuery] = useState('');
  const defferedQuery = useDeferredValue(query);
  const [refreshing, setRefreshing] = useState(false);
  const [loadingMore, setLoadingMore] = useState(false);
  const [sortOption, setSortOption] = useState('recent');
  const [isSortModalVisible, setSortModalVisible] = useState(false);
  const { theme } = useAppSelector(state => state.theme);
  const styles = useRTLStyles(isRTL, colors);
  const { contacts } = useAppSelector(state => state.contact);
  const db = getDB();

  useEffect(() => {
    const queryLower = defferedQuery.toLowerCase();
    const normalize = str => str?.replace(/\D/g, '');

    const nameMatched = dataBackup.filter(item =>
      item?.sender_name?.toLowerCase()?.includes(queryLower),
    );

    if (nameMatched.length > 0) {
      setData(nameMatched);
    } else {
      const phoneMatched = dataBackup.filter(item =>
        normalize(item?.titra_no)?.includes(normalize(defferedQuery)),
      );
      setData(phoneMatched);
    }
  }, [defferedQuery, dataBackup]);

  // Read All Calls From Local Database
  useFocusEffect(
    useCallback(() => {
      fetchAllCalls();
    }, [contacts]),
  );

  const fetchAllCalls = async () => {
    const fetchedAllCalls = await readCalls(db);
    const allCalls = await helper.groupCallData(fetchedAllCalls, contacts);
    setData(allCalls);
    setDataBackup(allCalls);
  };

  const onRefresh = () => {
    setRefreshing(true);
    setTimeout(() => {
      setData(dataBackup);
      setRefreshing(false);
      setLoadingMore(false);
    }, 1500);
  };

  const loadMore = () => {};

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
      inputRef.current?.focus();
    });
  };

  const closeSearch = () => {
    setPhone('');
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
      setData(dataBackup);
    });
  };

  const inputWidth = searchAnim.interpolate({
    inputRange: [0, 1],
    outputRange: ['0%', '83%'],
  });

  const parseDateTime = (date, time) => {
    const [month, day] = date.split(' ');
    const year = new Date().getFullYear();
    const [hourMinute, period] = time.split(' ');
    let [hour, minute] = hourMinute.split(':').map(Number);
    if (period === 'PM' && hour !== 12) hour += 12;
    if (period === 'AM' && hour === 12) hour = 0;
    const monthIndex = [
      'Jan',
      'Feb',
      'Mar',
      'Apr',
      'May',
      'Jun',
      'Jul',
      'Aug',
      'Sep',
      'Oct',
      'Nov',
      'Dec',
    ].indexOf(month);
    return new Date(year, monthIndex, parseInt(day), hour, minute);
  };

  const sortedCallData = sortOption => {
    switch (sortOption) {
      case 'recent':
        setData(
          dataBackup.sort(
            (a, b) =>
              parseDateTime(b.date, b.time).getTime() -
              parseDateTime(a.date, a.time).getTime(),
          ),
        );
        break;
      case 'oldest':
        setData(
          dataBackup.sort(
            (a, b) =>
              parseDateTime(a.date, a.time).getTime() -
              parseDateTime(b.date, b.time).getTime(),
          ),
        );
        break;
      case 'missed':
        setData(
          dataBackup
            .filter(call => call.type === 'missed')
            .sort(
              (a, b) =>
                parseDateTime(b.date, b.time).getTime() -
                parseDateTime(a.date, a.time).getTime(),
            ),
        );
        break;
      case 'incoming':
        setData(
          dataBackup
            .filter(call => call.type === 'incoming')
            .sort(
              (a, b) =>
                parseDateTime(b.date, b.time).getTime() -
                parseDateTime(a.date, a.time).getTime(),
            ),
        );
        break;
      case 'outgoing':
        setData(
          dataBackup
            .filter(call => call.type === 'outgoing')
            .sort(
              (a, b) =>
                parseDateTime(b.date, b.time).getTime() -
                parseDateTime(a.date, a.time).getTime(),
            ),
        );
        break;
      case 'name':
        setData(dataBackup.sort((a, b) => a.name.localeCompare(b.name)));
        break;
      default:
        setData(
          dataBackup.sort(
            (a, b) =>
              parseDateTime(b.date, b.time).getTime() -
              parseDateTime(a.date, a.time).getTime(),
          ),
        );
    }
  };

  const handleSortSelect = option => {
    setSortOption(option);
    sortedCallData(option);
    setSortModalVisible(false);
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
                <TextInput
                  ref={inputRef}
                  style={[
                    styles.input,
                    { color: theme == 'light' ? colors.White : colors.Black },
                  ]}
                  placeholder={t(strings.Search)}
                  placeholderTextColor={
                    theme == 'light' ? colors.White : colors.Black
                  }
                  cursorColor={theme == 'light' ? colors.White : colors.Black}
                  selectionColor={
                    theme == 'light' ? colors.White : colors.Black
                  }
                  value={phone}
                  onChangeText={masked => {
                    setPhone(masked);
                    setQuery(masked);
                  }}
                  keyboardType="default"
                />
              </Animated.View>
            )}
          </Animated.View>
        )}

        {isRTL ? (
          <View style={styles.searchIconWrapper}>
            <TouchableOpacity onPress={() => setSortModalVisible(true)}>
              <Text style={styles.menuIcon}>≡</Text>
            </TouchableOpacity>
            <TouchableOpacity
              hitSlop={{ top: 5, bottom: 5, right: 5, left: 5 }}
              onPress={showSearch ? closeSearch : openSearch}
            >
              {showSearch ? (
                <Image
                  source={images.Cross}
                  style={{ width: 16, height: 16 }}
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
                  />
                </View>
              )}
            </TouchableOpacity>
          </View>
        ) : (
          <View style={styles.searchIconWrapper}>
            <TouchableOpacity
              hitSlop={{ top: 25, bottom: 25, right: 25, left: 25 }}
              onPress={showSearch ? closeSearch : openSearch}
            >
              {showSearch ? (
                <Image
                  source={images.Cross}
                  style={{ width: 16, height: 16 }}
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
                  />{' '}
                </View>
              )}
            </TouchableOpacity>
            <TouchableOpacity
              onPress={async () => {
                await clearCallTable(db);
              }}
            >
              <Text style={styles.menuIcon}>≡</Text>
            </TouchableOpacity>
          </View>
        )}
      </View>

      <View style={styles.bottomView}>
        <FlatListComponent
          chatData={data}
          refreshing={refreshing}
          onRefresh={onRefresh}
          loadingMore={loadingMore}
          onEndReached={loadMore}
        />
      </View>

      <Modal
        visible={isSortModalVisible}
        transparent={true}
        animationType="fade"
        onRequestClose={() => setSortModalVisible(false)}
      >
        <TouchableOpacity
          style={styles.modalOverlay}
          activeOpacity={1}
          onPress={() => setSortModalVisible(false)}
        >
          <View style={styles.sortModal}>
            <TouchableOpacity onPress={() => handleSortSelect('recent')}>
              <Text
                style={[
                  styles.sortOption,
                  sortOption === 'recent' && styles.sortOptionSelected,
                ]}
              >
                Most Recent
              </Text>
            </TouchableOpacity>
            <TouchableOpacity onPress={() => handleSortSelect('oldest')}>
              <Text
                style={[
                  styles.sortOption,
                  sortOption === 'oldest' && styles.sortOptionSelected,
                ]}
              >
                Oldest
              </Text>
            </TouchableOpacity>
            <TouchableOpacity onPress={() => handleSortSelect('missed')}>
              <Text
                style={[
                  styles.sortOption,
                  sortOption === 'missed' && styles.sortOptionSelected,
                ]}
              >
                Missed Calls
              </Text>
            </TouchableOpacity>
            <TouchableOpacity onPress={() => handleSortSelect('incoming')}>
              <Text
                style={[
                  styles.sortOption,
                  sortOption === 'incoming' && styles.sortOptionSelected,
                ]}
              >
                Incoming Calls
              </Text>
            </TouchableOpacity>
            <TouchableOpacity onPress={() => handleSortSelect('outgoing')}>
              <Text
                style={[
                  styles.sortOption,
                  sortOption === 'outgoing' && styles.sortOptionSelected,
                ]}
              >
                Outgoing Calls
              </Text>
            </TouchableOpacity>
            <TouchableOpacity onPress={() => handleSortSelect('name')}>
              <Text
                style={[
                  styles.sortOption,
                  sortOption === 'name' && styles.sortOptionSelected,
                ]}
              >
                Name (A-Z)
              </Text>
            </TouchableOpacity>
          </View>
        </TouchableOpacity>
      </Modal>
    </View>
  );
};

const useRTLStyles = (isRTL, colors) => {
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
        },
        searchIconWrapper: {
          flex: 1,
          alignItems: 'center',
          flexDirection: 'row',
          justifyContent: isRTL ? 'flex-start' : 'flex-end',
        },
        modalOverlay: {
          flex: 1,
          backgroundColor: 'rgba(0, 0, 0, 0.5)',
          justifyContent: 'flex-start',
          alignItems: isRTL ? 'flex-start' : 'flex-end',
          paddingTop: Platform.OS == 'ios' ? 70 : 20,
          paddingRight: isRTL ? 0 : 46,
          paddingLeft: isRTL ? 46 : 0,
        },
        sortModal: {
          backgroundColor: colors.White,
          borderRadius: 8,
          paddingVertical: 8,
          width: 200,
          elevation: 5,
          shadowColor: colors.Black,
          shadowOffset: { width: 0, height: 2 },
          shadowOpacity: 0.3,
          shadowRadius: 3,
        },
        sortOption: {
          fontSize: 16,
          paddingVertical: 12,
          paddingHorizontal: 16,
          color: colors.Black,
        },
        sortOptionSelected: {
          backgroundColor: '#E5F6F2',
          color: '#00C4B4',
          fontWeight: 'bold',
        },
        menuIcon: {
          fontSize: 34,
          color: '#FFF',
          marginLeft: isRTL ? 0 : 15,
          marginBottom: 5,
          marginRight: isRTL ? 15 : 0,
        },
      }),
    [isRTL],
  );
};

export default React.memo(ChatList);
