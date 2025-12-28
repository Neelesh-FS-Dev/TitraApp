// src/services/permissions.js
import { Platform } from 'react-native';
import { check, request, RESULTS, PERMISSIONS } from 'react-native-permissions';

class PermissionsService {
  constructor() {
    this.cameraPermission =
      Platform.OS === 'ios'
        ? PERMISSIONS.IOS.CAMERA
        : PERMISSIONS.ANDROID.CAMERA;

    this.micPermission =
      Platform.OS === 'ios'
        ? PERMISSIONS.IOS.MICROPHONE
        : PERMISSIONS.ANDROID.RECORD_AUDIO;

    this.storagePermission =
      Platform.OS === 'android'
        ? PERMISSIONS.ANDROID.READ_EXTERNAL_STORAGE
        : null;
  }

  async checkCameraPermission() {
    try {
      const result = await check(this.cameraPermission);
      return this.handlePermissionResult(result);
    } catch (error) {
      console.error('Error checking camera permission:', error);
      return { granted: false, error };
    }
  }

  async requestCameraPermission() {
    try {
      const result = await request(this.cameraPermission);
      return this.handlePermissionResult(result);
    } catch (error) {
      console.error('Error requesting camera permission:', error);
      return { granted: false, error };
    }
  }

  async checkMicrophonePermission() {
    try {
      const result = await check(this.micPermission);
      return this.handlePermissionResult(result);
    } catch (error) {
      console.error('Error checking microphone permission:', error);
      return { granted: false, error };
    }
  }

  async requestMicrophonePermission() {
    try {
      const result = await request(this.micPermission);
      return this.handlePermissionResult(result);
    } catch (error) {
      console.error('Error requesting microphone permission:', error);
      return { granted: false, error };
    }
  }

  async checkCallPermissions() {
    try {
      const [cameraResult, micResult] = await Promise.all([
        this.checkCameraPermission(),
        this.checkMicrophonePermission(),
      ]);

      return {
        camera: cameraResult,
        microphone: micResult,
        allGranted: cameraResult.granted && micResult.granted,
      };
    } catch (error) {
      console.error('Error checking call permissions:', error);
      return {
        camera: { granted: false },
        microphone: { granted: false },
        allGranted: false,
        error,
      };
    }
  }

  async requestCallPermissions() {
    try {
      const [cameraResult, micResult] = await Promise.all([
        this.requestCameraPermission(),
        this.requestMicrophonePermission(),
      ]);

      return {
        camera: cameraResult,
        microphone: micResult,
        allGranted: cameraResult.granted && micResult.granted,
      };
    } catch (error) {
      console.error('Error requesting call permissions:', error);
      return {
        camera: { granted: false },
        microphone: { granted: false },
        allGranted: false,
        error,
      };
    }
  }

  handlePermissionResult(result) {
    switch (result) {
      case RESULTS.GRANTED:
        return { granted: true, status: 'granted' };
      case RESULTS.DENIED:
        return { granted: false, status: 'denied', needsRequest: true };
      case RESULTS.BLOCKED:
        return { granted: false, status: 'blocked', needsSettings: true };
      case RESULTS.UNAVAILABLE:
        return { granted: false, status: 'unavailable' };
      default:
        return { granted: false, status: 'unknown' };
    }
  }

  shouldShowPermissionRationale(permission) {
    // Implement logic to show rationale before requesting permission
    return true;
  }

  openAppSettings() {
    // Platform-specific code to open app settings
    if (Platform.OS === 'ios') {
      // iOS specific code
    } else {
      // Android specific code
    }
  }
}

export default new PermissionsService();
