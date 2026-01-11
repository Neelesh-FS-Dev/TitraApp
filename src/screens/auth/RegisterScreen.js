import { useNavigation } from '@react-navigation/native';
import { useRef, useState } from 'react';
import { useAppDispatch } from '../../redux/store/hooks';
import useCustomTheme from '../../hooks/useCustomTheme';
import { useSnackbar } from '../../utils/SnackbarProvider';
import helper from '../../utils/helpers';
import { requestPermissionAndGetToken } from '../../fcm/Notifications';
import {
  Image,
  ImageBackground,
  Platform,
  StyleSheet,
  TouchableOpacity,
  View,
} from 'react-native';
import { API } from '../../services/Api';
import { storage, Token_KEY, User_KEY } from '../../utils/storage';
import { setCredentials } from '../../redux/slices/authSlice';
import socketServices from '../../services/socketService';
import { strings } from '../../constants';
import {
  AlreadyHaveAccount,
  Button,
  InputPassword,
  LoadingPage,
  MaskInputText,
  TermsAndConditions,
  Text,
} from '../../components';
import { KeyboardAwareScrollView } from 'react-native-keyboard-controller';
import { images } from '../../assets/images';
import { FONTS } from '../../theme/GlobalStyle';

const RegisterScreen = () => {
  const navigation = useNavigation();
  const [confirmPassword, setConfirmPassword] = useState('');
  const [password, setPassword] = useState('');
  const [isAccepted, setIsAccepted] = useState(false);
  const confirmPasswordRef = useRef(null);
  const [phone, setPhone] = useState('+0 ');
  const passwordRef = useRef(null);
  const [isLoading, setIsLoading] = useState(false);
  const dispatch = useAppDispatch();

  const { colors } = useCustomTheme();
  const { show } = useSnackbar();

  const handleRegisterUser = async () => {
    if (helper.isEmptyString(phone)) {
      show('Phone Number is Required');
    } else if (phone.length !== 15) {
      show('Valid Phone Number is Required');
    } else if (!helper.isValidPassword(password)) {
      show(
        'Password must be at least 8 characters & include an uppercase, lowercase, digit, and special character.',
      );
    } else {
      try {
        const fcmToken = await requestPermissionAndGetToken();
        setIsLoading(true);
        const payload = {
          phoneNumber: phone,
          password: password,
          fcmToken: fcmToken,
          voipToken: '',
          platform: Platform.OS,
        };
        const { data } = await API.registerUser(payload);
        const { token, user } = data;
        storage.setItem(Token_KEY, token);
        storage.setItem(User_KEY, JSON.stringify(user));
        dispatch(setCredentials(user));
        socketServices.emit('register', {
          userId: user?._id,
          fcmToken,
          existingUser: user,
        });
        navigation.reset({
          index: 0,
          routes: [{ name: strings.BottomTab }],
        });
      } catch (error) {
        const msg =
          error?.response?.data?.message ||
          error?.message ||
          'Something went wrong!';
        show(msg);
      } finally {
        setIsLoading(false);
      }
    }
  };

  const handleGenerateNumberForMe = async () => {
    try {
      setIsLoading(true);
      const { data } = await API.generateNumber();
      setPhone(data?.number);
      show(data?.message);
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

  return (
    <View style={styles.container}>
      <LoadingPage visible={isLoading} />
      <KeyboardAwareScrollView
        keyboardShouldPersistTaps="handled"
        enableOnAndroid
        extraScrollHeight={Platform.OS === 'ios' ? 0 : 5}
        contentContainerStyle={styles.contentContainerStyle}
      >
        <ImageBackground
          source={images.RegisterBackground}
          style={styles.loginBackground}
        >
          <View style={styles.content}>
            <View style={styles.flex} />
            <View style={styles.inputContainer}>
              <View style={styles.inputView}>
                <MaskInputText
                  value={phone}
                  setValue={setPhone}
                  onSubmit={() => {}}
                  icon={
                    <Image
                      source={images.Phone}
                      style={{ width: 20, height: 20 }}
                      resizeMode="contain"
                    />
                  }
                />
                <TouchableOpacity
                  hitSlop={styles.hitSlop}
                  onPress={handleGenerateNumberForMe}
                >
                  <Text
                    text={strings.generate_Number}
                    textStyle={StyleSheet.flatten([
                      FONTS.h12,
                      { color: colors.Primary },
                    ])}
                  />
                </TouchableOpacity>

                <InputPassword
                  value={password}
                  reference={passwordRef}
                  onChangeText={setPassword}
                  onSubmit={() => confirmPasswordRef?.current?.focus()}
                  placeholder="Enter your password"
                  leftIcon={
                    <Image
                      source={images.Lock}
                      style={{ width: 20, height: 20 }}
                      resizeMode="contain"
                    />
                  }
                  returnKeyType="next"
                />
                <InputPassword
                  value={confirmPassword}
                  reference={confirmPasswordRef}
                  onChangeText={setConfirmPassword}
                  onSubmit={handleRegisterUser}
                  placeholder="Re-type password"
                  leftIcon={
                    <Image
                      source={images.Lock}
                      style={{ width: 20, height: 20 }}
                      resizeMode="contain"
                    />
                  }
                  returnKeyType="done"
                />
                <TermsAndConditions
                  label={strings.terms}
                  checked={isAccepted}
                  onPress={() => {
                    setIsAccepted(!isAccepted);
                  }}
                />

                <Button
                  isDisabled={!isAccepted}
                  text={strings.create_Account}
                  onPress={handleRegisterUser}
                />
                <AlreadyHaveAccount
                  onSignInPress={() => {
                    navigation.goBack();
                  }}
                  containerStyle={styles.signUpContainer}
                />
              </View>
            </View>
          </View>
        </ImageBackground>
      </KeyboardAwareScrollView>
    </View>
  );
};

export default RegisterScreen;

const styles = StyleSheet.create({
  container: {
    flex: 1,
  },
  flex: {
    flex: 1,
  },

  loginBackground: {
    flex: 1,
  },
  content: {
    flex: 1,
  },
  contentContainerStyle: { flex: 1, backgroundColor: '#FFF' },
  inputContainer: {
    flex: 0.9,
  },
  inputView: {
    paddingHorizontal: 16,
    flex: 1,
  },
  hitSlop: {
    top: 20,
    bottom: 20,
    left: 20,
    right: 20,
  },
  signUpContainer: {
    marginTop: 20,
  },
});
