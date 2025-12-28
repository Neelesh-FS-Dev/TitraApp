// src/services/incallManager.js
import InCallManager from 'react-native-incall-manager';

class InCallManagerService {
  constructor() {
    this.isInitialized = false;
  }

  initialize() {
    if (this.isInitialized) return;

    InCallManager.start({
      media: 'audio',
      auto: true,
      ringback: '_BUNDLE_',
    });

    InCallManager.setForceSpeakerphoneOn(false);
    InCallManager.setMicrophoneMute(false);

    this.isInitialized = true;
    console.log('InCallManager initialized');
  }

  startRingtone(type = 'ringtone') {
    InCallManager.startRingtone(type);
  }

  stopRingtone() {
    InCallManager.stopRingtone();
  }

  startRingback(type = '_BUNDLE_') {
    InCallManager.startRingback(type);
  }

  stopRingback() {
    InCallManager.stopRingback();
  }

  setSpeakerphoneOn(value) {
    InCallManager.setForceSpeakerphoneOn(value);
  }

  setMicrophoneMute(value) {
    InCallManager.setMicrophoneMute(value);
  }

  turnScreenOn() {
    InCallManager.turnScreenOn();
  }

  turnScreenOff() {
    InCallManager.turnScreenOff();
  }

  setKeepScreenOn(enable) {
    InCallManager.setKeepScreenOn(enable);
  }

  enableProximity() {
    InCallManager.setKeepScreenOn(false);
    InCallManager.startProximitySensor();
  }

  disableProximity() {
    InCallManager.stopProximitySensor();
    InCallManager.setKeepScreenOn(true);
  }

  cleanup() {
    InCallManager.stop();
    this.isInitialized = false;
  }
}

export default new InCallManagerService();
