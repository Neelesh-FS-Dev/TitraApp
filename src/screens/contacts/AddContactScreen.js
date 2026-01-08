import React, { useEffect, useRef, useState, useCallback } from 'react';
import {
  View,
  TextInput,
  StatusBar,
  TouchableOpacity,
  KeyboardAvoidingView,
  Platform,
  StyleSheet,
  ScrollView,
  Keyboard,
  Image,
} from 'react-native';
import { useNavigation } from '@react-navigation/native';
import { useAppDispatch, useAppSelector } from '../../redux/store/hooks';
import useCustomTheme from '../../hooks/useCustomTheme';
import { useSnackbar } from '../../utils/SnackbarProvider';
import { getAllContacts, getDB, insertContact } from '../../database/db';
import { setContacts } from '../../redux/slices/contactSlice';
import { saveUsersData } from '../../redux/slices/authSlice';
import { API } from '../../services/Api';
import helper from '../../utils/helpers';
import { Contact_KEY, storage } from '../../utils/storage';
import { images } from '../../assets/images/index';
import { Button, MaskInputText, Text } from '../../components';
import { strings } from '../../constants';
import { FONTS } from '../../theme/GlobalStyle';

// Constants
const PHONE_MASK = [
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
];

const PHONE_REGEX = /^(\+0\s\d{3}\s\d{3}\s\d{4})$/;
const NAME_REGEX = /^[A-Za-z]/;

const AddContact = () => {
  const dispatch = useAppDispatch();
  const { colors } = useCustomTheme();
  const navigation = useNavigation();
  const { show } = useSnackbar();
  const { theme } = useAppSelector(state => state.theme);

  const [state, setState] = useState({
    firstName: '',
    lastName: '',
    phone: '+0 ',
  });

  const refs = {
    firstName: useRef(null),
    lastName: useRef(null),
    phone: useRef(null),
  };

  // Memoized fetch function
  const fetchUsersData = useCallback(async () => {
    try {
      const db = getDB();
      const fetchedContacts = await getAllContacts(db);
      dispatch(setContacts(fetchedContacts));

      const { data } = await API.getContactsData();
      dispatch(saveUsersData(data));
    } catch (error) {
      console.error('Error fetching users data:', error);
    }
  }, [dispatch]);

  // Navigation blur effect
  useEffect(() => {
    const unsubscribe = navigation.addListener('blur', fetchUsersData);
    return unsubscribe;
  }, [navigation, fetchUsersData]);

  const handleSelectionChange = useCallback(e => {
    const { start, end } = e.nativeEvent.selection;
    if (start < 3 || end < 3) {
      refs.phone.current?.setNativeProps({
        selection: { start: 3, end: 3 },
      });
    }
  }, []);

  const handleInputChange = useCallback((field, value) => {
    // Validate first character for name fields
    if (field !== 'phone' && value.length === 1 && !NAME_REGEX.test(value)) {
      return;
    }

    // Validate phone prefix
    if (field === 'phone' && !value.startsWith('+0 ')) {
      return;
    }

    setState(prev => ({ ...prev, [field]: value }));
  }, []);

  const validateForm = useCallback(() => {
    const { firstName, lastName, phone } = state;

    if (helper.isEmptyString(firstName)) {
      show('First Name is required');
      refs.firstName.current?.focus();
      return false;
    }

    if (helper.isEmptyString(lastName)) {
      show('Last Name is required');
      refs.lastName.current?.focus();
      return false;
    }

    if (!PHONE_REGEX.test(phone)) {
      show('Please enter a valid phone number');
      refs.phone.current?.focus();
      return false;
    }

    return true;
  }, [state, show]);

  const handleAddContact = useCallback(async () => {
    Keyboard.dismiss();

    if (!validateForm()) return;

    const { firstName, lastName, phone } = state;

    try {
      const db = getDB();
      const newContact = {
        firstName: firstName.trim(),
        lastName: lastName.trim(),
        phoneNumber: phone,
      };

      // Update storage
      const contactData = await storage.getItem(Contact_KEY);
      const existingContacts = contactData ? JSON.parse(contactData) : [];
      const updatedContacts = [...existingContacts, newContact];

      await storage.setItem(Contact_KEY, JSON.stringify(updatedContacts));
      await insertContact(db, newContact);

      show('Contact saved successfully!');
      navigation.goBack();
    } catch (error) {
      console.error('Error saving contact:', error);

      if (error.code === 6) {
        show('Contact already exists');
      } else {
        show('Failed to save contact');
      }
    }
  }, [state, navigation, show]);

  // Helper to get cursor color based on field value and theme
  const getCursorColor = useCallback(
    fieldValue => {
      if (fieldValue === '') {
        return colors.Placeholder;
      }
      return theme === 'light' ? colors.Black : colors.White;
    },
    [theme, colors],
  );

  // Submit editing handlers
  const submitHandlers = {
    firstName: () => refs.lastName.current?.focus(),
    lastName: () => refs.phone.current?.focus(),
    phone: handleAddContact,
  };

  const handleBackPress = useCallback(() => {
    navigation.goBack();
  }, [navigation]);

  return (
    <View style={[styles.container, { backgroundColor: colors.Primary }]}>
      <StatusBar
        translucent
        backgroundColor="transparent"
        barStyle="light-content"
      />

      {/* Header */}
      <View style={styles.topView}>
        <TouchableOpacity
          hitSlop={styles.hitSlop}
          style={styles.backButton}
          onPress={handleBackPress}
        >
          <Image source={images.Back} style={{ width: 20, height: 20 }} />
        </TouchableOpacity>

        <Text
          text={strings.New_Contact}
          textStyle={[
            FONTS.h22,
            styles.headerText,
            { color: theme === 'light' ? colors.White : colors.Black },
          ]}
        />
      </View>

      {/* Form */}
      <View style={[styles.formContainer, { backgroundColor: colors.White }]}>
        <KeyboardAvoidingView
          style={styles.flex}
          behavior={Platform.OS === 'ios' ? 'padding' : undefined}
        >
          <ScrollView
            contentContainerStyle={styles.scrollContent}
            keyboardShouldPersistTaps="handled"
            showsVerticalScrollIndicator={false}
          >
            {/* First Name Input */}
            <TextInput
              ref={refs.firstName}
              value={state.firstName}
              placeholder="First Name"
              placeholderTextColor={colors.placeholderA}
              cursorColor={getCursorColor(state.firstName)}
              selectionColor={getCursorColor(state.firstName)}
              onChangeText={value => handleInputChange('firstName', value)}
              onSubmitEditing={submitHandlers.firstName}
              style={styles.input}
              returnKeyType="next"
              autoCapitalize="words"
              maxLength={50}
            />

            {/* Last Name Input */}
            <TextInput
              ref={refs.lastName}
              value={state.lastName}
              placeholder="Last Name"
              placeholderTextColor={colors.placeholderA}
              cursorColor={getCursorColor(state.lastName)}
              selectionColor={getCursorColor(state.lastName)}
              onChangeText={value => handleInputChange('lastName', value)}
              onSubmitEditing={submitHandlers.lastName}
              style={styles.input}
              returnKeyType="next"
              autoCapitalize="words"
              maxLength={50}
            />

            {/* Phone Input */}
            <MaskInputText
              ref={refs.phone}
              style={styles.input}
              placeholder="Titra number"
              placeholderTextColor={colors.placeholderA}
              cursorColor={getCursorColor(state.phone)}
              selectionColor={getCursorColor(state.phone)}
              value={state.phone}
              mask={PHONE_MASK}
              onChangeText={masked => handleInputChange('phone', masked)}
              onSelectionChange={handleSelectionChange}
              keyboardType="phone-pad"
              onSubmitEditing={submitHandlers.phone}
              returnKeyType="done"
              maxLength={16}
            />

            {/* Save Button */}
            <View style={styles.buttonContainer}>
              <Button
                isDisabled={false}
                text={strings.Save}
                onPress={handleAddContact}
              />
            </View>
          </ScrollView>
        </KeyboardAvoidingView>
      </View>
    </View>
  );
};

export default AddContact;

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
    paddingHorizontal: 16,
    paddingTop: 40,
  },
  backButton: {
    padding: 8,
  },
  hitSlop: {
    top: 20,
    bottom: 20,
    left: 20,
    right: 20,
  },
  headerText: {
    marginLeft: 5,
  },
  formContainer: {
    flex: 1,
    borderTopLeftRadius: 20,
    borderTopRightRadius: 20,
    paddingTop: 30,
    paddingHorizontal: 20,
    paddingBottom: 30,
    marginTop: 10,
  },
  scrollContent: {
    flexGrow: 1,
  },
  input: {
    height: 52,
    backgroundColor: '#F0F1F5',
    paddingHorizontal: 16,
    borderRadius: 12,
    color: 'black',
    marginBottom: 20,
    fontSize: 16,
  },
  buttonContainer: {
    marginTop: 10,
  },
  flex: {
    flex: 1,
  },
});
