import React, { useRef, useState, useEffect } from 'react';
import { View, StyleSheet, TouchableWithoutFeedback, Animated, Easing, Text, TouchableOpacity, StatusBar, Alert } from 'react-native';
import { Camera, useCameraDevice, useCameraPermission } from 'react-native-vision-camera';
import Svg, { Circle } from 'react-native-svg';
import Ionicons from 'react-native-vector-icons/Ionicons';
import MaterialCommunityIcons from 'react-native-vector-icons/MaterialCommunityIcons';
import { useNavigation, useRoute } from '@react-navigation/native';
import { getAudioRecordingPermissions } from '../../../permissions';

const BUTTON_SIZE = 80;
const BORDER_WIDTH = 6;
const PROGRESS_STROKE_WIDTH = 6;
const INNER_BUTTON_SIZE = BUTTON_SIZE * 0.7;
const PROGRESS_RADIUS = (BUTTON_SIZE - BORDER_WIDTH) / 2;
const CIRCUMFERENCE = 2 * Math.PI * PROGRESS_RADIUS;

const AnimatedCircle = Animated.createAnimatedComponent(Circle);

const CustomCamera = () => {
	const navigation = useNavigation();
	const route = useRoute<any>();
	const camera = useRef<Camera>(null);
	const [cameraPosition, setCameraPosition] = useState<'front' | 'back'>('back');
	const device = useCameraDevice(cameraPosition);
	const { hasPermission, requestPermission } = useCameraPermission();
	const [isRecording, setIsRecording] = useState(false);
	const [recordingTime, setRecordingTime] = useState(0);
	const [flashMode, setFlashMode] = useState<'off' | 'on' | 'auto'>('off');
	const [hasAudioPermission, setHasAudioPermission] = useState(true);
	const progressAnim = useRef(new Animated.Value(0)).current;
	const scaleAnim = useRef(new Animated.Value(1)).current;
	const pressTimer = useRef<NodeJS.Timeout | null>(null);
	const recordingTimerInterval = useRef<NodeJS.Timeout | null>(null);

	useEffect(() => {
		if (!hasPermission) {
			requestPermission();
		}
	}, [hasPermission]);

	// Cleanup timer on unmount
	useEffect(() => {
		return () => {
			if (recordingTimerInterval.current) {
				clearInterval(recordingTimerInterval.current);
			}
		};
	}, []);

	// Format time as MM:SS
	const formatTime = (seconds: number) => {
		const mins = Math.floor(seconds / 60).toString().padStart(2, '0');
		const secs = (seconds % 60).toString().padStart(2, '0');
		return `${mins}:${secs}`;
	};

	// Toggle flash mode
	const toggleFlash = () => {
		const modes: ('off' | 'on' | 'auto')[] = ['off', 'on', 'auto'];
		const currentIndex = modes.indexOf(flashMode);
		const nextIndex = (currentIndex + 1) % modes.length;
		setFlashMode(modes[nextIndex]);
	};

	// Get flash icon based on mode
	const getFlashIcon = () => {
		switch (flashMode) {
			case 'on':
				return 'flash';
			case 'auto':
				return 'flash-auto';
			default:
				return 'flash-off';
		}
	};

	// 🔹 Animate circular progress for recording
	const startProgressAnimation = () => {
		progressAnim.setValue(0);
		Animated.parallel([
			Animated.timing(progressAnim, {
				toValue: 1,
				duration: 60000, // 60 seconds max recording
				easing: Easing.linear,
				useNativeDriver: true
			}),
			Animated.spring(scaleAnim, {
				toValue: 1.3,
				friction: 3,
				useNativeDriver: true
			})
		]).start();
	};

	const resetProgressAnimation = () => {
		progressAnim.stopAnimation();
		progressAnim.setValue(0);
		Animated.spring(scaleAnim, {
			toValue: 1,
			friction: 3,
			useNativeDriver: true
		}).start();

		// Clear recording timer
		if (recordingTimerInterval.current) {
			clearInterval(recordingTimerInterval.current);
			recordingTimerInterval.current = null;
		}
		setRecordingTime(0);
		// Reset audio permission for next recording
		setHasAudioPermission(true);
	};

	// 🔹 Take photo
	const takePhoto = async () => {
		if (!camera.current) return;
		try {
			const flash = cameraPosition === 'back' && flashMode !== 'off' ? 'on' : 'off';
			const photo = await camera.current.takePhoto({
				flash: flash as 'on' | 'off',
				enableShutterSound: true
			});
			
			const photoPath = `file://${photo.path}`;
			
			// Create MediaType object matching PreviewModal structure
			const mediaData = {
				uri: photoPath,
				originalPath: photoPath,
				type: 'image/jpeg',
				fileName: `photo_${Date.now()}.jpg`,
				width: photo.width || 1920,
				height: photo.height || 1080,
				fileSize: 0,
				bitrate: 0,
				duration: 0
			};
			
			// Pass to callback
			const callback = route?.params?.onMediaCaptured;
			if (callback && typeof callback === 'function') {
				callback(mediaData);
				setTimeout(() => {
					navigation.goBack();
				}, 100);
			}
		} catch (error) {
			console.error('Error taking photo:', error);
		}
	};

	// 🔹 Start recording
	const startRecording = async () => {
		if (!camera.current || isRecording) return;

		// Request microphone permission before starting recording
		getAudioRecordingPermissions(async (allowed: boolean) => {
			if (!allowed) {
				Alert.alert(
					'Permission Denied', 
					'Microphone permission is required to record video with audio. Would you like to record without audio?',
					[
						{ text: 'Cancel', style: 'cancel' },
						{ text: 'Record Without Audio', onPress: () => startRecordingWithoutAudio() },
						{ text: 'Settings', onPress: () => {
							// The permission function already handles opening settings
						}}
					]
				);
				return;
			}

			setIsRecording(true);
			setRecordingTime(0);
			startProgressAnimation();

			// Start timer
			recordingTimerInterval.current = setInterval(() => {
				setRecordingTime((prev) => prev + 1);
			}, 1000);

			try {
				if (!camera.current) return;
				const flash = cameraPosition === 'back' && flashMode !== 'off' ? 'on' : 'off';
				await camera.current.startRecording({
					flash: flash as 'on' | 'off',
					onRecordingFinished: (video) => {
						const videoPath = `file://${video.path}`;
						setIsRecording(false);
						resetProgressAnimation();
						
						// Create MediaType object matching PreviewModal structure
						const mediaData = {
							uri: videoPath,
							originalPath: videoPath,
							type: 'video/mp4',
							fileName: `video_${Date.now()}.mp4`,
							width: video.width || 1920,
							height: video.height || 1080,
							fileSize: 0,
							bitrate: 0,
							duration: recordingTime
						};
						
						// Pass to callback
						const callback = route?.params?.onMediaCaptured;
						if (callback && typeof callback === 'function') {
							callback(mediaData);
							setTimeout(() => {
								navigation.goBack();
							}, 100);
						}
					},
					onRecordingError: (error) => {
						console.error('Recording error:', error);
						setIsRecording(false);
						resetProgressAnimation();
					}
				});
			} catch (error) {
				console.error('Error starting recording:', error);
				setIsRecording(false);
				resetProgressAnimation();
			}
		});
	};

	// 🔹 Start recording without audio (fallback when microphone permission is denied)
	const startRecordingWithoutAudio = async () => {
		if (!camera.current || isRecording) return;

		// Disable audio for this recording session
		setHasAudioPermission(false);
		setIsRecording(true);
		setRecordingTime(0);
		startProgressAnimation();

		// Start timer
		recordingTimerInterval.current = setInterval(() => {
			setRecordingTime((prev) => prev + 1);
		}, 1000);

		try {
			if (!camera.current) return;
			const flash = cameraPosition === 'back' && flashMode !== 'off' ? 'on' : 'off';
			await camera.current.startRecording({
				flash: flash as 'on' | 'off',
				onRecordingFinished: (video) => {
					const videoPath = `file://${video.path}`;
					setIsRecording(false);
					resetProgressAnimation();
					
					// Create MediaType object matching PreviewModal structure
					const mediaData = {
						uri: videoPath,
						originalPath: videoPath,
						type: 'video/mp4',
						fileName: `video_${Date.now()}.mp4`,
						width: video.width || 1920,
						height: video.height || 1080,
						fileSize: 0,
						bitrate: 0,
						duration: recordingTime
					};
					
					// Pass to callback
					const callback = route?.params?.onMediaCaptured;
					if (callback && typeof callback === 'function') {
						callback(mediaData);
						setTimeout(() => {
							navigation.goBack();
						}, 100);
					}
				},
				onRecordingError: (error) => {
					console.error('Recording error:', error);
					setIsRecording(false);
					resetProgressAnimation();
				}
			});
		} catch (error) {
			console.error('Error starting recording:', error);
			setIsRecording(false);
			resetProgressAnimation();
		}
	};

	// 🔹 Stop recording
	const stopRecording = async () => {
		if (camera.current && isRecording) {
			try {
				await camera.current.stopRecording();
				resetProgressAnimation();
			} catch (error) {
				console.error('Error stopping recording:', error);
			}
		}
	};

	// 🔹 Handle press in/out for tap vs hold (Snapchat-style)
	const handlePressIn = () => {
		// Start recording immediately on long press
		pressTimer.current = setTimeout(() => {
			startRecording();
		}, 200); // 200ms delay to start video
	};

	const handlePressOut = () => {
		if (pressTimer.current) {
			clearTimeout(pressTimer.current);
			pressTimer.current = null;
		}

		if (isRecording) {
			// If recording, stop it
			stopRecording();
		} else {
			// If not recording, take a photo
			takePhoto();
		}
	};

	if (!device || !hasPermission) {
		return <View style={styles.loadingContainer} />;
	}

	// Circular progress animation (stroke dash offset)
	const strokeDashoffset = progressAnim.interpolate({
		inputRange: [0, 1],
		outputRange: [CIRCUMFERENCE, 0]
	});

	return (
		<View style={styles.container}>
			<StatusBar barStyle="light-content" backgroundColor="black" />

			<Camera
				ref={camera}
				style={StyleSheet.absoluteFill}
				device={device}
				isActive={true}
				photo={true}
				video={true}
				audio={hasAudioPermission}
			/>

			{/* Recording Timer */}
			{isRecording && (
				<View style={styles.timerContainer}>
					<View style={styles.recordingDot} />
					<Text style={styles.timerText}>{formatTime(recordingTime)}</Text>
				</View>
			)}

			{/* Right Side Controls - Column */}
			<View style={styles.rightControls}>

				<TouchableOpacity
					onPress={() => setCameraPosition(cameraPosition === 'back' ? 'front' : 'back')}
					style={styles.controlButton}
				>
					<MaterialCommunityIcons name="camera-flip" size={32} color="white" />
				</TouchableOpacity>
				{/* Flash Toggle (only for back camera) */}
				{cameraPosition === 'back' && (
					<TouchableOpacity onPress={toggleFlash} style={styles.controlButton}>
						<MaterialCommunityIcons name={getFlashIcon()} size={28} color="white" />
					</TouchableOpacity>
				)}

				{/* Flip Camera Button */}

			</View>

			{/* Bottom - Capture Button */}
			<View style={styles.bottomContainer}>
				<TouchableWithoutFeedback onPressIn={handlePressIn} onPressOut={handlePressOut}>
					<Animated.View style={{ transform: [{ scale: scaleAnim }] }}>
						<View style={styles.captureButtonContainer}>
							{/* Capture Button */}
							<View style={styles.captureOuter}>
								<View style={[styles.captureInner, isRecording && styles.captureInnerRecording]} />
							</View>

							{/* Circular Progress Indicator on white border */}
							{isRecording && (
								<Svg
									width={BUTTON_SIZE}
									height={BUTTON_SIZE}
									style={styles.progressSvg}
								>
									{/* Background circle for visibility */}
									<Circle
										cx={BUTTON_SIZE / 2}
										cy={BUTTON_SIZE / 2}
										r={PROGRESS_RADIUS}
										stroke="rgba(255, 255, 255, 0.3)"
										strokeWidth={PROGRESS_STROKE_WIDTH}
										fill="none"
									/>
									{/* Animated progress circle directly on white border */}
									<AnimatedCircle
										cx={BUTTON_SIZE / 2}
										cy={BUTTON_SIZE / 2}
										r={PROGRESS_RADIUS}
										stroke="#FF3B30"
										strokeWidth={PROGRESS_STROKE_WIDTH}
										fill="none"
										strokeDasharray={CIRCUMFERENCE}
										strokeDashoffset={strokeDashoffset}
										strokeLinecap="round"
										rotation="-90"
										origin={`${BUTTON_SIZE / 2}, ${BUTTON_SIZE / 2}`}
									/>
								</Svg>
							)}
						</View>
					</Animated.View>
				</TouchableWithoutFeedback>
			</View>
		</View>
	);
};

export default CustomCamera;

const styles = StyleSheet.create({
	container: {
		flex: 1,
		backgroundColor: 'black'
	},
	loadingContainer: {
		flex: 1,
		backgroundColor: 'black',
		alignItems: 'center',
		justifyContent: 'center'
	},
	controlButton: {
		width: 44,
		height: 44,
		borderRadius: 22,
		backgroundColor: 'rgba(0, 0, 0, 0.3)',
		alignItems: 'center',
		justifyContent: 'center'
	},
	timerContainer: {
		position: 'absolute',
		top: 50,
		alignSelf: 'center',
		flexDirection: 'row',
		alignItems: 'center',
		backgroundColor: 'rgba(0, 0, 0, 0.6)',
		paddingHorizontal: 12,
		paddingVertical: 6,
		borderRadius: 20,
		zIndex: 10
	},
	recordingDot: {
		width: 10,
		height: 10,
		borderRadius: 5,
		backgroundColor: '#FF3B30',
		marginRight: 8
	},
	timerText: {
		color: 'white',
		fontSize: 16,
		fontWeight: '600',
		fontFamily: 'monospace'
	},
	// Right Side Controls - Column Layout
	rightControls: {
		position: 'absolute',
		right: 20,
		top: '12%',
		flexDirection: 'column',
		alignItems: 'center',
		gap: 16,
		zIndex: 10
	},
	// Bottom Container
	bottomContainer: {
		position: 'absolute',
		bottom: 60,
		width: '100%',
		alignItems: 'center',
		justifyContent: 'center'
	},
	captureButtonContainer: {
		position: 'relative',
		alignItems: 'center',
		justifyContent: 'center'
	},
	progressSvg: {
		position: 'absolute',
		top: 0,
		left: 0,
		zIndex: 10
	},
	captureOuter: {
		width: BUTTON_SIZE,
		height: BUTTON_SIZE,
		borderRadius: BUTTON_SIZE / 2,
		borderWidth: BORDER_WIDTH,
		borderColor: '#fff',
		alignItems: 'center',
		justifyContent: 'center',
		backgroundColor: 'transparent'
	},
	captureInner: {
		width: INNER_BUTTON_SIZE,
		height: INNER_BUTTON_SIZE,
		backgroundColor: '#fff',
		borderRadius: INNER_BUTTON_SIZE / 2
	},
	captureInnerRecording: {
		backgroundColor: '#FF3B30',
		width: INNER_BUTTON_SIZE * 0.6,
		height: INNER_BUTTON_SIZE * 0.6,
		borderRadius: (INNER_BUTTON_SIZE * 0.6) / 2
	}
});
