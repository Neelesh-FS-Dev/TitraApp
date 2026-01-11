import { useFocusEffect, useNavigation } from '@react-navigation/native';
import { useSnackbar } from '../../utils/SnackbarProvider';
import useCustomTheme from '../../hooks/useCustomTheme';
import { useCallback, useRef, useState } from 'react';
import { useAppDispatch } from '../../redux/store/hooks';
import { clearAuth, setCredentials } from '../../redux/slices/authSlice';
import { clearContacts } from '../../redux/slices/contactSlice';
import helper from '../../utils/helpers';
import { requestPermissionAndGetToken } from '../../fcm/Notifications';
import {
  Image,
  ImageBackground,
  Platform,
  ScrollView,
  StatusBar,
  StyleSheet,
  View,
} from 'react-native';
import { API } from '../../services/Api';
import { storage, Token_KEY, User_KEY } from '../../utils/storage';
import socketServices from '../../services/socketService';
import { strings } from '../../constants';
import {
  Button,
  DontHaveAccount,
  InputPassword,
  LoadingPage,
  MaskInputText,
  Text,
} from '../../components';
import { KeyboardAvoidingView } from 'react-native-keyboard-controller';
import { images } from '../../assets/images';
import { FONTS } from '../../theme/GlobalStyle';

const LoginScreen = () => {
  const navigation = useNavigation();
  const { show } = useSnackbar();
  const { colors } = useCustomTheme();
  const [phone, setPhone] = useState('+0 ');
  const [password, setPassword] = useState('');
  const passwordRef = useRef(null);
  const [isLoading, setIsLoading] = useState(false);
  const dispatch = useAppDispatch();

  useFocusEffect(
    useCallback(() => {
      dispatch(clearAuth());
      dispatch(clearContacts());
      return () => {};
    }, []),
  );

  const handleLogin = async () => {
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
        const { data } = await API.loginUser(payload);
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

  return (
    <View testID="loginScreen" style={styles.container}>
      <StatusBar
        translucent
        backgroundColor="transparent"
        barStyle="dark-content"
      />
      <LoadingPage visible={isLoading} />
      <KeyboardAvoidingView
        style={styles.flex}
        behavior={Platform.OS === 'ios' ? 'padding' : undefined}
      >
        <ScrollView
          contentContainerStyle={styles.scrollContent}
          keyboardShouldPersistTaps="handled"
          showsVerticalScrollIndicator={false}
        >
          <ImageBackground
            source={images.LoginBackground}
            style={styles.loginBackground}
          >
            <View style={styles.content}>
              <View style={styles.headingView}>
                <Text
                  text={strings.Welcome}
                  textStyle={StyleSheet.flatten([
                    FONTS.h26,
                    { color: colors.Primary },
                  ])}
                />
                <Text
                  text={strings.Login_Using_Titra}
                  textStyle={StyleSheet.flatten([
                    FONTS.h16,
                    { color: colors.Black, marginTop: 8 },
                  ])}
                />
              </View>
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

                <InputPassword
                  value={password}
                  reference={passwordRef}
                  onChangeText={setPassword}
                  onSubmit={handleLogin}
                  placeholder="Enter your password"
                  leftIcon={
                    <Image
                      source={images.Lock}
                      style={{ width: 20, height: 20 }}
                      resizeMode="contain"
                    />
                  }
                  returnKeyType="done"
                />

                <Button text={strings.Log_IN} onPress={handleLogin} />

                <DontHaveAccount
                  onSignUpPress={() => {
                    navigation.navigate(strings.RegisterScreen);
                  }}
                  containerStyle={styles.signUpContainer}
                />
              </View>
            </View>
          </ImageBackground>
        </ScrollView>
      </KeyboardAvoidingView>
    </View>
  );
};

export default LoginScreen;

const styles = StyleSheet.create({
  container: {
    flex: 1,
  },
  flex: {
    flex: 1,
  },
  scrollContent: {
    flex: 1,
  },
  loginBackground: {
    flex: 1,
  },
  content: {
    flex: 1,
  },
  headingView: {
    alignItems: 'center',
    flex: 0.52,
    justifyContent: 'flex-end',
  },
  inputView: {
    paddingHorizontal: 16,
    paddingTop: 10,
    flex: 0.48,
  },
  signUpContainer: {
    marginTop: 30,
  },
});
