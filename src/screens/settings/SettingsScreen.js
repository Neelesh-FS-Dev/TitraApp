// src/screens/settings/SettingsScreen.js
import React, { useState } from 'react';
import {
  View,
  StyleSheet,
  Text,
  TouchableOpacity,
  ScrollView,
  Alert,
  Switch,
  Image,
} from 'react-native';
import Icon from 'react-native-vector-icons/MaterialIcons';
import { useNavigation } from '@react-navigation/native';
import { useAppSelector } from '../../redux/store/hooks';
import { useAuth } from '../../context/AuthContext';

const SettingsScreen = () => {
  const navigation = useNavigation();
  const { logout } = useAuth();
  const { user } = useAppSelector(state => state.auth);

  const [messageNotifications, setMessageNotifications] = useState(
    user?.messageNotification ?? true,
  );
  const [callNotifications, setCallNotifications] = useState(
    user?.callNotification ?? false,
  );

  const handleLogout = () => {
    Alert.alert('Logout', 'Are you sure?', [
      { text: 'Cancel', style: 'cancel' },
      {
        text: 'Logout',
        style: 'destructive',
        onPress: async () => {
          await logout();
          navigation.reset({
            index: 0,
            routes: [{ name: 'Auth' }],
          });
        },
      },
    ]);
  };

  return (
    <ScrollView style={styles.container}>
      {/* PROFILE */}
      <TouchableOpacity
        style={styles.profile}
        onPress={() =>
          navigation.navigate('SettingsStack', {
            screen: 'MyProfile',
          })
        }
      >
        <Image source={{ uri: user?.profileImage }} style={styles.avatar} />
        <View>
          <Text style={styles.name}>{user?.fullName || 'Unknown User'}</Text>
          <Text style={styles.phone}>{user?.phoneNumber}</Text>
        </View>
      </TouchableOpacity>

      {/* ACCOUNT */}
      <View style={styles.section}>
        <TouchableOpacity
          style={styles.item}
          onPress={() =>
            navigation.navigate('SettingsStack', {
              screen: 'MyProfile',
            })
          }
        >
          <View style={styles.left}>
            <Icon name="person" size={22} color="#007AFF" />
            <View style={styles.textWrap}>
              <Text style={styles.title}>Edit Profile</Text>
              <Text style={styles.sub}>Name & profile photo</Text>
            </View>
          </View>
        </TouchableOpacity>
      </View>

      {/* NOTIFICATIONS */}
      <View style={styles.section}>
        <View style={styles.item}>
          <View style={styles.left}>
            <Icon name="message" size={22} color="#007AFF" />
            <Text style={styles.title}>Message Notifications</Text>
          </View>
          <Switch
            value={messageNotifications}
            onValueChange={setMessageNotifications}
          />
        </View>

        <View style={styles.item}>
          <View style={styles.left}>
            <Icon name="call" size={22} color="#007AFF" />
            <Text style={styles.title}>Call Notifications</Text>
          </View>
          <Switch
            value={callNotifications}
            onValueChange={setCallNotifications}
          />
        </View>
      </View>

      {/* LOGOUT */}
      <View style={styles.section}>
        <TouchableOpacity style={styles.logout} onPress={handleLogout}>
          <Icon name="logout" size={22} color="#DC3545" />
          <Text style={styles.logoutText}>Logout</Text>
        </TouchableOpacity>
      </View>
    </ScrollView>
  );
};

export default SettingsScreen;
const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: '#F8F9FA' },

  profile: {
    flexDirection: 'row',
    alignItems: 'center',
    padding: 20,
    backgroundColor: '#fff',
    marginBottom: 16,
  },

  avatar: {
    width: 64,
    height: 64,
    borderRadius: 32,
    marginRight: 16,
  },

  name: { fontSize: 18, fontWeight: 'bold' },
  phone: { fontSize: 14, color: '#6C757D' },

  section: {
    backgroundColor: '#fff',
    marginBottom: 16,
    paddingHorizontal: 16,
  },

  item: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingVertical: 16,
  },

  left: {
    flexDirection: 'row',
    alignItems: 'center',
  },

  textWrap: {
    marginLeft: 12,
  },

  title: { fontSize: 16 },
  sub: { fontSize: 13, color: '#6C757D' },

  logout: {
    flexDirection: 'row',
    justifyContent: 'center',
    paddingVertical: 18,
  },

  logoutText: {
    marginLeft: 10,
    fontSize: 16,
    color: '#DC3545',
    fontWeight: '600',
  },
});
