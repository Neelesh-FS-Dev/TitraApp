// src/services/audioService.js
import { Audio } from 'expo-av';
import InCallManagerService from './incallManager';

class AudioService {
  constructor() {
    this.sound = null;
    this.isPlaying = false;
  }

  async playRingtone(type = 'incoming') {
    try {
      if (this.isPlaying) {
        await this.stopRingtone();
      }

      const soundFile =
        type === 'incoming'
          ? require('../assets/sounds/incoming_call.mp3')
          : require('../assets/sounds/outgoing_call.mp3');

      const { sound } = await Audio.Sound.createAsync(soundFile, {
        shouldPlay: true,
        isLooping: true,
      });

      this.sound = sound;
      this.isPlaying = true;

      await sound.playAsync();
    } catch (error) {
      console.error('Failed to play ringtone:', error);
    }
  }

  async stopRingtone() {
    try {
      if (this.sound) {
        await this.sound.stopAsync();
        await this.sound.unloadAsync();
        this.sound = null;
      }
      this.isPlaying = false;
    } catch (error) {
      console.error('Failed to stop ringtone:', error);
    }
  }

  async configureAudioMode(callType = 'audio') {
    try {
      await Audio.setAudioModeAsync({
        allowsRecordingIOS: false,
        interruptionModeIOS: Audio.INTERRUPTION_MODE_IOS_DO_NOT_MIX,
        playsInSilentModeIOS: true,
        shouldDuckAndroid: true,
        interruptionModeAndroid: Audio.INTERRUPTION_MODE_ANDROID_DO_NOT_MIX,
        playThroughEarpieceAndroid: callType === 'audio',
        staysActiveInBackground: true,
      });
    } catch (error) {
      console.error('Failed to configure audio mode:', error);
    }
  }

  async enableSpeaker(enable = true) {
    try {
      InCallManagerService.setSpeakerphoneOn(enable);
    } catch (error) {
      console.error('Failed to toggle speaker:', error);
    }
  }

  async toggleMute(mute = true) {
    try {
      InCallManagerService.setMicrophoneMute(mute);
    } catch (error) {
      console.error('Failed to toggle mute:', error);
    }
  }
}

export default new AudioService();
