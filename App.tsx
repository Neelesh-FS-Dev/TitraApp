import { useEffect, useState } from 'react';
import { useDatabase } from './src/hooks/useDatabase';
import socketServices from './src/services/socketService';
import {
  getInitialNotification,
  onMessage,
  onNotificationOpenedApp,
} from '@react-native-firebase/messaging';
import {
  onMessageReceived,
  showAndroidIncomingCallNotification,
} from './src/fcm/Notifications';
import { Platform, StyleSheet, View } from 'react-native';
import { getDB, insertCall } from './src/database/db';
import notifee, { EventType } from '@notifee/react-native';
import NavigationService from '@src/navigation/NavigationService';
import { Notification_KEY, storage } from './src/utils/storage';
import { messaging } from './src/constants/Config';
import { Provider } from 'react-redux';
import { store } from './src/redux/store/store';
import MainStack from './src/navigation/AppStack';

export default function App() {
  const [appReady, setAppReady] = useState(false);

  // Initialize database
  useDatabase();

  // Socket initialization
  useEffect(() => {
    socketServices.initializeSocket();
    setAppReady(true);
  }, []);

  // Foreground FCM messages
  useEffect(() => {
    const unsubscribe = onMessage(messaging, async remoteMessage => {
      if (!remoteMessage) return;

      const parsedData =
        typeof remoteMessage.data === 'string'
          ? JSON.parse(remoteMessage.data)
          : remoteMessage.data;

      if (parsedData?.notificationType === 'call') {
        showAndroidIncomingCallNotification(parsedData);
        return;
      }

      if (parsedData?.notificationType === 'CallEndedBySender') {
        if (Platform.OS === 'android') {
          // RNNotificationCall.hideNotification();
        }

        const db = getDB();
        await insertCall(db, {
          _id: parsedData?.callId,
          callType: parsedData?.callType,
          date: String(new Date()),
          friend_id: parsedData?.friend_id,
          sender_name: '',
          senderId: parsedData?.senderId,
          senderAvatar: parsedData?.picture,
          titra_no: parsedData?.titra_no,
          type: parsedData?.from ? 'answered' : 'answer',
          callDuration: parsedData?.callDuration,
        });
        return;
      }

      if (parsedData?.notificationType === 'receiveMissedCallMessage') {
        const params = JSON.parse(parsedData.params);

        if (Platform.OS === 'android') {
          // RNNotificationCall.hideNotification();
          onMessageReceived(remoteMessage);
        }

        const db = getDB();
        await insertCall(db, {
          _id: params?.callId,
          callType: params?.callType,
          date: String(new Date()),
          friend_id: params?.friend_id,
          sender_name: '',
          senderId: params?.senderId,
          senderAvatar: params?.picture,
          titra_no: params?.titra_no,
          type: 'Missed',
          callDuration: '',
        });
        return;
      }

      onMessageReceived(remoteMessage);
    });

    return unsubscribe;
  }, []);

  // Notifee foreground press
  useEffect(() => {
    const unsubscribe = notifee.onForegroundEvent(({ type, detail }) => {
      if (type !== EventType.PRESS) return;

      const { screen, params, notificationType } =
        detail.notification?.data || {};

      if (!screen) return;

      const parsedData =
        typeof params === 'string' ? JSON.parse(params) : params;

      if (notificationType === 'Chat') {
        NavigationService.navigate(screen, {
          chatData: {
            friend_id: parsedData?.senderId,
            friend_name: parsedData?.senderName,
            my_Id: parsedData?.receiverId,
            my_name: parsedData?.receiverName,
            roomId: parsedData?.receiverId + '_' + parsedData?.senderId,
            titra_no: parsedData?.senderName,
            picture: parsedData?.senderAvatar,
          },
        });
      }

      if (notificationType === 'Reaction') {
        NavigationService.navigate(screen, {
          chatData: {
            friend_id: parsedData?.receiverId,
            friend_name: parsedData?.receiverName,
            my_Id: parsedData?.senderId,
            my_name: parsedData?.senderName,
            roomId: parsedData?.senderId + '_' + parsedData?.receiverId,
            titra_no: parsedData?.senderName,
            picture: parsedData?.receiverAvatar,
          },
        });
      }
    });

    return unsubscribe;
  }, []);

  // Background notification tap
  useEffect(() => {
    onNotificationOpenedApp(messaging, remoteMessage => {
      if (!remoteMessage?.data?.screen) return;

      const { screen, params, notificationType } = remoteMessage.data;
      const parsedData =
        typeof params === 'string' ? JSON.parse(params) : params;

      if (notificationType === 'Chat') {
        NavigationService.navigate(screen, {
          chatData: {
            friend_id: parsedData?.senderId,
            friend_name: parsedData?.senderName,
            my_Id: parsedData?.receiverId,
            my_name: parsedData?.receiverName,
            roomId: parsedData?.receiverId + '_' + parsedData?.senderId,
            titra_no: parsedData?.senderName,
            picture: parsedData?.senderAvatar,
          },
        });
      }

      if (notificationType === 'Reaction') {
        NavigationService.navigate(screen, {
          chatData: {
            friend_id: parsedData?.receiverId,
            friend_name: parsedData?.receiverName,
            my_Id: parsedData?.senderId,
            my_name: parsedData?.senderName,
            roomId: parsedData?.senderId + '_' + parsedData?.receiverId,
            titra_no: parsedData?.senderName,
            picture: parsedData?.receiverAvatar,
          },
        });
      }
    });
  }, []);

  // Kill state notification
  useEffect(() => {
    getInitialNotification(messaging).then(async remoteMessage => {
      if (!remoteMessage?.data) return;

      const lastId = await storage.getItem(Notification_KEY);
      if (lastId === remoteMessage.messageId) return;

      if (remoteMessage.messageId) {
        storage.setItem(Notification_KEY, remoteMessage.messageId);
      }

      const { screen, params, notificationType } = remoteMessage.data;
      if (!screen) return;

      const parsedData =
        typeof params === 'string' ? JSON.parse(params) : params;

      setTimeout(() => {
        if (notificationType === 'Chat') {
          NavigationService.navigate(screen, {
            chatData: {
              friend_id: parsedData?.senderId,
              friend_name: parsedData?.senderName,
              my_Id: parsedData?.receiverId,
              my_name: parsedData?.receiverName,
              roomId: parsedData?.receiverId + '_' + parsedData?.senderId,
              titra_no: parsedData?.senderName,
              picture: parsedData?.senderAvatar,
            },
          });
        }

        if (notificationType === 'Reaction') {
          NavigationService.navigate(screen, {
            chatData: {
              friend_id: parsedData?.receiverId,
              friend_name: parsedData?.receiverName,
              my_Id: parsedData?.senderId,
              my_name: parsedData?.senderName,
              roomId: parsedData?.senderId + '_' + parsedData?.receiverId,
              titra_no: parsedData?.senderName,
              picture: parsedData?.receiverAvatar,
            },
          });
        }
      }, 1500);
    });
  }, []);

  if (!appReady) return null;

  return (
    <Provider store={store}>
      <View style={styles.container}>
        <MainStack />
      </View>
    </Provider>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1 },
});
