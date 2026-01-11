import { StatusBar, StyleSheet, TouchableOpacity, View } from 'react-native';
import React from 'react';
import useCustomTheme from '@src/hooks/useCustomTheme';
import { useNavigation } from '@react-navigation/native';
import { images } from '@src/assets/images';
import { Text } from '@src/components';
import { strings } from '@src/constants';
import { FONTS } from '@src/theme/GlobalStyle';
import SettingList from './components/SettingList.js';
import { useAppSelector } from '@src/redux/store/hooks';
import { RootState } from '@src/redux/store/store';

const ChatSettingScreen = () => {
  const { colors } = useCustomTheme();
  const navigation = useNavigation();
  const { theme } = useAppSelector((state: RootState) => state.theme);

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
          <images.Back width={20} height={20} />
        </TouchableOpacity>
        <Text
          text={strings.Chat_Setting}
          textStyle={[
            FONTS.h22,
            styles.headerText,
            { color: theme == 'light' ? colors.White : colors.Black },
          ]}
        />
      </View>
      <View style={styles.bottomView}>
        <SettingList />
      </View>
    </View>
  );
};

export default ChatSettingScreen;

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
  bottomView: { flex: 1, paddingTop: 20 },
});
