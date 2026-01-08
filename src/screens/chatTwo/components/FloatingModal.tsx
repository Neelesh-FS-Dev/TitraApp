import { withTiming, useSharedValue, cancelAnimation } from 'react-native-reanimated';
import { useRef } from 'react';
import { StyleSheet, View } from 'react-native';
import FloatingActionButton, {
	RefProps
} from '@src/components/floatingActionsButton/FloatingActionButton';
import FloatingActionModal from '@src/components/floatingActionsButton/FloatingActionModal';
import { getActions } from '@src/components/floatingActionsButton/data';

interface FloatingActionButtonScreenProps {
	onPickImage?: () => void;
	onPickDocument?: () => Promise<any>;
	onPickAudio?: () => void;
	navigation?: any;
	setSelectedData?: (callback: (prev: any[]) => any[]) => void;
}

const FloatingActionButtonScreen = ({ onPickImage, onPickDocument, onPickAudio, navigation, setSelectedData }: FloatingActionButtonScreenProps) => {
	const floatingRef = useRef<RefProps>(null);
	const progress = useSharedValue(0);

	const animate = () => {
		if (progress.value === 0) {
			// Show modal
			progress.value = withTiming(0.5, { duration: 300 });
		} else {
			// Hide modal
			cancelAnimation(progress);
			progress.value = withTiming(0, { duration: 300 });
		}
	};

	const onTouchOut = () => {
		if (progress.value > 0) {
			floatingRef.current?.close();
		}
	};

	const handleCloseModal = () => {
		if (progress.value > 0) {
			floatingRef.current?.close();
		}
	};

	const actions = getActions({
		onGalleryPress: () => {
			handleCloseModal();
			if (onPickImage) {
				onPickImage();
			}
		},
		onCameraPress: () => {
			handleCloseModal();
			if (navigation && setSelectedData) {
				navigation.navigate('CustomCamera', {
					onMediaCaptured: (mediaData: any) => {
						// Add captured media to selectedData array for PreviewModal
						setSelectedData((prev: any[]) => {
							const updated = [...prev, mediaData];
							return updated;
						});
					}
				});
			}
		},
		onLocationPress: () => {
			handleCloseModal();
			if (navigation) {
				navigation.navigate('LocationScreen');
			}
		},
		onContactPress: () => {
			handleCloseModal();
			// Add contact logic here
		},
		onDocumentPress: async () => {
			handleCloseModal();
			try {
				if (onPickDocument) {
					await onPickDocument();
				}
			} catch (error) {
				console.error('Error picking document:', error);
			}
		},
		onAudioPress: () => {
			handleCloseModal();
			if (onPickAudio) {
				onPickAudio();
			}
		}
	});

	return (
		<View style={styles.container} onTouchStart={onTouchOut}>
			<View style={styles.buttonPosition}>
			<View style={styles.buttonContainer}>
				<FloatingActionModal progress={progress} style={styles.absolute} actions={actions} onCloseModal={handleCloseModal} />
				<FloatingActionButton ref={floatingRef} progress={progress} onPress={animate} />
			</View>
			</View>
		</View>
	);
};

export default FloatingActionButtonScreen;

const styles = StyleSheet.create({
	container: {
		flex: 0.1,
		marginBottom: -34,
		marginLeft: 35,
		marginRight: -20
	},
	buttonPosition: {
		position: 'absolute',
		flex: 1,
		width: '100%',
		bottom: 36,
		right: 16,
		alignItems: 'flex-end'
	},
	buttonContainer: {
		alignItems: 'flex-end'
	},
	absolute: {
		position: 'absolute',
		zIndex: 10001,
		elevation: 10001
	}
});
