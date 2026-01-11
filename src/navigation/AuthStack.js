import React, { useEffect } from 'react';
import { useDispatch } from 'react-redux';
import { createStackNavigator } from '@react-navigation/stack';
import { strings } from '../constants/strings';
import LoginScreen from '../screens/auth/LoginScreen';
import RegisterScreen from '../screens/auth/RegisterScreen';
import SplashScreen from '../screens/auth/SplashScreen';
import GetStartedScreen from '../screens/auth/GetStartedScreen';
import { storage, THEME_KEY } from '../utils/storage';
import { restoreTheme } from '../redux/slices/themeSlice';

const Stack = createStackNavigator();

const AuthStack = () => {
  const dispatch = useDispatch();

  useEffect(() => {
    const loadTheme = async () => {
      try {
        const savedTheme = await storage.getItem(THEME_KEY);
        if (savedTheme) {
          dispatch(restoreTheme(JSON.parse(savedTheme)));
        }
      } catch (error) {
        console.log('Failed to restore theme from storage', error);
      }
    };

    loadTheme();
  }, [dispatch]);

  return (
    <Stack.Navigator screenOptions={{ headerShown: false }}>
      <Stack.Screen name={strings.SplashScreen} component={SplashScreen} />
      <Stack.Screen
        name={strings.GetStartedScreen}
        component={GetStartedScreen}
      />
      <Stack.Screen name={strings.LoginScreen} component={LoginScreen} />
      <Stack.Screen name={strings.RegisterScreen} component={RegisterScreen} />
    </Stack.Navigator>
  );
};

export default AuthStack;
