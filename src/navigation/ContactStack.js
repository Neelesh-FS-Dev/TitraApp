import React from 'react';
import { createNativeStackNavigator } from '@react-navigation/native-stack';
import ContactScreen from '../screens/contacts/ContactScreen';
import AddContact from '../screens/contacts/AddContactScreen';

const Stack = createNativeStackNavigator();

const ContactStack = () => {
  return (
    <Stack.Navigator
      screenOptions={{
        headerShown: false,
      }}
    >
      <Stack.Screen name="ContactScreen" component={ContactScreen} />
      <Stack.Screen name="AddContact" component={AddContact} />
    </Stack.Navigator>
  );
};

export default ContactStack;
