// import notifee, {
//   AndroidImportance,
//   AndroidVisibility,
// } from "@notifee/react-native";
// import { Platform, PermissionsAndroid } from "react-native";
// import {
//   requestPermission,
//   getToken,
//   AuthorizationStatus,
//   FirebaseMessagingTypes,
// } from "@react-native-firebase/messaging";
// import RNNotificationCall from "react-native-full-screen-notification-incoming-call";

// import InCallManager from "react-native-incall-manager";
// import { messaging } from "../constants/Config";
// import { Call_KEY, Contact_KEY, storage } from "../utils/storage";
// import { strings } from "../constants";
// export const requestPermissionAndGetToken = async (): Promise<string> => {
//   try {
//     if (Platform.OS === "android" && Platform.Version >= 33) {
//       const granted = await PermissionsAndroid.request(
//         "android.permission.POST_NOTIFICATIONS"
//       );
//       if (granted === PermissionsAndroid.RESULTS.GRANTED) {
//         const token = await getToken(messaging);
//         return token;
//       } else {
//         console.log("Notification permission denied");
//         return "";
//       }
//     } else if (Platform.OS === "android") {
//       const token = await getToken(messaging);
//       return token;
//     } else if (Platform.OS === "ios") {
//       const authStatus = await requestPermission(messaging);
//       const enabled =
//         authStatus === AuthorizationStatus.AUTHORIZED ||
//         authStatus === AuthorizationStatus.PROVISIONAL;

//       if (enabled) {
//         const token = await getToken(messaging);
//         return token;
//       }
//       return "";
//     }
//     return "";
//   } catch (error) {
//     console.error("Permission request error:", error);
//     return "";
//   }
// };

// export async function onMessageReceived(
//   message: FirebaseMessagingTypes.RemoteMessage
// ) {
//   try {
//     await notifee.requestPermission();
//     const channelId = await notifee.createChannel({
//       id: "titraApp",
//       name: "titraApp Channel",
//     });
//     if (
//       message?.notification?.title != "" &&
//       message?.notification?.title != null &&
//       message?.notification?.title != undefined
//     ) {
//       await notifee.displayNotification({
//         title: message?.notification?.title ?? "No Title",
//         body: message?.notification?.body ?? "No Body",
//         android: {
//           channelId,
//           pressAction: {
//             id: "default",
//           },
//           importance: AndroidImportance.HIGH,
//           visibility: AndroidVisibility.PUBLIC,
//           sound: "default",
//         },
//         data: {
//           screen: message?.data?.screen ?? "",
//           notificationType: message?.data?.notificationType ?? "",
//           params: message?.data?.params ?? {},
//         },
//       });
//     }
//   } catch (error) {
//     console.log("Error while Displaying ", error);
//   }
// }

// export const isCallSoundEnabledAndWhich = async (user) => {
//   console.log("All Fetched", user?.callNotification);
//   console.log("All Fetched", user?.callSound);
//   if (user?.callNotification) {
//     if (user?.callSound === "Ring bell") {
//       return { channel: "Incoming_call", sound: "ring_bell" };
//     } else if (user?.callSound === "Ring bell 1") {
//       return { channel: "Incoming_call1", sound: "ring_bell2" };
//     } else if (user?.callSound === "Ring bell 2") {
//       return { channel: "Incoming_call2", sound: "incallmanager_ringtone" };
//     } else {
//       return { channel: "Incoming_callllll", sound: "" };
//     }
//   } else {
//     return { channel: "Incoming_callllll", sound: "" };
//   }
// };

// export const showAndroidIncomingCallNotification = async (data) => {
//   try {
//     console.log("Reached Here Boss");
//     console.log("Reached Here Boss");
//     console.log("Reached Here Boss");
//     console.log("Reached Here Boss");
//     console.log("Reached Here Boss");
//     console.log("Reached Here Boss");
//     const contactData = await storage.getItem(Contact_KEY);
//     const fetchedContacts = contactData ? JSON.parse(contactData) : null;
//     // const db = getDB();
//     // const fetchedContacts = await getAllContacts(db);
//     const callingUserData = fetchedContacts?.find(
//       (item) => item?.phoneNumber === data?.titra_no
//     );
//     const userData = await storage.getItem(User_KEY);
//     const user = userData ? JSON.parse(userData) : null;
//     const soundData = await isCallSoundEnabledAndWhich(user);
//     // InCallManager.startRingtone('_BUNDLE_', [500, 500, 500], 'default', 23);
//     RNNotificationCall.displayNotification(
//       "22221a97-8eb4-4ac2-b2cf-0a3c0b9100ad",
//       callingUserData ? callingUserData?.image : data?.picture,
//       30000,
//       {
//         // Incoming_call|Incoming_call1|Incoming_call2
//         channelId: soundData?.channel || "",
//         channelName: "Incoming Calls",
//         notificationIcon: "ic_launcher",
//         notificationTitle: callingUserData
//           ? callingUserData?.firstName + " " + callingUserData?.lastName
//           : data?.titra_no,
//         notificationBody:
//           data?.callType == "video" ? "Incoming video call" : "Incoming call",
//         answerText: "Answer",
//         declineText: "Decline",
//         notificationColor: "colorAccent",
//         isVideo: data?.callType == "video" ? true : false,
//         notificationSound: soundData?.sound || "",
//         // ring_bell|ring_bell2|incallmanager_ringtone
//       }
//     );

//     RNNotificationCall.addEventListener("answer", async () => {
//       InCallManager.stopRingtone();
//       InCallManager.start();
//       RNNotificationCall.backToApp();
//       const callObj = {
//         callId: data?.callId,
//         callType: data?.callType,
//         date: "",
//         friend_id: data?.senderId,
//         friend_name: "",
//         from: false,
//         lastMessage: "",
//         msgStatus: "",
//         my_Id: data?.friend_id,
//         my_name: data?.friend_name,
//         picture: data?.picture,
//         roomId: "",
//         senderId: data?.senderId,
//         titra_no: data?.titra_no,
//         unreadCount: 0,
//       };
//       storage.setItem(Call_KEY, JSON.stringify(callObj));
//       NavigationService.navigate(strings.ActiveCallScreen, {
//         chatData: callObj,
//       });
//     });

//     RNNotificationCall.addEventListener("endCall", async () => {
//       try {
//         InCallManager.stopRingtone();
//         InCallManager.stop();
//         if (socketServices?.socket && socketServices?.socket?.connected) {
//           socketServices.emit("CallEndedByReceiver", data);
//         } else {
//           await API.callTerminate_Notification({
//             call: data,
//             notificationType: "CallEndedByReceiver",
//           });
//         }
//       } catch (error) {
//         console.log(
//           "Here is error while sending CallEndedByReceiver event ",
//           error
//         );
//       }
//     });
//   } catch (error) {
//     console.log(
//       "Error in Displaying Android Incoming Call on Active State",
//       error
//     );
//   }
// };
