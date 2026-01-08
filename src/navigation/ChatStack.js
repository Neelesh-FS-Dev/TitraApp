import React from 'react';
import { createNativeStackNavigator } from '@react-navigation/native-stack';
import ContactScreen from '../screens/contacts/ContactScreen';
import AddContact from '../screens/contacts/AddContactScreen';
import ChatScreen from '../screens/chatTwo/ChatScreen';
import ChatListScreen from '../screens/chatTwo/ChatListScreen';

const Stack = createNativeStackNavigator();

const ChatStack = () => {
  return (
    <Stack.Navigator
      screenOptions={{
        headerShown: false,
      }}
    >
      <Stack.Screen name="ChatListScreen" component={ChatListScreen} />
      <Stack.Screen name="AddContact" component={ChatScreen} />
    </Stack.Navigator>
  );
};

export default ChatStack;
