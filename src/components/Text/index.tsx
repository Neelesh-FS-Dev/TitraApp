import { StyleProp, Text, TextStyle } from 'react-native';
import { useTranslation } from 'react-i18next';
import React from 'react';

type CustomTextProps = {
	text: string;
	textStyle?: StyleProp<TextStyle>;
};

const CustomText: React.FC<CustomTextProps> = ({ text, textStyle, ...props }) => {
	const { t } = useTranslation();
	const translatedText = t(text);
	return (
		<Text style={textStyle} {...props}>
			{translatedText}
		</Text>
	);
};

export default CustomText;
