import React, { useEffect, useRef } from 'react';
import {
	Animated,
	TouchableOpacity,
	View,
	StyleSheet,
	ViewStyle,
	StyleProp,
	TextStyle
} from 'react-native';
import Text from '@src/components/Text';
import { FlexBox, FONTS, HeightStandards } from '@src/theme/GlobalStyle';
import useCustomTheme from '@src/hooks/useCustomTheme';

// Define the types for the component props
interface RadioButtonProps {
	label: string;
	selected: boolean;
	onPress: () => void;
	outerSize?: number;
	innerSize?: number;
	borderThikness?: number;
	borderColor?: string;
	filledColor?: string;
	textStyle?: StyleProp<TextStyle>;
}

const RadioButton: React.FC<RadioButtonProps> = ({
	label,
	selected,
	onPress,
	outerSize = 24,
	innerSize = 14,
	borderThikness,
	borderColor,
	filledColor,
	textStyle
}) => {
	const { colors } = useCustomTheme();
	const animatedValue = useRef(new Animated.Value(0)).current;

	useEffect(() => {
		Animated.timing(animatedValue, {
			toValue: selected ? 1 : 0,
			duration: 300,
			useNativeDriver: true
		}).start();
	}, [selected, animatedValue]);

	const scale = animatedValue.interpolate({
		inputRange: [0, 1],
		outputRange: [0, 1]
	});

	const opacity = animatedValue.interpolate({
		inputRange: [0, 1],
		outputRange: [0, 1]
	});

	const radioBorderColor = borderColor || colors.Primary;
	const circleFillColor = filledColor || colors.Primary;
	const borderThik = borderThikness || HeightStandards.borderWidth;

	return (
		<TouchableOpacity
			onPress={onPress}
			style={[FlexBox.flexRowAlign as ViewStyle, styles.container]}
		>
			<View
				style={[
					styles.outerCircle,
					{
						height: outerSize,
						width: outerSize,
						borderRadius: outerSize / 2,
						borderWidth: borderThik,
						borderColor: radioBorderColor
					}
				]}
			>
				<Animated.View
					style={[
						styles.innerCircle,
						{
							height: innerSize,
							width: innerSize,
							borderRadius: innerSize / 2,
							backgroundColor: circleFillColor,
							transform: [{ scale }],
							opacity
						}
					]}
				/>
			</View>
			<Text
				text={label}
				textStyle={StyleSheet.flatten([FONTS.h18, { color: colors.Black }, textStyle])}
			/>
		</TouchableOpacity>
	);
};

const styles = StyleSheet.create({
	container: {
		marginVertical: 10
	},
	outerCircle: {
		...(FlexBox.centerAlign as ViewStyle),
		marginRight: 10
	},
	innerCircle: {
		position: 'relative'
	}
});

export default RadioButton;
