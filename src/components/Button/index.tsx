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
import { CustomTheme } from '../../theme/Theme';
import { Text } from '../../components';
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
                  ? colors.White
                  : colors.Black
                : theme == 'dark'
                ? colors.Black
                : colors.White,
          },
          textStyle,
        ])}
      />
    </TouchableOpacity>
  );
};

export default MainButton;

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
