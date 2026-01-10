import { Platform, PermissionsAndroid } from "react-native";
import notifee, {
  AndroidImportance,
  AndroidVisibility,
} from "@notifee/react-native";
import messaging, {
  FirebaseMessagingTypes,
  AuthorizationStatus,
} from "@react-native-firebase/messaging";
import RNNotificationCall from "react-native-full-screen-notification-incoming-call";
import InCallManager from "react-native-incall-manager";

import { strings } from "../constants";
import {
  Contact_KEY,
  User_KEY,
  Call_KEY,
  storage,
} from "../utils/storage";
import NavigationService from "../navigation/NavigationService";

/* -------------------------------------------------------------------------- */
/*                         FCM TOKEN + PERMISSIONS                             */
/* -------------------------------------------------------------------------- */

export const requestPermissionAndGetToken = async (): Promise<string> => {
  try {
    // 🔴 REQUIRED (fixes messaging/unregistered)
    if (!messaging().isDeviceRegisteredForRemoteMessages) {
      await messaging().registerDeviceForRemoteMessages();
    }

    /* ----------------------------- ANDROID -------------------------------- */
    if (Platform.OS === "android") {
      if (Platform.Version >= 33) {
        const granted = await PermissionsAndroid.request(
          PermissionsAndroid.PERMISSIONS.POST_NOTIFICATIONS
        );

        if (granted !== PermissionsAndroid.RESULTS.GRANTED) {
          console.log("Notification permission denied");
          return "";
        }
      }

      return await messaging().getToken();
    }

    /* ------------------------------- IOS ---------------------------------- */
    if (Platform.OS === "ios") {
      const authStatus = await messaging().requestPermission();
      const enabled =
        authStatus === AuthorizationStatus.AUTHORIZED ||
        authStatus === AuthorizationStatus.PROVISIONAL;

      if (enabled) {
        return await messaging().getToken();
      }
    }

    return "";
  } catch (error) {
    console.error("FCM Token Error:", error);
    return "";
  }
};

/* -------------------------------------------------------------------------- */
/*                          NORMAL PUSH NOTIFICATIONS                          */
/* -------------------------------------------------------------------------- */

export async function onMessageReceived(
  message: FirebaseMessagingTypes.RemoteMessage
) {
  try {
    await notifee.requestPermission();

    const channelId = await notifee.createChannel({
      id: "titraApp",
      name: "Titra Notifications",
      importance: AndroidImportance.HIGH,
    });

    if (!message?.notification?.title) return;

    await notifee.displayNotification({
      title: message.notification.title,
      body: message.notification.body ?? "",
      android: {
        channelId,
        pressAction: { id: "default" },
        importance: AndroidImportance.HIGH,
        visibility: AndroidVisibility.PUBLIC,
      },
      data: message.data,
    });
  } catch (error) {
    console.log("Notification display error:", error);
  }
}

/* -------------------------------------------------------------------------- */
/*                     CALL SOUND / CHANNEL RESOLVER                           */
/* -------------------------------------------------------------------------- */

export const resolveCallSound = async (user: any) => {
  if (!user?.callNotification) {
    return { channel: "Incoming_call", sound: "" };
  }

  switch (user?.callSound) {
    case "Ring bell":
      return { channel: "Incoming_call", sound: "ring_bell" };
    case "Ring bell 1":
      return { channel: "Incoming_call1", sound: "ring_bell2" };
    case "Ring bell 2":
      return { channel: "Incoming_call2", sound: "incallmanager_ringtone" };
    default:
      return { channel: "Incoming_call", sound: "" };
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
      (item: any) => item?.phoneNumber === data?.titra_no
    );

    const userData = await storage.getItem(User_KEY);
    const user = userData ? JSON.parse(userData) : null;

    const soundConfig = await resolveCallSound(user);

    RNNotificationCall.displayNotification(
      data?.callId || "incoming-call",
      callingUser?.image || data?.picture,
      30000,
      {
        channelId: soundConfig.channel,
        channelName: "Incoming Calls",
        notificationIcon: "ic_launcher",
        notificationTitle: callingUser
          ? `${callingUser.firstName} ${callingUser.lastName}`
          : data?.titra_no,
        notificationBody:
          data?.callType === "video"
            ? "Incoming video call"
            : "Incoming call",
        answerText: "Answer",
        declineText: "Decline",
        isVideo: data?.callType === "video",
        notificationSound: soundConfig.sound,
        notificationColor: "colorAccent",
      }
    );

    /* ---------------------------- ANSWER ---------------------------------- */
    RNNotificationCall.addEventListener("answer", async () => {
      InCallManager.stopRingtone();
      InCallManager.start();
      RNNotificationCall.backToApp();

      const callObj = {
        callId: data?.callId,
        callType: data?.callType,
        friend_id: data?.senderId,
        titra_no: data?.titra_no,
        picture: data?.picture,
      };

      await storage.setItem(Call_KEY, JSON.stringify(callObj));

      NavigationService.navigate(strings.ActiveCallScreen, {
        chatData: callObj,
      });
    });

    /* ----------------------------- DECLINE -------------------------------- */
    RNNotificationCall.addEventListener("endCall", async () => {
      InCallManager.stopRingtone();
      InCallManager.stop();
    });
  } catch (error) {
    console.log("Incoming call error:", error);
  }
};
