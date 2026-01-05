import Animated from 'react-native-reanimated';
import { Platform, Pressable, StyleSheet } from 'react-native';
import { useRef, useEffect } from 'react';
import { TFloatingModalItemProps } from './types';
import { getAnimatedItemStyles } from './animatedStyles';

const FloatingActionModalItem = ({ item, style, progress, onCloseModal }: TFloatingModalItemProps) => {
	const Icon = Animated.createAnimatedComponent(item.component);
	const closeTimeoutRef = useRef<NodeJS.Timeout | null>(null);

	const { animatedIcon, animatedText } = getAnimatedItemStyles({ progress });
	const MAX_FONT_UPSCALE_FACTOR = Platform.OS === 'ios' ? 1.5 : 1.3;

	// Cleanup timeout on unmount
	useEffect(() => {
		return () => {
			if (closeTimeoutRef.current) {
				clearTimeout(closeTimeoutRef.current);
			}
		};
	}, []);

	const handlePress = () => {
		// Clear any existing timeout to prevent multiple close calls
		if (closeTimeoutRef.current) {
			clearTimeout(closeTimeoutRef.current);
		}

		// Close modal immediately
		if (onCloseModal) {
			console.log('🔒 Closing modal immediately for:', item.label);
			onCloseModal();
		}

		// Call the onPress handler for this specific item after a brief delay
		// This allows the modal to start closing before opening pickers
		closeTimeoutRef.current = setTimeout(() => {
			if (item.onPress) {
				console.log('🟢 Calling onPress for:', item.label);
				item.onPress();
			} else {
				console.log('⚠️ No onPress handler for:', item.label);
			}
			closeTimeoutRef.current = null;
		}, 200);
	};

	return (
		<Pressable
			onPress={handlePress}
			style={({ pressed }) => [
				pressed && styles.touch,
				styles.itemContainer,
				style
			]}
		>
			<Animated.View style={[styles.iconContainer, { backgroundColor: item.color }, animatedIcon]}>
				<Icon name={item.name} color={'white'} size={20} />
			</Animated.View>
			<Animated.Text
				maxFontSizeMultiplier={MAX_FONT_UPSCALE_FACTOR}
				style={[styles.label, animatedText]}
			>
				{item.label}
			</Animated.Text>
		</Pressable>
	);
};

export default FloatingActionModalItem;

const styles = StyleSheet.create({
	itemContainer: {
		flexDirection: 'column',
		alignItems: 'center',
		gap: 8,
		
	},
	iconContainer: {
		width: 52,
		height: 52,
		borderRadius: 26,
		justifyContent: 'center',
		alignItems: 'center'
	},
	label: {
		fontSize: 11,
		color: '#333',
		textAlign: 'center'
	},
	touch: {
		backgroundColor: '#f0f0f0',
		borderRadius: 8
	}
});
