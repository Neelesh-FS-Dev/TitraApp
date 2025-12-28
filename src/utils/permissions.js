// src/utils/permissions.js
import { Platform } from 'react-native';
import { check, request, PERMISSIONS, RESULTS } from 'react-native-permissions';

export const requestMediaPermissions = async () => {
  try {
    let permissions;

    if (Platform.OS === 'ios') {
      permissions = [PERMISSIONS.IOS.CAMERA, PERMISSIONS.IOS.MICROPHONE];
    } else {
      permissions = [
        PERMISSIONS.ANDROID.CAMERA,
        PERMISSIONS.ANDROID.RECORD_AUDIO,
      ];
    }

    const results = await Promise.all(
      permissions.map(permission => request(permission)),
    );

    return results.every(result => result === RESULTS.GRANTED);
  } catch (error) {
    console.error('Permission request failed:', error);
    return false;
  }
};
