// src/components/Text/index.tsx
import React from 'react';
import {
  Text as RNText,
  TextProps,
  StyleProp,
  TextStyle,
} from 'react-native';
import { useTranslation } from 'react-i18next';

type CustomTextProps = TextProps & {
  text?: string;
  textStyle?: StyleProp<TextStyle>;
};

const CustomText: React.FC<CustomTextProps> = ({
  text,
  textStyle,
  style,
  children,
  ...rest
}) => {
  const { t } = useTranslation();

  return (
    <RNText
      {...rest}
      allowFontScaling={false}
      style={[style, textStyle]} // textStyle last → overrides everything
    >
      {text ? t(text) : children}
    </RNText>
  );
};

export default CustomText;
