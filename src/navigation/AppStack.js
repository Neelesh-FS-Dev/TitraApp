import { createStackNavigator } from '@react-navigation/stack';
import { useSelector } from 'react-redux';
import { useAppDispatch } from '../redux/store/hooks';
import {
  StreamVideoClient,
  StreamVideo,
} from '@stream-io/video-react-native-sdk';
import { useEffect } from 'react';
import { storage, THEME_KEY } from '../utils/storage';
import { restoreTheme } from '../redux/slices/themeSlice';
import { getAllContacts, getDB } from '../database/db';
import { setContacts } from '../redux/slices/contactSlice';
import { SafeAreaProvider } from 'react-native-safe-area-context';
import { ColorSchemeProvider } from '../hooks/useColorScheme';
import { GestureHandlerRootView } from 'react-native-gesture-handler';
import { NavigationContainer } from '@react-navigation/native';
import NavigationService from '@src/navigation/NavigationService';
import { darkTheme, lightTheme } from '../theme/Theme';
import { StatusBar, StyleSheet } from 'react-native';
import { SnackbarProvider } from '../utils/SnackbarProvider';
import ErrorBoundary from '../errorHandling/ErrorBoundary';
import { strings } from '../constants';
import AuthStack from './AuthStack';
import BottomTab from './BottomTabNavigator';
import AddContact from '../screens/contacts/AddContactScreen';
import {
  ChangeLanguageScreen,
  ChangeThemeScreen,
  ChatSettingScreen,
  MyProfileScreen,
} from '../screens/settings';
import ChatScreen from '../screens/chatTwo/ChatScreen';
import ViewChatProfile from '../screens/chatTwo/ViewChatProfile';
import CustomCamera from '../screens/chatTwo/components/CustomCamera';
import LocationScreen from '../screens/chatTwo/components/LocationScreen';
import ActiveCallScreen from '../screens/calls/ActiveCallScreen';
import SocketListenerManager from '../services/SocketListenerManager';
const Stack = createStackNavigator();

const MainStack = () => {
  const { theme } = useSelector(state => state.theme);
  const dispatch = useAppDispatch();

  const apiKey = 'qfaffvhkdgep';
  const token =
    'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJ1c2VyX2lkIjoiQWJkdWwifQ.I8tD0LCabUfjHEkmYVNR37HIpLJU0o5822tkCGY6zec';
  const userId = 'Abdul';

  const user = {
    id: userId,
    name: 'Titra',
    image:
      'https://e7.pngegg.com/pngimages/84/165/png-clipart-united-states-avatar-organization-information-user-avatar-service-computer-wallpaper-thumbnail.png',
  };

  const client = new StreamVideoClient({
    apiKey,
    user,
    token,
  });

  // Restore theme
  useEffect(() => {
    const initTheme = async () => {
      const saved = await storage.getItem(THEME_KEY);
      if (saved) {
        dispatch(restoreTheme(JSON.parse(saved)));
      }
    };

    initTheme();
  }, [dispatch]);

  // Fetch saved contacts
  useEffect(() => {
    const fetchContacts = async () => {
      try {
        const db = getDB();
        const fetchedContacts = await getAllContacts(db);
        dispatch(setContacts(fetchedContacts));
      } catch (error) {
        console.log(error);
      }
    };

    fetchContacts();
  }, [dispatch]);

  return (
    <SafeAreaProvider>
      <ColorSchemeProvider>
        <GestureHandlerRootView style={style.container}>
          <StreamVideo client={client}>
            <NavigationContainer
              ref={ref => NavigationService.setTopLevelNavigator(ref)}
              theme={theme === 'light' ? lightTheme : darkTheme}
            >
              <StatusBar
                translucent
                backgroundColor="transparent"
                barStyle={theme === 'light' ? 'dark-content' : 'light-content'}
              />

              <SnackbarProvider>
                <ErrorBoundary>
                  <SocketListenerManager />

                  <Stack.Navigator screenOptions={{ headerShown: false }}>
                    <Stack.Screen
                      name={strings.AuthStack}
                      component={AuthStack}
                    />
                    <Stack.Screen
                      name={strings.BottomTab}
                      component={BottomTab}
                    />
                    <Stack.Screen
                      name={strings.AddContact}
                      component={AddContact}
                    />
                    <Stack.Screen
                      name={strings.MyProfileScreen}
                      component={MyProfileScreen}
                    />
                    <Stack.Screen
                      name={strings.ChatSettingScreen}
                      component={ChatSettingScreen}
                    />
                    <Stack.Screen
                      name={strings.ChangeThemeScreen}
                      component={ChangeThemeScreen}
                    />
                    <Stack.Screen
                      name={strings.ChatScreen}
                      component={ChatScreen}
                    />
                    <Stack.Screen
                      name={strings.ViewChatProfile}
                      component={ViewChatProfile}
                    />
                    <Stack.Screen
                      name="CustomCamera"
                      component={CustomCamera}
                    />
                    <Stack.Screen
                      name="LocationScreen"
                      component={LocationScreen}
                    />
                    <Stack.Screen
                      name={strings.ActiveCallScreen}
                      component={ActiveCallScreen}
                    />
                    <Stack.Screen
                      name={strings.ChangeLanguageScreen}
                      component={ChangeLanguageScreen}
                    />
                  </Stack.Navigator>
                </ErrorBoundary>
              </SnackbarProvider>
            </NavigationContainer>
          </StreamVideo>
        </GestureHandlerRootView>
      </ColorSchemeProvider>
    </SafeAreaProvider>
  );
};

export default MainStack;

const style = StyleSheet.create({
  container: { flex: 1 },
});
