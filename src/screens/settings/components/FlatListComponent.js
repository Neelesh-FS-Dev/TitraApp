import React, { useCallback, useState } from 'react';
import { StyleSheet, Text, View, TouchableOpacity, Image } from 'react-native';
import Animated, {
  FadeInDown,
  FadeOut,
  useSharedValue,
  useAnimatedStyle,
  withTiming,
} from 'react-native-reanimated';
import { useNavigation } from '@react-navigation/native';

// adjust imports to your project
import { images } from '../assets/images';
import { useCustomTheme } from '../theme/useCustomTheme';
import { strings } from '../constants/strings';

/* -------------------------------------------------------------------------- */
/*                                   DATA                                     */
/* -------------------------------------------------------------------------- */

const settingData = [
  {
    id: '1',
    title: 'My Profile',
    desc: 'View Profile',
    image: images.account,
  },
  {
    id: '2',
    title: 'Chat setting',
    desc: 'Chat Visibility, offline reading',
    image: images.chatSetting,
  },
  {
    id: '3',
    title: 'Change Theme',
    desc: 'Switch to different themes',
    image: images.privacy,
  },
  {
    id: '4',
    title: 'Delete Account',
    desc: 'Goodbye, forever?',
    image: images.privacy,
  },
  {
    id: '5',
    title: 'Log out',
    desc: 'See you next time!',
    image: images.privacy,
  },
];

/* -------------------------------------------------------------------------- */
/*                                COMPONENT                                   */
/* -------------------------------------------------------------------------- */

const FlatListComponent = ({ onLogoutPress, onDeletePress }) => {
  const navigation = useNavigation();
  const { colors } = useCustomTheme();

  const [activeId, setActiveId] = useState(null);
  const glowScale = useSharedValue(1);

  const handlePress = id => {
    setActiveId(id);

    glowScale.value = withTiming(1.1, { duration: 200 }, () => {
      glowScale.value = withTiming(1, { duration: 200 });
    });

    setTimeout(() => {
      switch (id) {
        case '1':
          navigation.navigate(strings.MyProfileScreen);
          break;
        case '2':
          navigation.navigate(strings.ChatSettingScreen);
          break;
        case '3':
          navigation.navigate(strings.ChangeThemeScreen);
          break;
        case '4':
          onDeletePress?.();
          break;
        case '5':
          onLogoutPress?.();
          break;
        default:
          break;
      }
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
        <Animated.View
          key={item.id}
          style={[styles.chatItem, { backgroundColor: colors.TileBgColor }]}
          entering={FadeInDown.delay(index * 80).springify()}
          exiting={FadeOut}
        >
          <Animated.View style={[styles.itemRow, animatedStyle]}>
            <TouchableOpacity
              style={styles.itemRow}
              activeOpacity={0.7}
              onPress={() => handlePress(item.id)}
            >
              <View style={styles.itemLeft}>
                {/* LEFT ICON */}
                <Image source={item.image} style={{ width: 35, height: 35 }} />

                <View style={styles.itemTextContainer}>
                  <Text style={[styles.title, { color: colors.Primary }]}>
                    {item.title}
                  </Text>
                  <Text style={[styles.desc, { color: colors.BlackA }]}>
                    {item.desc}
                  </Text>
                </View>
              </View>

              {/* RIGHT ICON */}
              <Image source={images.cross} style={{ width: 16, height: 16 }} />
            </TouchableOpacity>
          </Animated.View>
        </Animated.View>
      );
    },
    [activeId, colors],
  );

  return (
    <View style={styles.container}>
      {settingData.map((item, index) => renderItem({ item, index }))}
    </View>
  );
};

export default FlatListComponent;

/* -------------------------------------------------------------------------- */
/*                                   STYLES                                   */
/* -------------------------------------------------------------------------- */

const styles = StyleSheet.create({
  container: {
    flex: 1,
  },
  chatItem: {
    marginBottom: 15,
    paddingHorizontal: 10,
    paddingVertical: 12,
    borderRadius: 8,
  },
  itemRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  itemLeft: {
    flexDirection: 'row',
    alignItems: 'center',
    flex: 1,
  },
  itemTextContainer: {
    marginLeft: 20,
  },
  title: {
    fontSize: 14,
    fontWeight: 'bold',
  },
  desc: {
    fontSize: 10,
    marginTop: 4,
  },
});
