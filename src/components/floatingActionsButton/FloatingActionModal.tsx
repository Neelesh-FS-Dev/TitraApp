import { useState } from 'react';
import { View } from 'react-native';
import Animated, { useAnimatedProps } from 'react-native-reanimated';
import { StyleSheet, LayoutChangeEvent } from 'react-native';
import { INITIAL_DIMENSIONS } from './data';
import { getAnimatedContainerStyles } from './animatedStyles';
import FloatingActionModalItem from './FloatingActionModalItem';
import { TFloatingActionModalProps, TFloatingModalDimensions } from './types';
import { height, width } from '@src/theme/scaling';
import Colors from '@src/theme/Colors';

const FloatingActionModal = ({ progress, style, actions, onCloseModal }: TFloatingActionModalProps) => {
	const [dimensions, setDimensions] = useState<TFloatingModalDimensions>(INITIAL_DIMENSIONS);

	const onLayout = (e: LayoutChangeEvent) => {
		if (dimensions.height === 0) {
			setDimensions({
				height: e.nativeEvent.layout.height,
				width: e.nativeEvent.layout.width - (width - 70)
			});
		}
	};

	const { animatedContainer } = getAnimatedContainerStyles({
		dimensions,
		progress
	});

	const animatedProps = useAnimatedProps(() => ({
		pointerEvents: progress.value < 0.2 ? ('none' as const) : ('auto' as const)
	}));

	return (
		<Animated.View 
			onLayout={onLayout} 
			style={[styles.container, animatedContainer, style]} 
			animatedProps={animatedProps}
			onTouchStart={(e) => {
				// Prevent touch events from bubbling to parent
				e.stopPropagation();
			}}
		>
			<View
				style={{
					height: '100%',
					width: width - 50,
					borderRadius: 10,
					backgroundColor: Colors.bubble,
					padding: 16,
					
				}}
			>
				<View style={styles.gridContainer}>
					{actions.map((action, key) => (
						<FloatingActionModalItem
							key={`action-${key}`}
							item={action}
							progress={progress}
							style={styles.itemContainer}
							onCloseModal={onCloseModal}
						/>
					))}
				</View>
			</View>
		</Animated.View>
	);
};

export default FloatingActionModal;

const styles = StyleSheet.create({
	container: {
		backgroundColor: '#F2F2F2',
		height: 220, 
		
	},
	gridContainer: {
		flexDirection: 'row',
		flexWrap: 'wrap',
		justifyContent: 'flex-start',
		alignItems: 'flex-start'
	},
	itemContainer: {
		width: '32%',
		paddingVertical: 10,
		alignItems: 'center'
	}
});
