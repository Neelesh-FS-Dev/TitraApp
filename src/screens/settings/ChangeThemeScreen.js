import {
  Image,
  StatusBar,
  StyleSheet,
  TouchableOpacity,
  useColorScheme,
  View,
} from 'react-native';
import React, { useEffect, useState } from 'react';
import Animated, { FadeInDown, FadeOut } from 'react-native-reanimated';

import { Gesture, GestureDetector } from 'react-native-gesture-handler';
import ReactNativeHapticFeedback from 'react-native-haptic-feedback';
import useCustomTheme from '../../hooks/useCustomTheme';
import { useNavigation } from '@react-navigation/native';
import { useAppDispatch, useAppSelector } from '../../redux/store/hooks';
import { setTheme, useSystemTheme } from '../../redux/slices/themeSlice';
import { images } from '../../assets/images';
import { RadioButton, Text } from '../../components';
import { strings } from '../../constants';
import { FONTS } from '../../theme/GlobalStyle';

const ChangeThemeScreen = () => {
  const { colors } = useCustomTheme();
  const navigation = useNavigation();
  const { toggle, active } = useColorScheme();
  const { theme, isSystemTheme } = useAppSelector(state => state.theme);
  const dispatch = useAppDispatch();
  const [state, setState] = useState({
    lightTheme: false,
    darkTheme: false,
    systemTheme: false,
  });

  const pan = Gesture.Pan()
    .runOnJS(true)
    .onBegin(e => {
      if (!active) {
        ReactNativeHapticFeedback.trigger('impactLight', {
          enableVibrateFallback: true,
          ignoreAndroidSystemSettings: false,
        });
        toggle(e.absoluteX, e.absoluteY);
      }
    });

  useEffect(() => {
    if (theme == 'light' && !isSystemTheme) {
      handleUpdateState('lightTheme', true);
    } else if (theme == 'dark' && !isSystemTheme) {
      handleUpdateState('darkTheme', true);
    } else {
      handleUpdateState('systemTheme', true);
    }
  }, [theme, isSystemTheme]);

  const handleUpdateState = (field, value) => {
    setState(prevState => {
      if (prevState[field] === value) {
        return prevState;
      }

      const resetState = Object.keys(prevState).reduce((acc, key) => {
        acc[key] = false;
        return acc;
      }, {});

      return {
        ...resetState,
        [field]: value,
      };
    });

    if (field == 'lightTheme') {
    } else if (field == 'darkTheme') {
      dispatch(setTheme('dark'));
    } else {
      dispatch(useSystemTheme());
    }
  };

  return (
    <View style={[styles.container]}>
      <StatusBar
        translucent
        backgroundColor="transparent"
        barStyle="light-content"
      />
      <View style={[styles.topView, { backgroundColor: colors.Primary }]}>
        <TouchableOpacity
          hitSlop={styles.hitSlop}
          style={styles.backButton}
          onPress={() => navigation.goBack()}
        >
          <Image
            source={images.Back}
            style={{ width: 20, height: 20 }}
            resizeMode="contain"
          />
        </TouchableOpacity>
        <Text
          text={strings.Theme}
          textStyle={[
            FONTS.h22,
            styles.headerText,
            { color: theme == 'light' ? colors.White : colors.Black },
          ]}
        />
      </View>
      <GestureDetector gesture={pan}>
        <View style={styles.bottomView}>
          <TouchableOpacity
            onPress={() => {
              handleUpdateState('lightTheme', true);
            }}
          >
            <Animated.View
              style={[styles.chatItem, { backgroundColor: colors.TileBgColor }]}
              entering={FadeInDown.delay((0 % 20) * 50).springify()}
              exiting={FadeOut}
            >
              <Text
                text={'Light Theme'}
                textStyle={[
                  FONTS.h16,
                  styles.headerText,
                  { color: theme == 'light' ? colors.Black : colors.White },
                ]}
              />
              <RadioButton
                label={''}
                selected={state.lightTheme}
                onPress={function () {
                  handleUpdateState('lightTheme', true);
                }}
              />
            </Animated.View>
          </TouchableOpacity>

          <TouchableOpacity
            onPress={() => {
              handleUpdateState('darkTheme', true);
            }}
          >
            <Animated.View
              style={[styles.chatItem, { backgroundColor: colors.TileBgColor }]}
              entering={FadeInDown.delay((0 % 10) * 100).springify()}
              exiting={FadeOut}
            >
              <Text
                text={'Dark Theme'}
                textStyle={[
                  FONTS.h16,
                  styles.headerText,
                  { color: theme == 'light' ? colors.Black : colors.White },
                ]}
              />
              <RadioButton
                label={''}
                selected={state.darkTheme}
                onPress={function () {
                  handleUpdateState('darkTheme', true);
                }}
              />
            </Animated.View>
          </TouchableOpacity>

          <TouchableOpacity
            onPress={() => {
              handleUpdateState('systemTheme', true);
            }}
          >
            <Animated.View
              style={[styles.chatItem, { backgroundColor: colors.TileBgColor }]}
              entering={FadeInDown.delay((0 % 10) * 50).springify()}
              exiting={FadeOut}
            >
              <Text
                text={'System Theme'}
                textStyle={[
                  FONTS.h16,
                  styles.headerText,
                  { color: theme == 'light' ? colors.Black : colors.White },
                ]}
              />
              <RadioButton
                label={''}
                selected={state.systemTheme}
                onPress={function () {
                  handleUpdateState('systemTheme', true);
                }}
              />
            </Animated.View>
          </TouchableOpacity>
        </View>
      </GestureDetector>
    </View>
  );
};

export default ChangeThemeScreen;

const styles = StyleSheet.create({
  container: { flex: 1 },
  topView: {
    height: 125,
    borderBottomLeftRadius: 15,
    borderBottomRightRadius: 15,
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 16,
    paddingTop: 40,
  },
  backButton: { padding: 8 },
  hitSlop: { top: 20, bottom: 20, left: 20, right: 20 },
  headerText: { marginLeft: 5 },
  chatItem: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 15,
    marginHorizontal: 16,
    paddingVertical: 12,
    backgroundColor: 'rgba(0, 0, 0, 0.03)',
    borderRadius: 8,
    paddingHorizontal: 10,
    justifyContent: 'space-between',
    height: 58,
  },
  bottomView: { flex: 1, paddingTop: 20 },
});
