import React, {
  useEffect,
  useRef,
  useImperativeHandle,
  forwardRef,
  ReactNode,
} from 'react';
import {
  Animated,
  Dimensions,
  PanResponder,
  StyleSheet,
  View,
  TouchableWithoutFeedback,
} from 'react-native';

const { height: SCREEN_HEIGHT } = Dimensions.get('window');

export type SmoothSheetRef = {
  close: () => void;
};

type Props = {
  isVisible: boolean;
  onClose: () => void;
  snapPoint?: number; // Between 0.25 and 1
  borderTopLeftRadius?: number;
  borderTopRightRadius?: number;
  paddingHorizontal?: number;
  backgroundColor?: string;
  children: ReactNode;
};

const SmoothSheet = forwardRef<SmoothSheetRef, Props>(
  (
    {
      isVisible,
      onClose,
      snapPoint = 0.25,
      children,
      borderTopLeftRadius = 20,
      borderTopRightRadius = 20,
      paddingHorizontal = 15,
      backgroundColor = '#FFFFFF',
    },
    ref,
  ) => {
    const translateY = useRef(new Animated.Value(SCREEN_HEIGHT)).current;
    const backdropOpacity = useRef(new Animated.Value(0)).current;
    const currentSnapYRef = useRef(SCREEN_HEIGHT * (1 - snapPoint));

    useImperativeHandle(ref, () => ({
      close: () => closeSheet(),
    }));

    const panResponder = useRef(
      PanResponder.create({
        onMoveShouldSetPanResponder: (_, gestureState) =>
          Math.abs(gestureState.dy) > 5,
        onPanResponderMove: (_, gestureState) => {
          if (gestureState.dy > 0) {
            translateY.setValue(currentSnapYRef.current + gestureState.dy);
          }
        },
        onPanResponderRelease: (_, gestureState) => {
          if (gestureState.dy > 100) {
            closeSheet();
          } else {
            openSheet();
          }
        },
      }),
    ).current;

    const openSheet = () => {
      Animated.parallel([
        Animated.timing(translateY, {
          toValue: currentSnapYRef.current,
          duration: 300,
          useNativeDriver: true,
        }),
        Animated.timing(backdropOpacity, {
          toValue: 0.4,
          duration: 300,
          useNativeDriver: true,
        }),
      ]).start();
    };

    const closeSheet = () => {
      Animated.parallel([
        Animated.timing(translateY, {
          toValue: SCREEN_HEIGHT,
          duration: 300,
          useNativeDriver: true,
        }),
        Animated.timing(backdropOpacity, {
          toValue: 0,
          duration: 300,
          useNativeDriver: true,
        }),
      ]).start(() => {
        onClose();
      });
    };

    useEffect(() => {
      const newSnapY = SCREEN_HEIGHT * (1 - snapPoint);
      currentSnapYRef.current = newSnapY;

      if (isVisible) {
        Animated.timing(translateY, {
          toValue: newSnapY,
          duration: 200,
          useNativeDriver: true,
        }).start();
      }
    }, [snapPoint]);

    useEffect(() => {
      if (isVisible) {
        openSheet();
      } else {
        closeSheet();
      }
    }, [isVisible]);

    if (!isVisible) return null;

    return (
      <View style={StyleSheet.absoluteFill}>
        <TouchableWithoutFeedback onPress={closeSheet}>
          <Animated.View
            style={[
              StyleSheet.absoluteFill,
              styles.backdrop,
              { opacity: backdropOpacity },
            ]}
          />
        </TouchableWithoutFeedback>

        <Animated.View
          style={[
            styles.sheet,
            {
              transform: [{ translateY }],
              borderTopLeftRadius,
              borderTopRightRadius,
              paddingHorizontal,
              backgroundColor: backgroundColor,
            },
          ]}
          {...panResponder.panHandlers}
        >
          <View style={styles.handle} />
          <View style={styles.content}>{children}</View>
        </Animated.View>
      </View>
    );
  },
);

SmoothSheet.displayName = 'SmoothSheet';

const styles = StyleSheet.create({
  sheet: {
    position: 'absolute',
    bottom: 0,
    height: SCREEN_HEIGHT,
    width: '100%',
    backgroundColor: '#fff',
    paddingTop: 10,
    elevation: 10,
  },
  backdrop: {
    backgroundColor: 'black',
  },
  handle: {
    width: 50,
    height: 6,
    backgroundColor: '#ccc',
    alignSelf: 'center',
    borderRadius: 10,
    marginBottom: 10,
  },
  content: {
    paddingBottom: 20,
  },
});

export default SmoothSheet;
