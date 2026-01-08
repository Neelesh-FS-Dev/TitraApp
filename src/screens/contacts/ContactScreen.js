import React, {
  useCallback,
  useDeferredValue,
  useEffect,
  useRef,
  useState,
  useMemo,
} from 'react';
import {
  Animated,
  Easing,
  Image,
  StatusBar,
  StyleSheet,
  TextInput,
  TouchableOpacity,
  View,
} from 'react-native';
import { useNavigation, useFocusEffect } from '@react-navigation/native';

import { Text } from 'react-native';
import useCustomTheme from '../../hooks/useCustomTheme';
import { useAppSelector } from '../../redux/store/hooks';
import { getAllContacts, getDB } from '../../database/db';
import helper from '../../utils/helpers';
import { strings } from '../../constants';
import { images } from '../../assets/images/index';
import SectionListComponent from './components/SectionListComponent';

// Animation constants
const ANIMATION_DURATION = {
  FAST: 150,
  SLOW: 250,
  INPUT_FADE: 200,
};

const ContactScreen = () => {
  const navigation = useNavigation();
  const { colors } = useCustomTheme();
  const { allUsers } = useAppSelector(state => state.auth);
  const { theme } = useAppSelector(state => state.theme);

  // State
  const [showSearch, setShowSearch] = useState(false);
  const [inputVisible, setInputVisible] = useState(false);
  const [data, setData] = useState([]);
  const [backupData, setBackupData] = useState([]);
  const [searchQuery, setSearchQuery] = useState('');
  const [isLoading, setIsLoading] = useState(false);

  // Refs
  const searchAnim = useRef(new Animated.Value(0)).current;
  const inputFadeAnim = useRef(new Animated.Value(0)).current;
  const inputRef = useRef(null);

  // Optimized values
  const deferredQuery = useDeferredValue(searchQuery);
  const searchTextColor = theme === 'light' ? colors.White : colors.Black;
  const searchBorderColor = theme === 'light' ? colors.White : colors.Black;

  // Filter data based on search query
  const filteredData = useMemo(() => {
    if (!deferredQuery.trim()) return backupData;

    return backupData
      .map(section => {
        const filteredData = section.data.filter(item => {
          const fullName = `${item.firstName} ${item.lastName}`.toLowerCase();
          return fullName.includes(deferredQuery.toLowerCase());
        });

        return filteredData.length > 0
          ? { ...section, data: filteredData }
          : null;
      })
      .filter(section => section !== null);
  }, [deferredQuery, backupData]);

  // Update data when filteredData changes
  useEffect(() => {
    setData(filteredData);
  }, [filteredData]);

  // Search animations
  const openSearch = useCallback(() => {
    setShowSearch(true);
    setInputVisible(true);

    Animated.parallel([
      Animated.timing(searchAnim, {
        toValue: 1,
        duration: ANIMATION_DURATION.FAST,
        useNativeDriver: false,
        easing: Easing.out(Easing.ease),
      }),
      Animated.timing(inputFadeAnim, {
        toValue: 1,
        duration: ANIMATION_DURATION.FAST,
        useNativeDriver: true,
      }),
    ]).start(() => {
      inputRef.current?.focus();
    });
  }, []);

  const closeSearch = useCallback(() => {
    setSearchQuery('');

    Animated.parallel([
      Animated.timing(searchAnim, {
        toValue: 0,
        duration: ANIMATION_DURATION.SLOW,
        useNativeDriver: false,
        easing: Easing.in(Easing.ease),
      }),
      Animated.timing(inputFadeAnim, {
        toValue: 0,
        duration: ANIMATION_DURATION.INPUT_FADE,
        useNativeDriver: true,
      }),
    ]).start(() => {
      setInputVisible(false);
      setShowSearch(false);
    });
  }, []);

  // Fetch contacts
  const fetchContacts = useCallback(async () => {
    try {
      setIsLoading(true);
      const db = getDB();
      const fetchedContacts = await getAllContacts(db);
      const allContacts = await helper.groupContacts(fetchedContacts, allUsers);

      setBackupData(allContacts);
      setData(allContacts);
    } catch (error) {
      console.error('Error fetching contacts:', error);
    } finally {
      setIsLoading(false);
    }
  }, [allUsers]);

  // Focus effect for fetching data
  useFocusEffect(
    useCallback(() => {
      fetchContacts();
    }, [fetchContacts]),
  );

  // Animation interpolation
  const inputWidth = searchAnim.interpolate({
    inputRange: [0, 1],
    outputRange: ['0%', '83%'],
  });

  // Search toggle handler
  const handleSearchToggle = useCallback(() => {
    showSearch ? closeSearch() : openSearch();
  }, [showSearch, closeSearch, openSearch]);

  // Handle text change
  const handleTextChange = useCallback(text => {
    setSearchQuery(text);
  }, []);

  // Handle navigation to add contact
  const handleAddContact = useCallback(() => {
    navigation.navigate('ChatsTab', {
      screen: 'AddContact',
    });
  }, []);

  return (
    <View style={styles.container}>
      <StatusBar
        translucent
        backgroundColor="transparent"
        barStyle="light-content"
      />

      {/* Header with search */}
      <View style={[styles.topView, { backgroundColor: colors.Primary }]}>
        {/* Animated search input */}
        {showSearch && (
          <Animated.View
            style={[
              styles.searchContainer,
              {
                width: inputWidth,
                borderColor: searchBorderColor,
              },
            ]}
          >
            {inputVisible && (
              <Animated.View
                style={[styles.inputFade, { opacity: inputFadeAnim }]}
              >
                <TextInput
                  ref={inputRef}
                  style={[styles.input, { color: searchTextColor }]}
                  placeholder="Search..."
                  placeholderTextColor={searchTextColor}
                  cursorColor={searchTextColor}
                  selectionColor={searchTextColor}
                  value={searchQuery}
                  onChangeText={handleTextChange}
                  keyboardType="default"
                  returnKeyType="search"
                  autoCorrect={false}
                  autoCapitalize="words"
                  clearButtonMode="while-editing"
                />
              </Animated.View>
            )}
          </Animated.View>
        )}

        {/* Search toggle button */}
        <View style={styles.searchIconWrapper}>
          <TouchableOpacity
            hitSlop={styles.hitSlop}
            onPress={handleSearchToggle}
            activeOpacity={0.7}
          >
            {showSearch ? (
              <Image source={images.Cross} style={{ width: 16, height: 16 }} />
            ) : (
              <View style={styles.searchButton}>
                <Text style={styles.searchButtonText}>Tap to search</Text>
                <Image
                  source={images.Search}
                  style={{ width: 16, height: 16 }}
                />
              </View>
            )}
          </TouchableOpacity>
        </View>

        {/* Add contact button */}
        <TouchableOpacity
          style={styles.addIconWrapper}
          onPress={() => {
            navigation.navigate('AddContact');
          }}
          hitSlop={styles.hitSlop}
          activeOpacity={0.7}
        >
          <Image source={images.Add} style={{ width: 30, height: 30 }} />
        </TouchableOpacity>
      </View>

      {/* Contact list */}
      <View style={styles.bottomView}>
        <SectionListComponent
          isLoadingMore={false}
          sections={data}
          onAudioCall={() => {}}
          onVideoCall={() => {}}
          loadMoreContacts={() => {}}
          isLoading={isLoading}
          emptyMessage={searchQuery.trim() ? 'No contacts found' : undefined}
        />
      </View>
    </View>
  );
};

export default ContactScreen;

const styles = StyleSheet.create({
  container: {
    flex: 1,
  },
  topView: {
    height: 125,
    borderBottomLeftRadius: 15,
    borderBottomRightRadius: 15,
    flexDirection: 'row',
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
  },
  input: {
    fontSize: 16,
    height: 40,
    padding: 0,
  },
  searchIconWrapper: {
    flex: 1,
    alignItems: 'flex-end',
  },
  addIconWrapper: {
    marginLeft: 10,
    marginTop: 4,
  },
  searchButton: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: 18,
    borderWidth: 1,
    borderColor: '#E0E0E2',
  },
  searchButtonText: {
    fontSize: 14,
    color: '#FDFDFDFF',
    marginRight: 6,
    fontWeight: '500',
  },
  hitSlop: {
    top: 15,
    bottom: 15,
    right: 15,
    left: 15,
  },
});
