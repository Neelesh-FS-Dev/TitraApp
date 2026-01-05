import React from 'react';
import { Animated, Easing, Pressable, StyleSheet, View, ViewStyle } from 'react-native';

interface SimpleToggleProps {
	defaultValue?: boolean;
	onChangeValue: (value: boolean) => void;
	SIZE?: number;
	thumbColor?: string;
	backGroundOffColor?: string;
	backGroundOnColor?: string;
}

const SimpleToggle: React.FC<SimpleToggleProps> = ({
	defaultValue = false,
	onChangeValue,
	SIZE = 60,
	thumbColor,
	backGroundOffColor,
	backGroundOnColor
}) => {
	const [togglerIOSActive, setTogglerIOSActive] = React.useState(defaultValue);
	const animIOSRef = React.useRef(new Animated.Value(0)).current;

	const animateIOS = () => {
		setTogglerIOSActive((cur) => !cur);
		onChangeValue(!togglerIOSActive);
	};

	React.useEffect(() => {
		Animated.timing(animIOSRef, {
			toValue: togglerIOSActive ? SIZE / 2 - 2 : 0,
			duration: 200,
			easing: Easing.linear,
			useNativeDriver: true
		}).start();
	}, [togglerIOSActive]);

	const containerStyle: ViewStyle = {
		...styles.container,
		width: SIZE,
		height: SIZE / 2,
		borderRadius: SIZE / 4,
		paddingHorizontal: SIZE / 30,
		backgroundColor: togglerIOSActive
			? backGroundOnColor || '#000'
			: backGroundOffColor || 'rgba(0,0,0,0.1)'
	};

	const thumbStyle: ViewStyle = {
		...styles.thumb,
		width: SIZE / 2 - 4,
		height: SIZE / 2 - 4,
		borderRadius: (SIZE / 2 - 4) / 2,
		backgroundColor: thumbColor || 'white',
		transform: [{ translateX: animIOSRef }]
	};

	return (
		<Pressable onPress={animateIOS}>
			<View style={containerStyle}>
				<Animated.View style={thumbStyle} />
			</View>
		</Pressable>
	);
};

const styles = StyleSheet.create({
	container: {
		justifyContent: 'center'
	},
	thumb: {}
});

export default SimpleToggle;
