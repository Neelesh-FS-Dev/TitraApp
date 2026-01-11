import React, { useCallback, useState } from 'react';
import {
  StyleSheet,
  Text,
  View,
  FlatList,
  TouchableOpacity,
  Alert,
} from 'react-native';
import Animated, {
  FadeInDown,
  FadeOut,
  useSharedValue,
  useAnimatedStyle,
} from 'react-native-reanimated';

import SoundPlayer from 'react-native-sound-player';
import useCustomTheme from '../../../hooks/useCustomTheme';
import { useSnackbar } from '../../../utils/SnackbarProvider';
import { useAppDispatch, useAppSelector } from '../../../redux/store/hooks';
import { API } from '../../../services/Api';
import { storage, User_KEY } from '../../../utils/storage';
import { setCredentials } from '../../../redux/slices/authSlice';
import socketServices from '../../../services/socketService';
import { RadioButton, Toggle } from '../../../components';

const FlatListComponent = () => {
  const { colors } = useCustomTheme();
  const { show } = useSnackbar();
  const [activeId, setActiveId] = useState(null);
  const glowScale = useSharedValue(1);

  const dispatch = useAppDispatch();
  const { user } = useAppSelector(state => state.auth);

  const soundFiles = {
    'ring_bell.wav': require('../../../assets/raw/ring_bell.wav'),
    'ring_bell2.wav': require('../../../assets/raw/ring_bell2.wav'),
    'call.mp3': require('../../../assets/raw/call.mp3'),
  };

  const [settingData, setSettingData] = useState([
    {
      id: '1',
      title: 'Messages Notification',
      isEnabled: user?.messageNotification ?? false,
    },
    {
      id: '2',
      title: 'Play sound for Call',
      isEnabled: user?.callNotification ?? false,
      data: [
        {
          name: 'Phone Default',
          sound: '',
          voice: '',
          isSelected: user?.callSound === 'Phone Default',
          channel: 'Incoming_call',
        },
        {
          name: 'Ring bell',
          sound: 'ring_bell.wav',
          voice: 'ring_bell',
          isSelected: user?.callSound === 'Ring bell',
          channel: 'Incoming_call',
        },
        {
          name: 'Ring bell 1',
          sound: 'ring_bell2.wav',
          voice: 'ring_bell2',
          isSelected: user?.callSound === 'Ring bell 1',
          channel: 'Incoming_call1',
        },
        {
          name: 'Ring bell 2',
          sound: 'call.mp3',
          voice: 'call',
          isSelected: user?.callSound === 'Ring bell 2',
          channel: 'Incoming_call2',
        },
      ],
    },
    {
      id: '3',
      title: 'Play Reaction Sound',
      isEnabled: user?.isReactionSound ?? false,
    },
    {
      id: '4',
      title: 'Message View As Bubble',
      isEnabled: user?.isBubble ?? false,
    },
  ]);

  const playSound = sound => {
    if (!soundFiles[sound]) return;
    try {
      SoundPlayer.stop();
      SoundPlayer.playAsset(soundFiles[sound]);
    } catch (e) {
      console.log('cannot play the sound file', e);
    }
  };

  const handleSelectionVoice = (data, index) => {
    index === 0 ? SoundPlayer.stop() : playSound(data.sound);

    const payload = {
      callNotification: true,
      callSound:
        index === 0
          ? 'Phone Default'
          : index === 1
          ? 'Ring bell'
          : index === 2
          ? 'Ring bell 1'
          : 'Ring bell 2',
    };

    Alert.alert(
      'Confirmation',
      'Are you sure you want to set this sound as a call Tune?',
      [
        { text: 'Cancel', style: 'cancel', onPress: SoundPlayer.stop },
        {
          text: 'OK',
          onPress: () => {
            SoundPlayer.stop();
            setSettingData(prev =>
              prev.map(item =>
                item.id === '2' && item.data
                  ? {
                      ...item,
                      data: item.data.map(s => ({
                        ...s,
                        isSelected: s.voice === data.voice,
                      })),
                    }
                  : item,
              ),
            );
            updateProfileData(payload);
          },
        },
      ],
    );
  };

  const updateProfileData = async payload => {
    try {
      const { data } = await API.updateUserProfile(payload);
      storage.setItem(User_KEY, JSON.stringify(data?.updatedUser));
      dispatch(setCredentials(data?.updatedUser));
      socketServices.emit('updateRedis', {
        userId: data?.updatedUser?._id,
        existingUser: data?.updatedUser,
      });
      show('Updated successfully!');
    } catch (error) {
      console.log('Error updating profile:', error);
    }
  };

  const handlePress = (id, value, index) => {
    setActiveId(id);
    setTimeout(() => {
      if (id === '1') updateProfileData({ messageNotification: value });
      if (id === '2') updateProfileData({ callNotification: value });
      if (id === '3') updateProfileData({ isReactionSound: value });
      if (id === '4') updateProfileData({ isBubble: value });
    }, 200);
  };

  const renderItem = useCallback(
    ({ item, index }) => {
      const isActive = item.id === activeId;

      const animatedStyle = useAnimatedStyle(() => ({
        transform: [{ scale: isActive ? glowScale.value : 1 }],
        shadowColor: isActive ? '#00FFFF' : 'transparent',
        shadowOpacity: isActive ? 0.9 : 0,
        shadowRadius: isActive ? 15 : 0,
        elevation: isActive ? 10 : 0,
      }));

      return (
        <View>
          <Animated.View
            style={[styles.chatItem, { backgroundColor: colors.TileBgColor }]}
            entering={FadeInDown.delay((index % 20) * 100).springify()}
            exiting={FadeOut}
          >
            <Animated.View style={[styles.itemRow, animatedStyle]}>
              <View style={styles.itemRow}>
                <Text style={[styles.title, { color: colors.Primary }]}>
                  {item.title}
                </Text>
                <Toggle
                  backGroundOnColor={colors.Primary}
                  defaultValue={item.isEnabled}
                  onChangeValue={value => handlePress(item.id, value, index)}
                />
              </View>
            </Animated.View>
          </Animated.View>

          {index === 1 && item.isEnabled && item.data && (
            <FlatList
              data={item.data}
              keyExtractor={item => item.voice}
              renderItem={({ item, index }) => (
                <TouchableOpacity
                  style={[
                    styles.voiceItem,
                    { backgroundColor: colors.TileBgColor },
                  ]}
                  onPress={() => handleSelectionVoice(item, index)}
                >
                  <Text style={styles.voiceName}>{item.name}</Text>
                  <RadioButton
                    selected={item.isSelected}
                    onPress={() => handleSelectionVoice(item, index)}
                    label=""
                  />
                </TouchableOpacity>
              )}
            />
          )}
        </View>
      );
    },
    [colors, activeId],
  );

  return (
    <View style={styles.container}>
      {settingData.map((item, index) => (
        <View key={item.id}>{renderItem({ item, index })}</View>
      ))}
    </View>
  );
};

export default FlatListComponent;

const styles = StyleSheet.create({
  container: { flex: 1 },
  chatItem: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 15,
    marginHorizontal: 16,
    paddingVertical: 12,
    borderRadius: 8,
    paddingHorizontal: 10,
    height: 58,
  },
  itemRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    flex: 1,
  },
  title: {
    fontSize: 14,
    fontWeight: 'bold',
  },
  voiceItem: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    marginBottom: 15,
    borderRadius: 8,
    marginHorizontal: 16,
    height: 40,
    paddingLeft: 10,
  },
  voiceName: { color: '#000' },
});
