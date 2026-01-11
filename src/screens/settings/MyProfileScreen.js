import React, { useEffect, useRef, useState } from 'react';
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
import { launchImageLibrary, launchCamera } from 'react-native-image-picker';
import { useNavigation } from '@react-navigation/native';

import Clipboard from '@react-native-clipboard/clipboard';
import useCustomTheme from '../../hooks/useCustomTheme';
import { useSnackbar } from '../../utils/SnackbarProvider';
import { useAppDispatch, useAppSelector } from '../../redux/store/hooks';
import helper from '../../utils/helpers';
import { API } from '../../services/Api';
import { storage, User_KEY } from '../../utils/storage';
import { setCredentials } from '../../redux/slices/authSlice';
import { Button, LoadingPage, Text } from '../../components';
import { images } from '../../assets/images';
import { strings } from '../../constants';
import { FONTS } from '../../theme/GlobalStyle';
import FastImage from 'react-native-fast-image';
import SmoothSheet from '../../components/sheets/BottomSheet';

const MyProfileScreen = () => {
  const { colors } = useCustomTheme();
  const navigation = useNavigation();
  const { show } = useSnackbar();
  const [isLoading, setIsLoading] = useState(false);
  const { theme } = useAppSelector(state => state.theme);
  const { user } = useAppSelector(state => state.auth);
  const dispatch = useAppDispatch();
  const [isSheetVisible, setSheetVisible] = useState(false);
  const sheetRef = useRef(null);

  const [state, setState] = useState({
    firstName: '',
    lastName: '',
    phone: '',
  });
  const [profileImage, setProfileImage] = useState(
    user?.profileImage ??
      'https://cdn-icons-png.flaticon.com/512/6858/6858504.png',
  );
  const [uploadedImage, setUploadedImage] = useState('');

  const firstNameRef = useRef(null);
  const lastNameRef = useRef(null);
  const phoneRef = useRef(null);

  useEffect(() => {
    if (user) {
      setState({
        firstName: user.firstName ?? '',
        lastName: user.lastName ?? '',
        phone: user.phoneNumber ?? '',
      });
    }
  }, [user]);

  const handleInputChange = (field, value) => {
    if (value.length === 1 && !/^[A-Za-z]/.test(value)) {
      return;
    }
    setState(prevState => ({ ...prevState, [field]: value }));
  };

  const handleUpdateData = async () => {
    Keyboard.dismiss();
    const { firstName, lastName } = state;

    if (helper.isEmptyString(firstName)) return show('First Name is required');
    if (helper.isEmptyString(lastName)) return show('Last Name is required');

    try {
      setIsLoading(true);
      const payload = {
        firstName,
        lastName,
        ...(uploadedImage && { profileImage: uploadedImage }),
      };
      const { data } = await API.updateUserProfile(payload);
      storage.setItem(User_KEY, JSON.stringify(data?.updatedUser));
      dispatch(setCredentials(data?.updatedUser));
      show('Updated successfully!');
    } catch (error) {
      const msg =
        error?.response?.data?.message ||
        error?.message ||
        'Something went wrong!';
      show(msg);
    } finally {
      setIsLoading(false);
    }
  };

  const handlePickImage = async () => {
    const options = {
      mediaType: 'photo',
      includeBase64: false,
      maxHeight: 2000,
      maxWidth: 2000,
      quality: 1,
    };

    launchImageLibrary(options, response => {
      sheetRef.current?.close();
      if (response.didCancel) {
        console.log('User cancelled image picker');
      } else if (response.error) {
        show('Permission to access media library is required!');
      } else if (response.assets && response.assets.length > 0) {
        const asset = response.assets[0];
        setProfileImage(asset.uri);
        handleUploadImage({
          uri: asset.uri,
          fileName: asset.fileName ?? 'A.png',
          mimeType: asset.type ?? 'image/jpeg',
        });
      }
    });
  };

  const handleCaptureImage = async () => {
    const options = {
      mediaType: 'photo',
      includeBase64: false,
      maxHeight: 2000,
      maxWidth: 2000,
      quality: 1,
    };

    launchCamera(options, response => {
      sheetRef.current?.close();
      if (response.didCancel) {
        console.log('User cancelled camera');
      } else if (response.error) {
        show('Permission to access Camera is required!');
      } else if (response.assets && response.assets.length > 0) {
        const asset = response.assets[0];
        setProfileImage(asset.uri);
        handleUploadImage({
          uri: asset.uri,
          fileName: asset.fileName ?? 'A.png',
          mimeType: asset.type ?? 'image/jpeg',
        });
      }
    });
  };

  const handleUploadImage = async imageData => {
    try {
      const { result } = await helper.uploadImageOnRNS3(
        {
          uri:
            Platform.OS === 'ios'
              ? imageData.uri.replace('file://', '')
              : imageData.uri,
          name: imageData.fileName,
          type: imageData.mimeType,
        },
        () => {},
        () => {},
      );
      console.log('result', result);
      setUploadedImage(result);
    } catch (error) {
      const msg =
        error?.response?.data?.message ||
        error?.message ||
        'Something went wrong!';
      show(msg);
    } finally {
      setIsLoading(false);
    }
  };

  const handleCopy = async () => {
    Clipboard.setString(state.phone);
    show('Copied Success!');
  };

  return (
    <View style={[styles.container, { backgroundColor: colors.Primary }]}>
      <StatusBar
        translucent
        backgroundColor="transparent"
        barStyle="light-content"
      />
      <LoadingPage visible={isLoading} />
      <View style={styles.topView}>
        <TouchableOpacity
          style={styles.backButton}
          onPress={() => navigation.goBack()}
        >
          <Image
            source={images.Back}
            style={{ width: 16, height: 16 }}
            resizeMode="contain"
          />{' '}
        </TouchableOpacity>
        <Text
          text={strings.My_Profile}
          textStyle={[
            FONTS.h22,
            styles.headerText,
            { color: theme === 'light' ? colors.White : colors.Black },
          ]}
        />
      </View>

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
            <View style={styles.imageWrapper}>
              <FastImage uri={profileImage} style={styles.profileImage} />
              <TouchableOpacity
                style={styles.cameraButton}
                onPress={() => setSheetVisible(true)}
              >
                <images.Camera width={40} height={40} />
              </TouchableOpacity>
            </View>

            <TextInput
              ref={firstNameRef}
              value={state.firstName}
              placeholder="First Name"
              placeholderTextColor={colors.placeholderA}
              cursorColor={
                state.firstName === '' ? colors.Placeholder : colors.Black
              }
              selectionColor={
                state.firstName === '' ? colors.Placeholder : colors.Black
              }
              onChangeText={value => handleInputChange('firstName', value)}
              onSubmitEditing={() => lastNameRef.current?.focus()}
              style={styles.input}
              returnKeyType="next"
            />

            <TextInput
              ref={lastNameRef}
              value={state.lastName}
              placeholder="Last Name"
              placeholderTextColor={colors.placeholderA}
              cursorColor={
                state.lastName === '' ? colors.Placeholder : colors.Black
              }
              selectionColor={
                state.lastName === '' ? colors.Placeholder : colors.Black
              }
              onChangeText={value => handleInputChange('lastName', value)}
              onSubmitEditing={() => phoneRef.current?.focus()}
              style={styles.input}
              returnKeyType="next"
            />

            <View style={styles.titraContainer}>
              <TextInput
                editable={false}
                ref={phoneRef}
                style={styles.titraInput}
                placeholder="Titra number"
                placeholderTextColor={colors.placeholderA}
                cursorColor={
                  state.phone === '' ? colors.placeholderA : colors.Black
                }
                selectionColor={
                  state.phone === '' ? colors.placeholderA : colors.Black
                }
                value={state.phone}
              />
              <TouchableOpacity style={styles.backButton} onPress={handleCopy}>
                <images.ClipBoard width={20} height={20} />
              </TouchableOpacity>
            </View>

            <View style={styles.buttonContainer}>
              <Button
                isDisabled={false}
                text={strings.Update}
                onPress={handleUpdateData}
              />
            </View>
          </ScrollView>
        </KeyboardAvoidingView>
      </View>

      <SmoothSheet
        ref={sheetRef}
        isVisible={isSheetVisible}
        onClose={() => setSheetVisible(false)}
        snapPoint={0.34}
        borderTopLeftRadius={25}
        borderTopRightRadius={25}
        paddingHorizontal={20}
        backgroundColor={colors.Primary}
      >
        <View style={styles.sheet}>
          <TouchableOpacity
            style={[styles.option, { backgroundColor: colors.White }]}
            onPress={handleCaptureImage}
          >
            {/* <MaterialIcons name='photo-camera' size={28} color={colors.Primary} /> */}
            <Text
              text="Camera"
              textStyle={[styles.optionText, { color: colors.Primary }]}
            />
          </TouchableOpacity>

          <View
            style={[styles.divider, { backgroundColor: `${colors.White}33` }]}
          />

          <TouchableOpacity
            style={[styles.option, { backgroundColor: colors.White }]}
            onPress={handlePickImage}
          >
            {/* <FontAwesome name='image' size={28} color={colors.Primary} /> */}
            <Text
              text="Gallery"
              textStyle={[styles.optionText, { color: colors.Primary }]}
            />
          </TouchableOpacity>

          <View style={styles.spacer} />

          <TouchableOpacity
            style={[styles.cancelButton, { backgroundColor: colors.White }]}
            onPress={() => sheetRef.current?.close()}
          >
            <Text
              text="Cancel"
              textStyle={[styles.cancelText, { color: colors.Primary }]}
            />
          </TouchableOpacity>
        </View>
      </SmoothSheet>
    </View>
  );
};

export default MyProfileScreen;

const styles = StyleSheet.create({
  container: { flex: 1 },
  topView: {
    height: 125,
    borderBottomLeftRadius: 15,
    borderBottomRightRadius: 15,
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 16,
    paddingTop: 40,
  },
  backButton: { padding: 8 },
  headerText: { marginLeft: 5 },
  formContainer: {
    flex: 1,
    borderTopLeftRadius: 20,
    borderTopRightRadius: 20,
    paddingTop: 30,
    paddingHorizontal: 20,
    paddingBottom: 30,
    marginTop: 10,
  },
  scrollContent: { flexGrow: 1 },
  input: {
    height: 52,
    backgroundColor: '#F0F1F5',
    paddingHorizontal: 16,
    borderRadius: 12,
    color: 'black',
    marginBottom: 20,
  },
  titraContainer: {
    height: 52,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingRight: 16,
    backgroundColor: '#F0F1F5',
    borderRadius: 12,
    marginBottom: 20,
  },
  titraInput: {
    height: 52,
    paddingHorizontal: 16,
    color: 'black',
    width: '88%',
  },
  buttonContainer: { marginTop: 10 },
  flex: { flex: 1 },
  imageWrapper: {
    alignItems: 'center',
    marginBottom: 30,
    height: 100,
    width: 100,
    alignSelf: 'center',
  },
  profileImage: {
    width: 100,
    height: 100,
    borderRadius: 50,
    resizeMode: 'cover',
    overflow: 'hidden',
    justifyContent: 'flex-end',
    alignItems: 'flex-end',
  },
  cameraButton: {
    position: 'absolute',
    bottom: -10,
    right: -10,
    backgroundColor: 'transparent',
    padding: 5,
    borderRadius: 15,
    zIndex: 999,
  },
  sheet: { paddingTop: 10 },
  option: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'flex-start',
    paddingVertical: 14,
    paddingHorizontal: 10,
    borderRadius: 4,
  },
  optionText: {
    fontSize: 22,
    marginLeft: 15,
    fontWeight: 'bold',
  },
  divider: {
    height: 1,
    marginVertical: 5,
  },
  spacer: {
    height: 20,
  },
  cancelButton: {
    alignItems: 'center',
    paddingVertical: 14,
    borderRadius: 4,
  },
  cancelText: {
    fontSize: 22,
    fontWeight: 'bold',
  },
});
