import {
  View,
  TouchableOpacity,
  StyleSheet,
  Animated,
  ViewStyle,
  StyleProp,
} from 'react-native';
import MaterialIcons from 'react-native-vector-icons/MaterialIcons';
import React, { useEffect, useRef } from 'react';
import Text from '../Text';
import useCustomTheme from '../../hooks/useCustomTheme';
import { FlexBox, FONTS, HeightStandards } from '../../theme/GlobalStyle';

interface CustomCheckboxProps {
  label: string;
  checked: boolean;
  onPress: () => void;
  animationType?: 'scale' | 'rotate' | 'bounce' | 'zoomIn';
  containerStyle?: StyleProp<ViewStyle>;
  labelColor?: string;
}

const CustomCheckbox: React.FC<CustomCheckboxProps> = ({
  label,
  checked,
  onPress,
  animationType = 'scale',
  containerStyle,
  labelColor,
}) => {
  const { colors } = useCustomTheme();
  const animatedValue = useRef(new Animated.Value(0)).current;
  const Material = MaterialIcons as unknown as React.FC<{
    name: string;
    size: number;
    color: string;
  }>;

  useEffect(() => {
    Animated.timing(animatedValue, {
      toValue: checked ? 1 : 0,
      duration: 300,
      useNativeDriver: true,
    }).start();
  }, [checked]);

  const scale = animatedValue.interpolate({
    inputRange: [0, 1],
    outputRange: [0.8, 1],
  });
  const rotate = animatedValue.interpolate({
    inputRange: [0, 1],
    outputRange: ['0deg', '360deg'],
  });
  const translateY = animatedValue.interpolate({
    inputRange: [0, 1],
    outputRange: [10, 0],
  });
  const zoomIn = animatedValue.interpolate({
    inputRange: [0, 1],
    outputRange: [0.5, 1.2],
  });

  const animationStyles = () => {
    switch (animationType) {
      case 'rotate':
        return { transform: [{ rotate }] };
      case 'bounce':
        return { transform: [{ translateY }] };
      case 'zoomIn':
        return { transform: [{ scale: zoomIn }] };
      default:
        return { transform: [{ scale }] };
    }
  };

  const checkboxDynamicStyle: ViewStyle = {
    borderColor: colors.Primary,
    backgroundColor: checked ? colors.Primary : 'transparent',
  };
  return (
    <TouchableOpacity
      activeOpacity={0.95}
      onPress={onPress}
      style={[styles.container]}
    >
      <View
        style={[
          FlexBox.centerAlign as ViewStyle,
          checkboxDynamicStyle,
          styles.checkBox,
          containerStyle,
        ]}
      >
        <Animated.View style={[animationStyles(), { opacity: animatedValue }]}>
          <Material name="check" size={20} color="white" />
        </Animated.View>
      </View>
      <Text
        text={label}
        textStyle={[FONTS.h18, { color: labelColor || colors.Black }]}
      />
    </TouchableOpacity>
  );
};

const styles = StyleSheet.create({
  container: {
    marginVertical: 10,
  },
  checkBox: {
    height: 24,
    width: 24,
    borderRadius: 4,
    borderWidth: HeightStandards.borderWidth,

    marginRight: 10,
  },
});

export default CustomCheckbox;
