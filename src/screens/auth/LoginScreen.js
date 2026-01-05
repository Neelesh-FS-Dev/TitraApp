import React, { useCallback, useRef, useState } from 'react';
import {
  Image,
  ImageBackground,
  KeyboardAvoidingView,
  Platform,
  ScrollView,
  StatusBar,
  StyleSheet,
  View,
} from 'react-native';

import { useNavigation, useFocusEffect } from '@react-navigation/native';
import { FONTS } from '../../theme/GlobalStyle';
import { images } from '../../assets/images';
import helper from '../../utils/helpers';
import useCustomTheme from '../../hooks/useCustomTheme';
import { clearAuth, setCredentials } from '../../redux/slices/authSlice';
import { useAppDispatch } from '../../redux/store/hooks';
import { clearContacts } from '../../redux/slices/contactSlice';
import { strings } from '../../constants';
import {
  Text,
  MaskInputText,
  InputPassword,
  Button,
  DontHaveAccount,
  LoadingPage,
} from '../../components';
import { storage, Token_KEY, User_KEY } from '../../utils/storage';
import { API } from '../../services/Api';
import { requestPermissionAndGetToken } from '../../fcm/Notifications';
import socketServices from '../../services/socketService';

const LoginScreen = () => {
  const navigation = useNavigation();
  const { colors } = useCustomTheme();
  const dispatch = useAppDispatch();

  const [phone, setPhone] = useState('+0 ');
  const [password, setPassword] = useState('');
  const [isLoading, setIsLoading] = useState(false);

  const passwordRef = useRef(null);

  useFocusEffect(
    useCallback(() => {
      dispatch(clearAuth());
      dispatch(clearContacts());
    }, [dispatch]),
  );

  const handleLogin = async () => {
    if (helper.isEmptyString(phone)) return;
    if (phone.length !== 15) return;
    if (!helper.isValidPassword(password)) return;

    try {
      setIsLoading(true);

      const fcmToken = await requestPermissionAndGetToken();

      const payload = {
        phoneNumber: phone,
        password,
        fcmToken,
        voipToken: '',
        platform: Platform.OS,
      };

      const response = await API.loginUser(payload);
      const { token, user } = response.data || {};

      if (!token || !user) return;

      await storage.setItem(Token_KEY, token);
      await storage.setItem(User_KEY, JSON.stringify(user));

      dispatch(setCredentials(user));

      if (socketServices?.emit) {
        socketServices.emit('register', {
          userId: user._id,
          fcmToken,
          existingUser: user,
        });
      }

      navigation.reset({
        index: 0,
        routes: [{ name: strings.BottomTab }],
      });
    } catch (error) {
      console.log('Login error:', error);
    } finally {
      setIsLoading(false);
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
                  textStyle={[FONTS.h26, { color: colors.Primary }]}
                />
                <Text
                  text={strings.Login_Using_Titra}
                  textStyle={[FONTS.h16, { color: colors.Black, marginTop: 8 }]}
                />
              </View>

              <View style={styles.inputView}>
                <MaskInputText
                  value={phone}
                  setValue={setPhone}
                  icon={
                    <Image
                      source={images.Phone}
                      style={styles.icon}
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
                      style={styles.icon}
                      resizeMode="contain"
                    />
                  }
                  returnKeyType="done"
                />

                <Button text={strings.Log_IN} onPress={handleLogin} />

                <DontHaveAccount
                  onSignUpPress={() =>
                    navigation.navigate(strings.RegisterScreen)
                  }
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
  container: { flex: 1 },
  flex: { flex: 1 },
  scrollContent: { flex: 1 },
  loginBackground: { flex: 1 },
  content: { flex: 1 },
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
  icon: {
    width: 20,
    height: 20,
  },
});
