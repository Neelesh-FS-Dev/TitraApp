// src/components/Button/index.tsx
import { useSelector } from 'react-redux';
import React from 'react';
import {
  StyleSheet,
  TouchableOpacity,
  GestureResponderEvent,
  StyleProp,
  TextStyle,
  ViewStyle,
} from 'react-native';
import { RootState } from '../../redux/store/store';
import useCustomTheme from '../../hooks/useCustomTheme';
import { FlexBox, FONTS, HeightStandards } from '../../theme/GlobalStyle';
import { Text } from '../../components';
import { CustomTheme } from '../../theme/Theme';

export type ButtonProps = {
  type?: 'filled' | 'simple' | 'dotted';
  text: string;
  onPress: (event: GestureResponderEvent) => void;
  containerStyle?: StyleProp<ViewStyle>;
  textStyle?: StyleProp<TextStyle>;
  isDisabled?: boolean;
};

const MainButton: React.FC<ButtonProps> = ({
  type = 'filled',
  text,
  onPress,
  containerStyle,
  textStyle,
  isDisabled = false,
}) => {
  const { theme } = useSelector((state: RootState) => state.theme);
  const { colors } = useCustomTheme();

  // Determine default button text color
  const defaultTextColor =
    type === 'filled'
      ? isDisabled
        ? colors.LightPrimary
        : theme === 'light'
        ? colors.White
        : colors.Black
      : theme === 'dark'
      ? colors.Black
      : colors.White;

  return (
    <TouchableOpacity
      disabled={isDisabled}
      onPress={onPress}
      style={StyleSheet.flatten([
        FlexBox.centerAlign as ViewStyle,
        getButtonStyle(colors, type, isDisabled),
        containerStyle,
      ])}
    >
      <Text
        text={text}
        textStyle={StyleSheet.flatten([
          FONTS.h18,
          {
            color:
              type === 'filled'
                ? theme == 'light'
                  ? colors.Black
                  : colors.Black
                : theme == 'dark'
                ? colors.Black
                : colors.Black,
          },
          textStyle,
        ])}
      />
    </TouchableOpacity>
  );
};

export default MainButton;

// Button background and border styles
const getButtonStyle = (
  colors: CustomTheme['colors'],
  type: ButtonProps['type'],
  isDisabled: boolean,
): ViewStyle => ({
  height: HeightStandards?.button,
  borderRadius: HeightStandards.borderRadius,
  borderWidth: HeightStandards.borderWidth,
  borderColor: isDisabled ? colors.LightPrimary : colors.Primary,
  marginTop: 10,
  width: '100%',
  backgroundColor:
    type === 'filled'
      ? isDisabled
        ? colors.LightPrimary
        : colors.Primary
      : 'transparent',
  borderStyle: type === 'dotted' ? 'dashed' : 'solid',
});
