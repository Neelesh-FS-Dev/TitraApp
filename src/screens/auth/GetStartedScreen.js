import {
  Image,
  ImageBackground,
  StatusBar,
  StyleSheet,
  View,
} from 'react-native';
import useCustomTheme from '../../hooks/useCustomTheme';
import { useNavigation } from '@react-navigation/native';
import { useSelector } from 'react-redux';
import { images } from '../../assets/images';
import { Button, Text } from '../../components';
import { strings } from '../../constants';
import { FONTS } from '../../theme/GlobalStyle';

const GetStartedScreen = () => {
  const { colors } = useCustomTheme();
  const navigation = useNavigation();
  const { theme } = useSelector(state => state.theme);

  return (
    <View
      testID="getStartedScreen"
      style={[styles.container, { backgroundColor: colors.White }]}
    >
      <StatusBar
        translucent={true}
        backgroundColor="transparent"
        barStyle="dark-content"
      />

      <ImageBackground
        source={images.GetStarted}
        style={StyleSheet.absoluteFillObject}
      >
        <View style={styles.content}>
          <View style={styles.topView} />

          <View style={styles.bottomView}>
            <Image
              source={images.Connected}
              style={{ width: '96%', height: 300 }}
              resizeMode="contain"
            />
            <Text
              text={strings.getStarted}
              textStyle={StyleSheet.flatten([
                FONTS.h18,
                styles.getStartedText,
                {
                  color: theme === 'light' ? colors.Black : colors.White,
                },
              ])}
            />

            <Button
              text={strings.Get_Started}
              onPress={() => {
                navigation.navigate(strings.LoginScreen);
              }}
            />
          </View>
        </View>
      </ImageBackground>
    </View>
  );
};

export default GetStartedScreen;

const styles = StyleSheet.create({
  container: {
    flex: 1,
  },
  content: {
    flex: 1,
  },
  topView: {
    flex: 0.5,
  },
  bottomView: {
    flex: 0.5,
    paddingHorizontal: 26,
  },
  getStartedText: {
    lineHeight: 22,
    marginTop: -50,
    marginBottom: 20,
  },
});
