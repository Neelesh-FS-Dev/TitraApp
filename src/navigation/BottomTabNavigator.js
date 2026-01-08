// src/navigation/BottomTabNavigator.js
import React from 'react';
import { createBottomTabNavigator } from '@react-navigation/bottom-tabs';
import Icon from 'react-native-vector-icons/MaterialIcons';

// Import screens
// import ContactListScreen from '../screens/contacts/ContactListScreen';
// import SettingsScreen from '../screens/settings/SettingsScreen';
import SettingsStack from './SettingsStack';
import ChatListScreen from '../screens/chatTwo/ChatListScreen';
import ContactScreen from '../screens/contacts/ContactScreen';
import ContactStack from './ContactStack';
import ChatStack from './ChatStack';

const Tab = createBottomTabNavigator();

const BottomTabNavigator = () => {
  return (
    <Tab.Navigator
      screenOptions={{
        tabBarActiveTintColor: '#007AFF',
        tabBarInactiveTintColor: '#8E8E93',
        tabBarStyle: {
          backgroundColor: '#FFFFFF',
          borderTopColor: '#E5E5EA',
          height: 60,
          paddingBottom: 8,
          paddingTop: 8,
        },
        tabBarLabelStyle: {
          fontSize: 12,
          fontWeight: '500',
        },
        headerShown: true,
        headerStyle: {
          backgroundColor: '#FFFFFF',
          elevation: 0,
          shadowOpacity: 0,
          borderBottomWidth: 1,
          borderBottomColor: '#E5E5EA',
        },
        headerTitleStyle: {
          fontSize: 20,
          fontWeight: 'bold',
          color: '#000000',
        },
      }}
    >
      <Tab.Screen
        name="ContactStack"
        component={ContactStack}
        options={{
          title: 'ContactStack',
          tabBarLabel: 'ContactStack',
          tabBarIcon: ({ color, size }) => (
            <Icon name="contacts" size={size} color={color} />
          ),
          headerRight: () => (
            <Icon
              name="person-add"
              size={24}
              color="#007AFF"
              style={{ marginRight: 16 }}
              onPress={() => {
                // Navigation to AddContact will be handled in ContactListScreen
              }}
            />
          ),
        }}
      />

      <Tab.Screen
        name="ChatStack"
        component={ChatStack}
        options={{
          title: 'ChatStack',
          tabBarLabel: 'ChatStack',
          tabBarIcon: ({ color, size }) => (
            <Icon name="chat" size={size} color={color} />
          ),
        }}
      />

      <Tab.Screen
        name="SettingsStack"
        component={SettingsStack}
        options={{
          title: 'SettingsStack',
          tabBarLabel: 'SettingsStack',
          tabBarIcon: ({ color, size }) => (
            <Icon name="settings" size={size} color={color} />
          ),
        }}
      />
    </Tab.Navigator>
  );
};

export default BottomTabNavigator;
