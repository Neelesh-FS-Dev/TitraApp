/* eslint-disable react/no-unstable-nested-components */
/* eslint-disable react-native/no-inline-styles */
import { createBottomTabNavigator } from '@react-navigation/bottom-tabs';
import { useAppDispatch, useAppSelector } from '../redux/store/hooks';
import useIsRTL from '../hooks/useIsRTL';
import { Image, Platform, StyleSheet, View } from 'react-native';
import { useEffect, useRef } from 'react';
import { requestPermissionAndGetToken } from '../fcm/Notifications';
import socketServices from '../services/socketService';
import { getAllContacts, getDB, readAllPendingMessages } from '../database/db';
import { API } from '../services/Api';
import { saveUsersData } from '../redux/slices/authSlice';
import helper from '../utils/helpers';
import NetInfo from '@react-native-community/netinfo';
import { strings } from '../constants';
import ChatListScreen from '../screens/chatTwo/ChatListScreen';
import { Text } from '../components';
import { images } from '../assets/images';
import CallScreen from '../screens/calls/CallScreen';
import ContactScreen from '../screens/contacts/ContactScreen';
import { SettingScreen } from '../screens/settings';
const Tab = createBottomTabNavigator();

const BottomTab = () => {
  const dispatch = useAppDispatch();
  const { isRTL } = useIsRTL();
  const { user } = useAppSelector(state => state.auth);

  const screenOptions = {
    headerShown: false,
    tabBarShowLabel: false,
    tabBarLabelStyle: styles.tabBarLabel,
    tabBarStyle: [
      styles.tabBar,
      { height: Platform.OS === 'android' ? 66 : isRTL === false ? 76 : 90 },
    ],
    tabBarHideOnKeyboard: true,
  };

  const userRef = useRef(user);
  userRef.current = user;
  const rtlStyle = { paddingTop: isRTL === false ? 20 : 26 };

  // Get All Saved Users
  useEffect(() => {
    const fetchUsersData = async () => {
      try {
        const fcmToken = await requestPermissionAndGetToken();
        socketServices.emit('register', {
          userId: user?._id,
          fcmToken,
          existingUser: user,
        });
        const db = getDB();
        const fetchedContacts = await getAllContacts(db);
        const { data } = await API.getContactsData();
        dispatch(saveUsersData(data));
        if (fetchedContacts?.length > 0) {
          await helper.updateGroupContacts(fetchedContacts, data, db);
        }
      } catch (error) {
        console.log(error);
      }
    };

    fetchUsersData();
  }, [user]);

  useEffect(() => {
    const unsubscribe = NetInfo.addEventListener(async state => {
      if (state.isConnected) {
        const fcmToken = await requestPermissionAndGetToken();
        socketServices.emit('register', {
          userId: userRef.current?._id,
          fcmToken,
          existingUser: userRef.current,
        });
        const db = getDB();
        const messages = await readAllPendingMessages(db);

        for (let i = 0; i < messages?.length; i++) {
          socketServices.emit('sendMessage', messages[i]);
        }
      } else {
        socketServices.emit('userOffline', userRef.current?._id);
      }
    });

    return () => {
      unsubscribe();
    };
  }, []);

  // Event For Ping/Pong
  useEffect(() => {
    const handlePing = () => {
      socketServices.emit('pong');
    };
    socketServices.off('ping', handlePing);
    socketServices.on('ping', handlePing);
    return () => {
      socketServices.off('ping', handlePing);
    };
  }, []);

  return (
    <Tab.Navigator screenOptions={screenOptions}>
      <Tab.Screen
        name={strings.ChatListScreen}
        component={ChatListScreen}
        options={{
          tabBarIcon: ({ focused }) => (
            <View style={[styles.iconContainer, rtlStyle]}>
              {focused ? (
                <Image
                  source={images.ColoredChat}
                  style={{ width: 55, height: 55 }}
                />
              ) : (
                <Image source={images.Chat} style={{ width: 55, height: 55 }} />
              )}
              <Text
                text={strings.Chat}
                textStyle={StyleSheet.flatten([
                  styles.label1,
                  focused ? styles.focused1 : styles.unfocused1,
                  { marginTop: -15 },
                ])}
              />
            </View>
          ),
        }}
      />
      <Tab.Screen
        name={strings.CallScreen}
        component={CallScreen}
        options={{
          tabBarIcon: ({ focused }) => (
            <View style={styles.iconContainerWithWidth}>
              {focused ? (
                <Image
                  source={images.ColoredCall}
                  style={{ width: 22, height: 22 }}
                />
              ) : (
                <Image
                  source={images.Calls}
                  style={{ width: 22, height: 22 }}
                />
              )}
              <Text
                text={strings.Calls}
                textStyle={StyleSheet.flatten([
                  styles.label,
                  focused ? styles.focused : styles.unfocused,
                ])}
              />
            </View>
          ),
        }}
      />
      <Tab.Screen
        name={strings.ContactScreen}
        component={ContactScreen}
        options={{
          tabBarIcon: ({ focused }) => (
            <View style={styles.iconContainerWithWidth}>
              {focused ? (
                <Image
                  source={images.ColoredContact}
                  style={{ width: 26, height: 26 }}
                />
              ) : (
                <Image
                  source={images.Contact}
                  style={{ width: 22, height: 22 }}
                />
              )}
              <Text
                text={strings.Contact}
                textStyle={StyleSheet.flatten([
                  styles.label,
                  focused ? styles.focused : styles.unfocused,
                ])}
              />
            </View>
          ),
        }}
      />
      <Tab.Screen
        name={strings.SettingScreen}
        component={SettingScreen}
        options={{
          tabBarIcon: ({ focused }) => (
            <View style={styles.iconContainerWithWidth}>
              {focused ? (
                <Image
                  source={images.ColoredSetting}
                  style={{ width: 25, height: 25 }}
                />
              ) : (
                <Image
                  source={images.Setting}
                  style={{ width: 25, height: 25 }}
                />
              )}
              <Text
                text={strings.Settings}
                textStyle={StyleSheet.flatten([
                  styles.label,
                  focused ? styles.focused : styles.unfocused,
                ])}
              />
            </View>
          ),
        }}
      />
    </Tab.Navigator>
  );
};

export default BottomTab;

const styles = StyleSheet.create({
  tabBar: {
    borderTopWidth: 0,
  },
  tabBarLabel: {
    fontSize: 12,
  },
  iconContainer: {
    alignItems: 'center',
  },
  iconContainerWithWidth: {
    alignItems: 'center',
    paddingTop: 20,
    width: 90,
  },
  label1: {
    fontSize: 10,
    fontFamily: 'Montserrat-SemiBold',
  },
  focused1: {
    color: '#00AF80',
    marginTop: -15,
  },
  unfocused1: {
    color: '#C5C5C5',
    marginTop: -15,
  },
  label: {
    fontSize: 10,
    fontFamily: 'Montserrat-SemiBold',
  },
  focused: {
    color: '#00AF80',
    marginTop: 5,
  },
  unfocused: {
    color: '#C5C5C5',
    marginTop: 5,
  },
});
