import React, { useEffect } from 'react';
import { StyleSheet } from 'react-native';
import Animated, {
	useSharedValue,
	useAnimatedStyle,
	withRepeat,
	withTiming
} from 'react-native-reanimated';

const Skelton = ({
	width,
	height,
	borderRadius
}: {
	width: number;
	height: number;
	borderRadius: number;
}) => {
	const opacity = useSharedValue(0.3);

	useEffect(() => {
		opacity.value = withRepeat(withTiming(1, { duration: 1000 }), -1, true);
	}, []);

	const animatedStyle = useAnimatedStyle(() => ({
		opacity: opacity.value
	}));

	return (
		<Animated.View style={[styles.skeletonBase, { width, height, borderRadius }, animatedStyle]} />
	);
};

export default Skelton;

const styles = StyleSheet.create({
	skeletonBase: {
		backgroundColor: '#e0e0e0',
		borderRadius: 4,
		marginVertical: 4
	}
});
