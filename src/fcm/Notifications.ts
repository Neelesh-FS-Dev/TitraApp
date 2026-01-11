import { Platform, PermissionsAndroid } from 'react-native';
import notifee, {
  AndroidImportance,
  AndroidVisibility,
  AndroidCategory,
  EventType,
} from '@notifee/react-native';
import messaging, {
  FirebaseMessagingTypes,
  AuthorizationStatus,
} from '@react-native-firebase/messaging';
import InCallManager from 'react-native-incall-manager';

import { strings } from '../constants';
import {
  Contact_KEY,
  User_KEY,
  Call_KEY,
  storage,
} from '../utils/storage';
import NavigationService from '@src/navigation/NavigationService';

/* -------------------------------------------------------------------------- */
/*                         FCM TOKEN + PERMISSIONS                             */
/* -------------------------------------------------------------------------- */

export const requestPermissionAndGetToken = async (): Promise<string> => {
  try {
    if (!messaging().isDeviceRegisteredForRemoteMessages) {
      await messaging().registerDeviceForRemoteMessages();
    }

    if (Platform.OS === 'android') {
      if (Platform.Version >= 33) {
        const granted = await PermissionsAndroid.request(
          PermissionsAndroid.PERMISSIONS.POST_NOTIFICATIONS,
        );

        if (granted !== PermissionsAndroid.RESULTS.GRANTED) {
          return '';
        }
      }

      return await messaging().getToken();
    }

    if (Platform.OS === 'ios') {
      const authStatus = await messaging().requestPermission();
      const enabled =
        authStatus === AuthorizationStatus.AUTHORIZED ||
        authStatus === AuthorizationStatus.PROVISIONAL;

      if (enabled) {
        return await messaging().getToken();
      }
    }

    return '';
  } catch (error) {
    console.error('FCM Token Error:', error);
    return '';
  }
};

/* -------------------------------------------------------------------------- */
/*                          NORMAL PUSH NOTIFICATIONS                          */
/* -------------------------------------------------------------------------- */

export async function onMessageReceived(
  message: FirebaseMessagingTypes.RemoteMessage,
) {
  try {
    await notifee.requestPermission();

    const channelId = await notifee.createChannel({
      id: 'titraApp',
      name: 'Titra Notifications',
      importance: AndroidImportance.HIGH,
    });

    if (!message?.notification?.title) return;

    await notifee.displayNotification({
      title: message.notification.title,
      body: message.notification.body ?? '',
      android: {
        channelId,
        pressAction: { id: 'default' },
        importance: AndroidImportance.HIGH,
        visibility: AndroidVisibility.PUBLIC,
      },
      data: message.data,
    });
  } catch (error) {
    console.log('Notification display error:', error);
  }
}

/* -------------------------------------------------------------------------- */
/*                     CALL SOUND / CHANNEL RESOLVER                           */
/* -------------------------------------------------------------------------- */

export const resolveCallSound = async (user: any) => {
  if (!user?.callNotification) return 'default';

  switch (user?.callSound) {
    case 'Ring bell':
      return 'ring_bell';
    case 'Ring bell 1':
      return 'ring_bell2';
    case 'Ring bell 2':
      return 'incallmanager_ringtone';
    default:
      return 'default';
  }
};

/* -------------------------------------------------------------------------- */
/*                   ANDROID FULL-SCREEN INCOMING CALL                         */
/* -------------------------------------------------------------------------- */

export const showAndroidIncomingCallNotification = async (data: any) => {
  try {
    const contactData = await storage.getItem(Contact_KEY);
    const contacts = contactData ? JSON.parse(contactData) : [];

    const callingUser = contacts.find(
      (item: any) => item?.phoneNumber === data?.titra_no,
    );

    const userData = await storage.getItem(User_KEY);
    const user = userData ? JSON.parse(userData) : null;

    const sound = await resolveCallSound(user);

    const channelId = await notifee.createChannel({
      id: 'incoming_call',
      name: 'Incoming Calls',
      importance: AndroidImportance.HIGH,
      sound,
      vibration: true,
    });

    await notifee.displayNotification({
      id: data.callId,
      title: callingUser
        ? `${callingUser.firstName} ${callingUser.lastName}`
        : data?.titra_no,
      body:
        data?.callType === 'video'
          ? 'Incoming video call'
          : 'Incoming call',
      android: {
        channelId,
        importance: AndroidImportance.HIGH,
        category: AndroidCategory.CALL,
        visibility: AndroidVisibility.PUBLIC,
        fullScreenAction: {
          id: 'answer',
          launchActivity: 'default',
        },
        actions: [
          {
            title: 'Answer',
            pressAction: { id: 'answer' },
          },
          {
            title: 'Decline',
            pressAction: { id: 'decline' },
          },
        ],
        ongoing: true,
        autoCancel: false,
      },
      data,
    });

    InCallManager.startRingtone('_DEFAULT_');
  } catch (error) {
    console.log('Incoming call error:', error);
  }
};

/* -------------------------------------------------------------------------- */
/*                     ANSWER / DECLINE HANDLERS                               */
/* -------------------------------------------------------------------------- */

export const registerIncomingCallListeners = () => {
  return notifee.onForegroundEvent(async ({ type, detail }) => {
    if (type !== EventType.ACTION_PRESS) return;

    const data = detail.notification?.data;
    if (!data) return;

    if (detail.pressAction.id === 'answer') {
      InCallManager.stopRingtone();
      InCallManager.start({ media: 'audio' });

      const callObj = {
        callId: data.callId,
        callType: data.callType,
        friend_id: data.senderId,
        titra_no: data.titra_no,
        picture: data.picture,
      };

      await storage.setItem(Call_KEY, JSON.stringify(callObj));
      await notifee.cancelNotification(detail.notification?.id ?? '');

      NavigationService.navigate(strings.ActiveCallScreen, {
        chatData: callObj,
      });
    }

    if (detail.pressAction.id === 'decline') {
      InCallManager.stopRingtone();
      InCallManager.stop();
      await notifee.cancelNotification(detail.notification?.id ?? '');
    }
  });
};

/* -------------------------------------------------------------------------- */
/*                   BACKGROUND / KILLED HANDLER                               */
/* -------------------------------------------------------------------------- */

export async function backgroundMessageHandler(
  message: FirebaseMessagingTypes.RemoteMessage,
) {
  if (message?.data?.type === 'call') {
    await showAndroidIncomingCallNotification(message.data);
  }
}
