import React from 'react';
import { Gesture, GestureDetector } from 'react-native-gesture-handler';
import Animated, {
	useSharedValue,
	useAnimatedStyle,
	withSpring,
	runOnJS
} from 'react-native-reanimated';
import { Message } from '@src/types/chat';

interface Props {
	children: React.ReactNode;
	message: Message;
	onSwipe: (msg: Message) => void;
	disabled?: boolean;
}

const SwipeableMessage: React.FC<Props> = ({ children, message, onSwipe, disabled = false }) => {
	const translateX = useSharedValue(0);

	const panGesture = Gesture.Pan()
		.enabled(!disabled)
		.onUpdate((event) => {
			if (event.translationX > 0) {
				translateX.value = event.translationX;
			}
		})
		.onEnd(() => {
			if (translateX.value > 40 && !disabled) {
				runOnJS(onSwipe)(message);
			}
			translateX.value = withSpring(0);
		})
		.activeOffsetX(10)
		.failOffsetY([-5, 5]);

	const animatedStyle = useAnimatedStyle(() => ({
		transform: [{ translateX: translateX.value }]
	}));

	return (
		<GestureDetector gesture={panGesture}>
			<Animated.View style={animatedStyle}>{children}</Animated.View>
		</GestureDetector>
	);
};

export default SwipeableMessage;
