import {
  Image,
  StatusBar,
  StyleSheet,
  Text,
  TouchableOpacity,
  View,
} from 'react-native';
import React, { useState } from 'react';
import Animated, { FadeInDown, FadeOut } from 'react-native-reanimated';

import i18next from 'i18next';
import useCustomTheme from '../../hooks/useCustomTheme';
import { useNavigation } from '@react-navigation/native';
import { useAppSelector } from '../../redux/store/hooks';
import { Language_KEY, storage } from '../../utils/storage';
import { images } from '../../assets/images';
import { strings } from '../../constants';
import { FONTS } from '../../theme/GlobalStyle';
import { RadioButton } from '../../components';

const ChangeLanguageScreen = () => {
  const { colors } = useCustomTheme();
  const navigation = useNavigation();
  const currentLanguage = i18next.language;
  const { theme } = useAppSelector(state => state.theme);
  const [state, setState] = useState({
    english: currentLanguage == 'en' ? true : false,
    arabic: currentLanguage == 'ar' ? true : false,
  });

  console.log('Current language:', currentLanguage);

  const handleUpdateLanguage = language => {
    setState(prevState => ({
      ...prevState,
      english: language === 'english',
      arabic: language === 'arabic',
    }));
    storage.setItem(Language_KEY, language === 'english' ? 'en' : 'ar');
    i18next.changeLanguage(language === 'english' ? 'en' : 'ar');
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
          text={strings.Language}
          textStyle={[
            FONTS.h22,
            styles.headerText,
            { color: theme == 'light' ? colors.White : colors.Black },
          ]}
        />
      </View>

      <View style={styles.bottomView}>
        <TouchableOpacity
          onPress={() => {
            handleUpdateLanguage('english');
          }}
        >
          <Animated.View
            style={[styles.chatItem, { backgroundColor: colors.TileBgColor }]}
            entering={FadeInDown.delay((0 % 20) * 100).springify()}
            exiting={FadeOut}
          >
            <Text
              text={'English'}
              textStyle={[
                FONTS.h16,
                styles.headerText,
                { color: theme == 'light' ? colors.Black : colors.White },
              ]}
            />
            <RadioButton
              label={''}
              selected={state.english}
              onPress={function () {
                handleUpdateLanguage('english');
              }}
            />
          </Animated.View>
        </TouchableOpacity>

        <TouchableOpacity
          onPress={() => {
            handleUpdateLanguage('arabic');
          }}
        >
          <Animated.View
            style={[styles.chatItem, { backgroundColor: colors.TileBgColor }]}
            entering={FadeInDown.delay((0 % 20) * 100).springify()}
            exiting={FadeOut}
          >
            <Text
              text={'Arabic'}
              textStyle={[
                FONTS.h16,
                styles.headerText,
                { color: theme == 'light' ? colors.Black : colors.White },
              ]}
            />
            <RadioButton
              label={''}
              selected={state.arabic}
              onPress={function () {
                handleUpdateLanguage('arabic');
              }}
            />
          </Animated.View>
        </TouchableOpacity>
      </View>
    </View>
  );
};

export default ChangeLanguageScreen;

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
