/**
 * @format
 */
import 'react-native-get-random-values';
import 'react-native-gesture-handler';

import { AppRegistry } from 'react-native';
import messaging from '@react-native-firebase/messaging';
import notifee from '@notifee/react-native';

import App from './App';
import { name as appName } from './app.json';

import { showAndroidIncomingCallNotification } from './src/fcm/Notifications';

import { getDB, insertCall } from './src/database/db';

/* -------------------------------------------------------------------------- */
/*                    🔴 FCM BACKGROUND MESSAGE HANDLER                        */
/* -------------------------------------------------------------------------- */
/**
 * Runs when:
 * - App is in background
 * - App is killed
 * - React tree is NOT mounted
 */
messaging().setBackgroundMessageHandler(async remoteMessage => {
  try {
    if (!remoteMessage?.data) return;

    const data =
      typeof remoteMessage.data === 'string'
        ? JSON.parse(remoteMessage.data)
        : remoteMessage.data;

    /* -------------------- INCOMING CALL -------------------- */
    if (data.notificationType === 'call') {
      await showAndroidIncomingCallNotification(data);
      return;
    }

    /* -------------------- CALL ENDED ----------------------- */
    if (data.notificationType === 'CallEndedBySender') {
      // 🔴 REMOVE incoming call notification
      await notifee.cancelAllNotifications();

      const db = getDB();
      await insertCall(db, {
        _id: data.callId,
        callType: data.callType,
        date: new Date().toISOString(),
        friend_id: data.friend_id,
        senderId: data.senderId,
        senderAvatar: data.picture,
        titra_no: data.titra_no,
        type: data.from ? 'answered' : 'answer',
        callDuration: data.callDuration,
      });
    }
  } catch (error) {
    console.log('❌ Background FCM error:', error);
  }
});

/* -------------------------------------------------------------------------- */

AppRegistry.registerComponent(appName, () => App);
