import React, { useState } from 'react';
import {
	Modal,
	TouchableOpacity,
	StyleSheet,
	StatusBar,
	SafeAreaView,
	Dimensions,
	Animated,
	PanResponder
} from 'react-native';
import { Zoomable } from '@likashefqet/react-native-image-zoom';
import FastImage from '../Image';
import Ionicons from 'react-native-vector-icons/Ionicons';
import { GestureHandlerRootView } from 'react-native-gesture-handler';

const { width: screenWidth, height: screenHeight } = Dimensions.get('window');

interface FullScreenImageModalProps {
	visible: boolean;
	imageUri: string;
	onClose: () => void;
}

const FullScreenImageModal: React.FC<FullScreenImageModalProps> = ({
	visible,
	imageUri,
	onClose
}) => {
	const [showControls, setShowControls] = useState(true);
	const [fadeAnim] = useState(new Animated.Value(1));

	// Pan responder for swipe down to close
	const panResponder = PanResponder.create({
		onMoveShouldSetPanResponder: (evt, gestureState) => {
			// Only respond to vertical swipes
			return (
				Math.abs(gestureState.dy) > Math.abs(gestureState.dx) && Math.abs(gestureState.dy) > 10
			);
		},
		onPanResponderMove: (evt, gestureState) => {
			// Only handle downward swipes
			if (gestureState.dy > 0) {
				const opacity = Math.max(0.1, 1 - gestureState.dy / 300);
				fadeAnim.setValue(opacity);
			}
		},
		onPanResponderRelease: (evt, gestureState) => {
			if (gestureState.dy > 100 && gestureState.vy > 0.5) {
				// Close modal if swiped down significantly
				onClose();
			} else {
				// Reset opacity
				Animated.timing(fadeAnim, {
					toValue: 1,
					duration: 200,
					useNativeDriver: true
				}).start();
			}
		}
	});

	const toggleControls = () => {
		setShowControls(!showControls);
	};

	const handleClose = () => {
		Animated.timing(fadeAnim, {
			toValue: 0,
			duration: 200,
			useNativeDriver: true
		}).start(() => {
			onClose();
			// Reset animation for next time
			fadeAnim.setValue(1);
		});
	};

	return (
		<Modal
			visible={visible}
			transparent
			animationType='fade'
			statusBarTranslucent
			onRequestClose={handleClose}
		>
			<GestureHandlerRootView style={{ flex: 1 }}>
				<StatusBar backgroundColor='black' barStyle='light-content' />
				<SafeAreaView style={styles.container}>
					<Animated.View
						style={[styles.modalContainer, { opacity: fadeAnim }]}
						{...panResponder.panHandlers}
					>
					{/* Header Controls */}
					{showControls && (
						<TouchableOpacity style={styles.closeButton} onPress={handleClose}>
							<Ionicons name='close' size={24} color='#fff' />
						</TouchableOpacity>
					)}

					{/* Image Container */}
					<TouchableOpacity
						style={styles.imageContainer}
						activeOpacity={1}
						onPress={toggleControls}
					>
						<Zoomable
							minScale={1}
							maxScale={5}
							doubleTapScale={3}
							isPanEnabled
							isPinchEnabled
							isDoubleTapEnabled
							style={styles.zoomableContainer}
						>
							<FastImage uri={imageUri} style={styles.image} resizeMode='contain' />
						</Zoomable>
					</TouchableOpacity>

					{/* Bottom Controls */}
					{/* {showControls && (
						<Animated.View style={styles.bottomControls}>
							<TouchableOpacity style={styles.actionButton}>
								<Ionicons name='download-outline' size={24} color='#fff' />
							</TouchableOpacity>
							<TouchableOpacity style={styles.actionButton}>
								<Ionicons name='share-outline' size={24} color='#fff' />
							</TouchableOpacity>
							<TouchableOpacity style={styles.actionButton}>
								<Ionicons name='heart-outline' size={24} color='#fff' />
							</TouchableOpacity>
						</Animated.View>
					)} */}
				</Animated.View>
			</SafeAreaView>
			</GestureHandlerRootView>
		</Modal>
	);
};

const styles = StyleSheet.create({
	container: {
		flex: 1,
		backgroundColor: 'black'
	},
	modalContainer: {
		flex: 1,
		backgroundColor: 'black'
	},
	closeButton: {
		position: 'absolute',
		top: 40,
		right: 20,
		zIndex: 10,
		width: 40,
		height: 40,
		borderRadius: 20,
		backgroundColor: 'rgba(255,255,255,0.2)',
		justifyContent: 'center',
		alignItems: 'center'
	},
	imageContainer: {
		flex: 1,
		justifyContent: 'center',
		alignItems: 'center'
	},
	zoomableContainer: {
		width: screenWidth,
		height: screenHeight
	},
	image: {
		width: '100%',
		height: '100%'
	},
	bottomControls: {
		position: 'absolute',
		bottom: 0,
		left: 0,
		right: 0,
		flexDirection: 'row',
		justifyContent: 'space-around',
		paddingVertical: 20,
		paddingHorizontal: 40,
		backgroundColor: 'rgba(0,0,0,0.3)'
	},
	actionButton: {
		width: 50,
		height: 50,
		borderRadius: 25,
		backgroundColor: 'rgba(255,255,255,0.2)',
		justifyContent: 'center',
		alignItems: 'center'
	}
});

export default FullScreenImageModal;
