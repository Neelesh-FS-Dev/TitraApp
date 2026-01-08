import React, { useEffect, useRef } from 'react';
import { Animated, StyleSheet, Image } from 'react-native';

interface AnimatedReactionProps {
	emoji: string;
	isCurrentUser: boolean;
}

const AnimatedReaction: React.FC<AnimatedReactionProps> = ({ emoji, isCurrentUser }) => {
	const scaleAnim = useRef(new Animated.Value(0)).current;

	useEffect(() => {
		Animated.spring(scaleAnim, {
			toValue: 1,
			friction: 5,
			tension: 60,
			useNativeDriver: true
		}).start();
	}, [scaleAnim]);

	return (
		<Animated.View
			style={[
				styles.container,
				isCurrentUser ? styles.alignRight : styles.alignLeft,
				{ transform: [{ scale: scaleAnim }] }
			]}
		>
			<Image style={styles.emoji} source={emoji} />
		</Animated.View>
	);
};

export default AnimatedReaction;

const styles = StyleSheet.create({
	container: {
		backgroundColor: '#fff',
		borderRadius: 18,
		paddingHorizontal: 8,
		paddingVertical: 4,
		elevation: 3,
		shadowColor: '#000',
		shadowOffset: { width: 0, height: 1 },
		shadowOpacity: 0.2,
		shadowRadius: 2,
		marginHorizontal: 10,
		marginBottom: 5,
		marginTop: -5
	},
	emoji: {
		height: 15,
		width: 15
	},
	alignRight: {
		alignSelf: 'flex-end'
	},
	alignLeft: {
		alignSelf: 'flex-start'
	}
});
