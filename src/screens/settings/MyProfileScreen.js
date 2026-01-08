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
  ActivityIndicator,
  Animated,
} from 'react-native';
import { useNavigation } from '@react-navigation/native';
import ImagePicker from 'react-native-image-crop-picker';
import Clipboard from '@react-native-clipboard/clipboard';
import Snackbar from 'react-native-snackbar';
import Icon from 'react-native-vector-icons/MaterialIcons';
import FontAwesomeIcon from 'react-native-vector-icons/FontAwesome';
import { useSelector, useDispatch } from 'react-redux';

import { Text, Button } from '@src/components';
import helper from '../../utils/helpers';
import useCustomTheme from '../../hooks/useCustomTheme';
import { API } from '../../services/Api';
import { storage, User_KEY } from '../../utils/storage';
import { setCredentials } from '../../redux/slices/authSlice';
import { FONTS } from '../../theme/GlobalStyle';
import { strings } from '../../constants';
import SmoothSheet from '../../components/sheets/BottomSheet';

const DEFAULT_PROFILE_IMAGE =
  'https://cdn-icons-png.flaticon.com/512/6858/6858504.png';

const MyProfileScreen = () => {
  const { colors } = useCustomTheme();
  const navigation = useNavigation();
  const dispatch = useDispatch();

  const { user } = useSelector(state => state.auth);

  /* -------------------- Animations -------------------- */
  const fadeAnim = useRef(new Animated.Value(0)).current;
  const slideAnim = useRef(new Animated.Value(50)).current;

  /* -------------------- Refs -------------------- */
  const firstNameRef = useRef(null);
  const lastNameRef = useRef(null);
  const phoneRef = useRef(null);
  const sheetRef = useRef(null);

  /* -------------------- State -------------------- */
  const [isLoading, setIsLoading] = useState(false);
  const [isUploading, setIsUploading] = useState(false);
  const [isEditing, setIsEditing] = useState(false);
  const [isSheetVisible, setSheetVisible] = useState(false);

  const [profileImage, setProfileImage] = useState(
    user?.profileImage || DEFAULT_PROFILE_IMAGE,
  );

  const [uploadedImage, setUploadedImage] = useState('');

  const [form, setForm] = useState({
    firstName: '',
    lastName: '',
    phone: '',
  });

  /* -------------------- Effects -------------------- */
  useEffect(() => {
    if (!user) return;

    setForm({
      firstName: user.firstName || '',
      lastName: user.lastName || '',
      phone: user.phoneNumber || '',
    });

    if (user.profileImage) {
      setProfileImage(user.profileImage);
    }

    Animated.parallel([
      Animated.timing(fadeAnim, {
        toValue: 1,
        duration: 500,
        useNativeDriver: true,
      }),
      Animated.timing(slideAnim, {
        toValue: 0,
        duration: 400,
        useNativeDriver: true,
      }),
    ]).start();
  }, [user, fadeAnim, slideAnim]);

  /* -------------------- Helpers -------------------- */
  const showMessage = useCallback(
    (message, type = 'info') => {
      const backgroundColor =
        type === 'error'
          ? colors.error || '#FF3B30'
          : type === 'success'
          ? colors.success || '#4CD964'
          : colors.Primary || '#007AFF';

      Snackbar.show({
        text: message,
        duration: Snackbar.LENGTH_SHORT,
        backgroundColor,
        textColor: '#FFFFFF',
        fontFamily: FONTS.regular,
      });
    },
    [colors],
  );

  /* -------------------- Handlers -------------------- */
  const handleInputChange = useCallback((field, value) => {
    setIsEditing(true);

    if (
      (field === 'firstName' || field === 'lastName') &&
      value.length === 1 &&
      !/^[A-Za-z]/.test(value)
    ) {
      return;
    }

    setForm(prev => ({ ...prev, [field]: value }));
  }, []);

  const handleUpdateData = useCallback(async () => {
    Keyboard.dismiss();

    if (!form.firstName.trim()) {
      showMessage('First Name is required', 'error');
      return;
    }

    if (!form.lastName.trim()) {
      showMessage('Last Name is required', 'error');
      return;
    }

    try {
      setIsLoading(true);

      const payload = {
        firstName: form.firstName,
        lastName: form.lastName,
        ...(uploadedImage && { profileImage: uploadedImage }),
      };

      const response = await API.updateUserProfile(payload);

      if (response?.data?.updatedUser) {
        storage.setItem(User_KEY, JSON.stringify(response.data.updatedUser));
        dispatch(setCredentials(response.data.updatedUser));
        setIsEditing(false);
        showMessage('Profile updated successfully!', 'success');
      }
    } catch (error) {
      showMessage(
        error?.response?.data?.message ||
          error?.message ||
          'Something went wrong!',
        'error',
      );
    } finally {
      setIsLoading(false);
    }
  }, [form, uploadedImage, dispatch, showMessage]);

  const handleUploadImage = async imageData => {
    try {
      setIsUploading(true);

      const uploadResult = await helper.uploadImageOnRNS3(
        {
          uri: imageData.uri,
          name: imageData.fileName,
          type: imageData.mimeType,
        },
        () => {},
        () => {},
      );

      if (uploadResult?.result) {
        setUploadedImage(uploadResult.result);
        showMessage('Profile picture uploaded successfully', 'success');
      }
    } catch {
      showMessage('Failed to upload image', 'error');
    } finally {
      setIsUploading(false);
    }
  };

  const handleImageResult = async image => {
    if (!image) return;
    setProfileImage(image.path);
    await handleUploadImage({
      uri: image.path,
      fileName: image.filename || 'profile.jpg',
      mimeType: image.mime,
    });
  };

  const handlePickImage = async () => {
    try {
      sheetRef.current?.close();
      const image = await ImagePicker.openPicker({
        cropping: true,
        cropperCircleOverlay: true,
        width: 500,
        height: 500,
        compressImageQuality: 0.8,
      });
      await handleImageResult(image);
    } catch {}
  };

  const handleCaptureImage = async () => {
    try {
      sheetRef.current?.close();
      const image = await ImagePicker.openCamera({
        cropping: true,
        cropperCircleOverlay: true,
        width: 500,
        height: 500,
        compressImageQuality: 0.8,
      });
      await handleImageResult(image);
    } catch {}
  };

  const handleCopyPhone = () => {
    Clipboard.setString(form.phone);
    showMessage('Phone number copied to clipboard', 'success');
  };

  /* -------------------- Render -------------------- */
  return (
    <View style={[styles.container, { backgroundColor: colors.Primary }]}>
      <StatusBar
        translucent
        backgroundColor="transparent"
        barStyle="light-content"
      />

      {(isLoading || isUploading) && (
        <View style={styles.loadingOverlay}>
          <ActivityIndicator size="large" color={colors.Primary} />
        </View>
      )}

      {/* Header */}
      <View style={styles.topView}>
        <TouchableOpacity onPress={navigation.goBack} style={styles.backButton}>
          <Icon name="arrow-back" size={28} color={colors.White} />
        </TouchableOpacity>
        <Text style={[FONTS.h22, { color: colors.White }]}>
          {strings.My_Profile}
        </Text>
        <View style={{ width: 44 }} />
      </View>

      {/* Content */}
      <Animated.View
        style={[
          styles.formContainer,
          {
            backgroundColor: colors.White,
            opacity: fadeAnim,
            transform: [{ translateY: slideAnim }],
          },
        ]}
      >
        <ScrollView showsVerticalScrollIndicator={false}>
          {/* Profile Image */}
          <View style={styles.imageSection}>
            <Image source={{ uri: profileImage }} style={styles.profileImage} />
            <TouchableOpacity
              style={[styles.cameraButton, { backgroundColor: colors.Primary }]}
              onPress={() => setSheetVisible(true)}
            >
              <Icon name="camera-alt" size={22} color={colors.White} />
            </TouchableOpacity>
          </View>

          {/* Inputs */}
          <View style={styles.formSection}>
            <TextInput
              ref={firstNameRef}
              value={form.firstName}
              onChangeText={v => handleInputChange('firstName', v)}
              style={styles.input}
              placeholder="First Name"
            />
            <TextInput
              ref={lastNameRef}
              value={form.lastName}
              onChangeText={v => handleInputChange('lastName', v)}
              style={styles.input}
              placeholder="Last Name"
            />
            <View style={styles.phoneContainer}>
              <TextInput
                value={form.phone}
                editable={false}
                style={styles.phoneInput}
              />
              <TouchableOpacity onPress={handleCopyPhone}>
                <Icon name="content-copy" size={20} color={colors.Primary} />
              </TouchableOpacity>
            </View>

            <Button
              title="Update Profile"
              onPress={handleUpdateData}
              disabled={!isEditing || isLoading}
            />
          </View>
        </ScrollView>
      </Animated.View>

      {/* Bottom Sheet */}
      <SmoothSheet
        ref={sheetRef}
        visible={isSheetVisible}
        onClose={() => setSheetVisible(false)}
        height={320}
      >
        <TouchableOpacity onPress={handleCaptureImage}>
          <Text>Take Photo</Text>
        </TouchableOpacity>
        <TouchableOpacity onPress={handlePickImage}>
          <Text>Choose from Gallery</Text>
        </TouchableOpacity>
      </SmoothSheet>
    </View>
  );
};

export default MyProfileScreen;
const styles = StyleSheet.create({
  container: {
    flex: 1,
  },

  /* ---------- Header ---------- */
  topView: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 20,
    paddingTop: 16,
    paddingBottom: 12,
  },
  backButton: {
    padding: 8,
    borderRadius: 20,
    backgroundColor: 'rgba(255,255,255,0.2)',
  },

  /* ---------- Form Container ---------- */
  formContainer: {
    flex: 1,
    marginTop: -20,
    borderTopLeftRadius: 30,
    borderTopRightRadius: 30,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: -4 },
    shadowOpacity: 0.1,
    shadowRadius: 12,
    elevation: 10,
  },

  /* ---------- Profile Image ---------- */
  imageSection: {
    alignItems: 'center',
    paddingTop: 30,
    paddingBottom: 20,
  },
  profileImage: {
    width: 140,
    height: 140,
    borderRadius: 70,
    borderWidth: 4,
    borderColor: '#FFFFFF',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.15,
    shadowRadius: 8,
    elevation: 6,
  },
  cameraButton: {
    position: 'absolute',
    bottom: 10,
    right: 10,
    width: 44,
    height: 44,
    borderRadius: 22,
    justifyContent: 'center',
    alignItems: 'center',
    shadowOffset: { width: 0, height: 3 },
    shadowOpacity: 0.3,
    shadowRadius: 6,
    elevation: 8,
  },

  /* ---------- Form ---------- */
  formSection: {
    paddingHorizontal: 24,
    paddingTop: 10,
  },
  input: {
    height: 56,
    marginBottom: 20,
    paddingHorizontal: 20,
    borderRadius: 16,
    fontSize: 16,
    fontFamily: FONTS.regular,
    borderWidth: 2,
    borderColor: '#E5E7EB',
    backgroundColor: '#F8F9FA',
  },

  /* ---------- Phone Field ---------- */
  phoneContainer: {
    height: 56,
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 20,
    borderRadius: 16,
    borderWidth: 2,
    borderColor: '#E5E7EB',
    backgroundColor: '#F8F9FA',
    marginBottom: 24,
  },
  phoneInput: {
    flex: 1,
    fontSize: 16,
    fontFamily: FONTS.regular,
  },

  /* ---------- Loader ---------- */
  loadingOverlay: {
    position: 'absolute',
    top: 0,
    left: 0,
    right: 0,
    bottom: 0,
    backgroundColor: 'rgba(0,0,0,0.4)',
    justifyContent: 'center',
    alignItems: 'center',
    zIndex: 1000,
  },
});
