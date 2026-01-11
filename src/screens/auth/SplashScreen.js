import {
  Blur,
  Canvas,
  Fill,
  Group,
  LinearGradient,
  RadialGradient,
  RoundedRect,
  vec,
} from '@shopify/react-native-skia';
import { Dimensions, StyleSheet, View } from 'react-native';
import useCustomTheme from '../../hooks/useCustomTheme';
import { useAppDispatch } from '../../redux/store/hooks';
import { useNavigation } from '@react-navigation/native';
import { useCallback, useEffect } from 'react';
import { Call_KEY, storage, User_KEY } from '../../utils/storage';
import { setCredentials } from '../../redux/slices/authSlice';
import NavigationService from '@src/navigation/NavigationService';
import { strings } from '../../constants';
import {
  Extrapolation,
  interpolate,
  SensorType,
  useAnimatedSensor,
  useDerivedValue,
} from 'react-native-reanimated';
import { ReactNativeLogo } from './TitraLogo';
import { Text } from '../../components';

const CanvasSize = {
  width: 500,
  height: 500,
};

const CanvasCenter = vec(CanvasSize.width / 2, CanvasSize.height / 2);

const { width: windowWidth, height: windowHeight } = Dimensions.get('window');

const SquareSize = 170;

const App = () => {
  const { colors } = useCustomTheme();
  const dispatch = useAppDispatch();
  const navigation = useNavigation();

  useEffect(() => {
    const checkUserState = async () => {
      const userData = await storage.getItem(User_KEY);
      const callData = await storage.getItem(Call_KEY);

      setTimeout(() => {
        if (userData) {
          const user = JSON.parse(userData);
          dispatch(setCredentials(user));

          if (callData) {
            const call = JSON.parse(callData);
            NavigationService.navigate(strings.ActiveCallScreen, {
              chatData: call,
            });
          } else {
            navigation.reset({
              index: 0,
              routes: [{ name: strings.BottomTab }],
            });
          }
        } else {
          navigation.reset({
            index: 0,
            routes: [{ name: strings.GetStartedScreen }],
          });
        }
      }, 1000);
    };

    checkUserState();
  }, [navigation, dispatch]);

  const deviceRotation = useAnimatedSensor(SensorType.ROTATION, {
    interval: 20,
  });

  const rotateY = useDerivedValue(() => {
    const { roll } = deviceRotation.sensor.value;
    return interpolate(
      roll,
      [-1, 0, 1],
      [Math.PI / 8, 0, -Math.PI / 8],
      Extrapolation.CLAMP,
    );
  });

  const rotationGravity = useAnimatedSensor(SensorType.GRAVITY, {
    interval: 20,
  });

  const rotateX = useDerivedValue(() => {
    const { z } = rotationGravity.sensor.value;
    return interpolate(
      z,
      [-10, -6, -1],
      [-Math.PI / 8, 0, Math.PI / 8],
      Extrapolation.CLAMP,
    );
  });

  const rTransform = useDerivedValue(() => {
    return [
      { perspective: 200 },
      { rotateY: rotateY.value },
      { rotateX: rotateX.value },
    ];
  });

  const GoodOldSquare = useCallback(({ children }) => {
    return (
      <RoundedRect
        x={CanvasSize.width / 2 - SquareSize / 2}
        y={CanvasSize.height / 2 - SquareSize / 2}
        width={SquareSize}
        height={SquareSize}
        color="#FFF"
        r={35}
      >
        {children}
      </RoundedRect>
    );
  }, []);

  return (
    <View style={styles.fill}>
      <Canvas style={StyleSheet.absoluteFill}>
        <Fill>
          <RadialGradient
            c={vec(windowWidth / 2, windowHeight / 2)}
            r={windowWidth / 1.5}
            colors={['#FFF', '#FFF']}
          />
          <Blur blur={50} />
        </Fill>
      </Canvas>

      <View style={styles.container}>
        <Canvas
          style={{
            height: CanvasSize.height,
            width: CanvasSize.width,
          }}
        >
          <Group origin={CanvasCenter} transform={rTransform}>
            <Group>
              <GoodOldSquare />
              <GoodOldSquare>
                <LinearGradient
                  start={vec(0, 0)}
                  end={vec(0, CanvasSize.height / 1.8)}
                  colors={['#FFF', '#FFF']}
                />
                <Blur blur={10} />
              </GoodOldSquare>
            </Group>

            <ReactNativeLogo canvasSize={CanvasSize} />
          </Group>
        </Canvas>

        <Text style={{ color: colors.Primary }}>Live Url</Text>
      </View>
    </View>
  );
};

const styles = StyleSheet.create({
  fill: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
  },
  container: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
  },
});

export default App;
