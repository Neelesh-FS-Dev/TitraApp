import messaging from "@react-native-firebase/messaging";

export const logoutCleanup = async () => {
    try {
        await messaging().deleteToken();
        console.log("FCM token deleted");
    } catch (e) {
        console.log("Error deleting FCM token", e);
    }
};
