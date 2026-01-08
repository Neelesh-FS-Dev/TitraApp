import React, { createContext, useCallback, useContext, useReducer, useRef } from 'react';
import { Dimensions, View, StyleSheet } from 'react-native';
import { makeImageFromView, Image, Canvas, mix, vec, ImageShader, Circle, dist } from '@shopify/react-native-skia';
import { useDerivedValue, useSharedValue, withTiming } from 'react-native-reanimated';

const wait = (ms) => new Promise((resolve) => setTimeout(resolve, ms));

const { width, height } = Dimensions.get('window');
const corners = [vec(0, 0), vec(width, 0), vec(width, height), vec(0, height)];

const defaultValue = {
  colorScheme: 'light',
  overlay1: null,
  overlay2: null,
  active: false,
};

const ColorSchemeContext = createContext(null);

const colorSchemeReducer = (_, colorScheme) => colorScheme;

// --------------------------
// Hook
// --------------------------
export const useColorScheme = () => {
  const ctx = useContext(ColorSchemeContext);

  // ✅ Return default safe values if context not yet ready
  if (!ctx) {
    return {
      colorScheme: 'light',
      toggle: () => {},
      active: false,
    };
  }

  const { colorScheme, dispatch, ref, transition, circle, active } = ctx;

  const toggle = useCallback(
    async (x, y) => {
      const newColorScheme = colorScheme === 'light' ? 'dark' : 'light';

      dispatch({
        active: true,
        colorScheme,
        overlay1: null,
        overlay2: null,
      });

      circle.value = {
        x,
        y,
        r: Math.max(...corners.map((corner) => dist(corner, vec(x, y)))),
      };

      const overlay1 = await makeImageFromView(ref);
      dispatch({ active: true, colorScheme, overlay1, overlay2: null });
      await wait(10);

      dispatch({ active: true, colorScheme: newColorScheme, overlay1, overlay2: null });
      await wait(10);

      const overlay2 = await makeImageFromView(ref);
      dispatch({ active: true, colorScheme: newColorScheme, overlay1, overlay2 });

      const duration = 800;
      transition.value = 0;
      transition.value = withTiming(1, { duration });

      await wait(duration);

      dispatch({ active: false, colorScheme: newColorScheme, overlay1: null, overlay2: null });
    },
    [colorScheme, dispatch, ref, circle, transition]
  );

  return { colorScheme, toggle, active };
};

// --------------------------
// Provider
// --------------------------
export const ColorSchemeProvider = ({ children }) => {
  const transition = useSharedValue(0);
  const circle = useSharedValue({ x: 0, y: 0, r: 0 });

  const ref = useRef(null);
  const [{ colorScheme, overlay1, overlay2, active }, dispatch] = useReducer(
    colorSchemeReducer,
    defaultValue
  );

  const r = useDerivedValue(() => mix(transition.value, 0, circle.value.r));

  return (
    <View style={style.container}>
      <View style={style.subContainer} collapsable={false} ref={ref}>
        <ColorSchemeContext.Provider
          value={{
            colorScheme,
            overlay1,
            overlay2,
            dispatch,
            ref,
            transition,
            circle,
            active,
          }}
        >
          {children}
        </ColorSchemeContext.Provider>
      </View>

      {overlay1 && (
        <Canvas style={StyleSheet.absoluteFill} pointerEvents="none">
          <Image image={overlay1} x={0} y={0} width={width} height={height} />
          {overlay2 && (
            <Circle c={circle} r={r}>
              <ImageShader image={overlay2} x={0} y={0} width={width} height={height} fit="cover" />
            </Circle>
          )}
        </Canvas>
      )}
    </View>
  );
};

const style = StyleSheet.create({
  container: { flex: 1 },
  subContainer: { flex: 1 },
});
