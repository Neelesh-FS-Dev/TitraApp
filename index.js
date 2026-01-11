import { AppRegistry, Platform } from 'react-native';
import messaging from '@react-native-firebase/messaging';

import App from './App';
import { showAndroidIncomingCallNotification } from './src/fcm/Notifications';
import { name as appName } from './app.json';
import { getDB, insertCall } from './src/database/db';

/**
 * =====================================================
 * 🔴 FCM BACKGROUND HANDLER
 * =====================================================
 * - Runs in a HEADLESS JS context
 * - NO React lifecycle
 * - NO sockets
 * - NO navigation
 * - DB + Notifications ONLY
 */
messaging().setBackgroundMessageHandler(async remoteMessage => {
  try {
    if (!remoteMessage?.data) return;

    let parsedData;

    if (typeof remoteMessage.data === 'string') {
      parsedData = JSON.parse(remoteMessage.data);
    } else {
      parsedData = remoteMessage.data;
    }

    /* ================= INCOMING CALL ================= */

    if (parsedData.notificationType === 'call') {
      showAndroidIncomingCallNotification(parsedData);
      return;
    }

    /* ================= CALL ENDED ================= */

    if (parsedData.notificationType === 'CallEndedBySender') {
      // Full-screen notification library removed
      // Handle dismissal via your own notification system if needed

      const db = getDB();
      await insertCall(db, {
        _id: parsedData.callId,
        callType: parsedData.callType,
        date: new Date().toISOString(),
        friend_id: parsedData.friend_id,
        sender_name: '',
        senderId: parsedData.senderId,
        senderAvatar: parsedData.picture,
        titra_no: parsedData.titra_no,
        type: parsedData.from ? 'answered' : 'answer',
        callDuration: parsedData.callDuration,
      });

      return;
    }

    /* ================= MISSED CALL ================= */

    if (parsedData.notificationType === 'receiveMissedCallMessage') {
      const parsedParams = JSON.parse(parsedData.params);

      // Full-screen notification library removed
      // Handle dismissal via your own notification system if needed

      const db = getDB();
      await insertCall(db, {
        _id: parsedParams.callId,
        callType: parsedParams.callType,
        date: new Date().toISOString(),
        friend_id: parsedParams.friend_id,
        sender_name: '',
        senderId: parsedParams.senderId,
        senderAvatar: parsedParams.picture,
        titra_no: parsedParams.titra_no,
        type: 'Missed',
        callDuration: '',
      });
    }
  } catch (error) {
    console.log('❌ Background FCM handler error:', error);
  }
});

/**
 * =====================================================
 * ✅ REGISTER ROOT APP
 * =====================================================
 * - Socket initialization happens INSIDE App.tsx
 * - Foreground reconnect handled via AppState hook
 */
AppRegistry.registerComponent(appName, () => App);
