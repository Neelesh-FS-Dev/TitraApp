// src/navigation/AppNavigator.js
import React from 'react';
import { createStackNavigator } from '@react-navigation/stack';
import { useAuth } from '../context/AuthContext';
import { useCall } from '../context/CallContext';

// Auth Screens
import SplashScreen from '../screens/auth/SplashScreen';
import RegisterScreen from '../screens/auth/RegisterScreen';
import LoginScreen from '../screens/auth/LoginScreen';

// Main Screens (now in tabs)
import BottomTabNavigator from './BottomTabNavigator';

// Modal Screens (outside tabs)
import AddContactScreen from '../screens/contacts/AddContactScreen';
import ChatScreen from '../screens/chatTwo/ChatScreen';
import AudioCallScreen from '../screens/call/AudioCallScreen';
import VideoCallScreen from '../screens/call/VideoCallScreen';
import CallInitiateScreen from '../screens/call/CallInitiateScreen';
import { useAppSelector } from '../redux/store/hooks';

const Stack = createStackNavigator();

const AppNavigator = () => {
  const { user } = useAppSelector(state => state.auth);

  const { isCallScreenVisible, activeCall } = useCall();
  // if (isLoading) {
  //   return null;
  // }

  return (
    <>
      <Stack.Navigator screenOptions={{ headerShown: false }}>
        {!user ? (
          // Auth Stack
          <>
            <Stack.Screen name="Splash" component={SplashScreen} />
            <Stack.Screen name="Register" component={RegisterScreen} />
            <Stack.Screen name="Login" component={LoginScreen} />
          </>
        ) : (
          // Main App Stack
          <>
            <Stack.Screen name="MainTabs" component={BottomTabNavigator} />
            {/* Modal Screens */}
            {/* <Stack.Screen
              name="AddContact"
              component={AddContactScreen}
              options={{
                headerShown: true,
                title: 'Add Contact',
                presentation: 'modal',
              }}
            />
            <Stack.Screen
              name="EditContact"
              component={AddContactScreen}
              options={{
                headerShown: true,
                title: 'Edit Contact',
                presentation: 'modal',
              }}
            /> */}

            <Stack.Screen
              name="Chat"
              component={ChatScreen}
              options={({ route }) => ({
                headerShown: true,
                title: route.params?.contactName || 'Chat',
                presentation: 'card',
              })}
            />
            <Stack.Screen
              name="CallInitiate"
              component={CallInitiateScreen}
              options={{
                headerShown: false,
                presentation: 'modal',
              }}
            />
            <Stack.Screen
              name="AudioCall"
              component={AudioCallScreen}
              options={{
                headerShown: false,
                presentation: 'fullScreenModal',
                gestureEnabled: false,
              }}
            />
            <Stack.Screen
              name="VideoCall"
              component={VideoCallScreen}
              options={{
                headerShown: false,
                presentation: 'fullScreenModal',
                gestureEnabled: false,
              }}
            />
          </>
        )}
      </Stack.Navigator>

      {/* Call Screens (Always on top) */}
      {isCallScreenVisible && activeCall && (
        <Stack.Navigator mode="modal" screenOptions={{ headerShown: false }}>
          {activeCall.type === 'audio' ? (
            <Stack.Screen name="AudioCall" component={AudioCallScreen} />
          ) : (
            <Stack.Screen name="VideoCall" component={VideoCallScreen} />
          )}
        </Stack.Navigator>
      )}
    </>
  );
};

export default AppNavigator;
