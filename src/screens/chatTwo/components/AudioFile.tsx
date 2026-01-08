import {
	StyleSheet,
	Text,
	View,
	TouchableOpacity,
	ActivityIndicator,
	PanResponder,
	Animated,
	AppState
} from 'react-native';
import React, { useEffect, useState, useRef } from 'react';
import { Audio } from 'expo-av';
import { useFocusEffect } from '@react-navigation/native';

import Ionicons from 'react-native-vector-icons/Ionicons';
import useCustomTheme from '@src/hooks/useCustomTheme';
import { Message } from '@src/types/chat';
import MessageBubbleView from './MessageBubbleView';
import { useAppSelector } from '@src/redux/store/hooks';
import { RootState } from '@src/redux/store/store';
import Colors from '@src/theme/Colors';
import MessageView from './MessageView';

// Global audio manager to ensure only one audio plays at a time
let currentlyPlayingAudio: { pause: () => Promise<void> } | null = null;

// Format duration in mm:ss
const formatDuration = (milliseconds: number): string => {
	const totalSeconds = Math.floor(milliseconds / 1000);
	const minutes = Math.floor(totalSeconds / 60);
	const seconds = totalSeconds % 60;
	return `${minutes}:${seconds.toString().padStart(2, '0')}`;
};

const AudioFile = ({
	message,
	index,
	isCurrentUser,
	selectedMessages,
	showTime = true
}: {
	message: Message;
	index: number;
	isCurrentUser: boolean;
	selectedMessages: Message[];
	showTime?: boolean;
}) => {
	const { user } = useAppSelector((state: RootState) => state.auth);
	const { colors } = useCustomTheme();
	const { theme } = useAppSelector((state: RootState) => state.theme);

	const [sound, setSound] = useState<Audio.Sound | null>(null);
	const [isPlaying, setIsPlaying] = useState(false);
	const [duration, setDuration] = useState<number>(0);
	const [position, setPosition] = useState<number>(0);
	const [isLoadingAudio, setIsLoadingAudio] = useState(false);
	const [isSeeking, setIsSeeking] = useState(false);
	const [playbackSpeed, setPlaybackSpeed] = useState<number>(1.0);
	const positionUpdateInterval = useRef<NodeJS.Timeout | null>(null);
	const isLoadingRef = useRef(false);
	const [tempSeekPosition, setTempSeekPosition] = useState<number>(0);
	const [isUserSeeking, setIsUserSeeking] = useState(false);
	const isSeekingRef = useRef(false);
	const blockPositionUpdateRef = useRef(false);

	// Refs to hold latest values for PanResponder (to avoid closure issues)
	const durationRef = useRef(duration);
	const soundRef = useRef(sound);

	// Update refs when values change
	useEffect(() => {
		durationRef.current = duration;
	}, [duration]);

	useEffect(() => {
		soundRef.current = sound;
	}, [sound]);

	useEffect(() => {
		isSeekingRef.current = isSeeking;
	}, [isSeeking]);

	const fileName = message.fileName || 'Audio';
	const audioUrl = message.file || '';

	// Handle screen focus/blur - pause audio when navigating away
	useFocusEffect(
		React.useCallback(() => {
			// Screen is focused - do nothing, audio can play

			return () => {
				// Screen is unfocused/user navigated away - pause and cleanup
				if (sound && isPlaying) {
					sound.pauseAsync().catch(() => {});
					setIsPlaying(false);

					// Clear global reference if this was the playing audio
					if (currentlyPlayingAudio === audioControlRef.current) {
						currentlyPlayingAudio = null;
					}
				}
			};
		}, [sound, isPlaying])
	);

	// Handle app going to background
	useEffect(() => {
		const subscription = AppState.addEventListener('change', (nextAppState) => {
			if (nextAppState === 'background' || nextAppState === 'inactive') {
				// App going to background - pause audio
				if (sound && isPlaying) {
					sound.pauseAsync().catch(() => {});
					setIsPlaying(false);

					// Clear global reference if this was the playing audio
					if (currentlyPlayingAudio === audioControlRef.current) {
						currentlyPlayingAudio = null;
					}
				}
			}
		});

		return () => {
			subscription?.remove();
		};
	}, [sound, isPlaying]);

	// Preload audio on mount for instant playback (WhatsApp-style)
	useEffect(() => {
		const preloadAudio = async () => {
			// Only preload if not already loading and no sound exists
			if (!isLoadingRef.current && !sound && audioUrl) {
				// Small delay to avoid loading all audios at once
				await new Promise((resolve) => setTimeout(resolve, 100));
				await loadAudio();
			}
		};

		preloadAudio();

		return () => {
			// Cleanup on unmount - stop and unload audio
			const cleanup = async () => {
				if (sound) {
					try {
						const status = await sound.getStatusAsync();
						if (status.isLoaded) {
							if (status.isPlaying) {
								await sound.stopAsync();
							}
							await sound.unloadAsync();
						}
					} catch (e) {
						// Ignore cleanup errors
					}
				}
			};

			cleanup();

			if (positionUpdateInterval.current) {
				clearInterval(positionUpdateInterval.current);
			}

			// Clear global reference if this was the playing audio
			if (currentlyPlayingAudio === audioControlRef.current) {
				currentlyPlayingAudio = null;
			}
		};
	}, [audioUrl]);

	const loadAudio = async () => {
		// Prevent multiple simultaneous loads
		if (isLoadingRef.current) {
			return null;
		}

		try {
			isLoadingRef.current = true;
			setIsLoadingAudio(true);

			// Pause any other currently playing audio
			if (currentlyPlayingAudio) {
				try {
					await currentlyPlayingAudio.pause();
				} catch (e) {
					// Ignore if pause fails
				}
			}

			// Set audio mode for better playback
			try {
				await Audio.setAudioModeAsync({
					playsInSilentModeIOS: true,
					staysActiveInBackground: false,
					shouldDuckAndroid: true
				});
			} catch (e) {
				console.warn('Could not set audio mode:', e);
			}

			// Create and load the sound
			const { sound: newSound } = await Audio.Sound.createAsync(
				{ uri: audioUrl },
				{ shouldPlay: false }, // Don't auto-play, we'll control it manually
				onPlaybackStatusUpdate
			);

			// Wait for sound to be fully loaded
			const status = await newSound.getStatusAsync();
			if (!status.isLoaded) {
				console.error('Sound failed to load');
				await newSound.unloadAsync();
				return null;
			}

			// Set playback rate to current speed
			await newSound.setRateAsync(playbackSpeed, true);

			// Set duration
			if (status.durationMillis) {
				setDuration(status.durationMillis);
			}

			// Update sound state
			setSound(newSound);

			return newSound;
		} catch (error) {
			console.error('Error loading audio:', error);
			return null;
		} finally {
			setIsLoadingAudio(false);
			isLoadingRef.current = false;
		}
	};

	const onPlaybackStatusUpdate = (status: any) => {
		if (status.isLoaded) {
			// Only update position if not seeking (user dragging) - use ref for latest value
			if (!isSeekingRef.current && !blockPositionUpdateRef.current) {
				setPosition(status.positionMillis || 0);
			}
			setDuration(status.durationMillis || 0);
			setIsPlaying(status.isPlaying);

			if (status.didJustFinish) {
				setIsPlaying(false);
				setPosition(0);
				// Clear the global reference when audio finishes
				if (currentlyPlayingAudio === audioControlRef.current) {
					currentlyPlayingAudio = null;
				}
			}
		} else if (status.error) {
			console.error('Playback error:', status.error);
			setIsPlaying(false);
			// Clear the global reference on error
			if (currentlyPlayingAudio === audioControlRef.current) {
				currentlyPlayingAudio = null;
			}
		}
	};

	// Reference to control this audio instance
	const audioControlRef = useRef({
		pause: async () => {
			if (sound) {
				try {
					const status = await sound.getStatusAsync();
					if (status.isLoaded) {
						await sound.pauseAsync();
						setIsPlaying(false);
					}
				} catch (e) {
					// Ignore pause errors
					setIsPlaying(false);
				}
			}
		}
	});

	// Update the pause function when sound changes
	useEffect(() => {
		audioControlRef.current.pause = async () => {
			if (sound) {
				try {
					const status = await sound.getStatusAsync();
					if (status.isLoaded) {
						await sound.pauseAsync();
						setIsPlaying(false);
					}
				} catch (e) {
					// Sound object no longer valid, reset state
					console.warn('Pause failed, sound no longer valid:', e);
					setIsPlaying(false);
					setSound(null);
				}
			}
		};
	}, [sound]);

	const handlePlayPause = async () => {
		try {
			// Prevent clicks only while loading for the first time
			if (isLoadingRef.current) {
				return;
			}

			// If audio not loaded yet, load it first then play
			if (!sound) {
				const loadedSound = await loadAudio();
				if (!loadedSound) {
					console.error('Failed to load audio');
					return;
				}

				// Verify sound is loaded before playing
				const status = await loadedSound.getStatusAsync();
				if (!status.isLoaded) {
					console.error('Sound not loaded after loading');
					return;
				}

				// Pause any other currently playing audio
				if (currentlyPlayingAudio && currentlyPlayingAudio !== audioControlRef.current) {
					try {
						await currentlyPlayingAudio.pause();
					} catch (e) {
						// Ignore pause errors
					}
				}

				// Play the newly loaded sound
				await loadedSound.playAsync();
				currentlyPlayingAudio = audioControlRef.current;
				return;
			}

			// Check if sound is still loaded - wrap in try-catch for "Player does not exist" error
			let currentStatus;
			try {
				currentStatus = await sound.getStatusAsync();
			} catch (e) {
				console.warn('Sound object no longer valid, reloading...');
				setSound(null);
				setIsPlaying(false);
				return;
			}

			if (!currentStatus.isLoaded) {
				console.error('Sound is not loaded');
				// Try to reload
				setSound(null);
				setIsPlaying(false);
				return;
			}

			if (isPlaying) {
				// Pause current audio
				try {
					await sound.pauseAsync();
					if (currentlyPlayingAudio === audioControlRef.current) {
						currentlyPlayingAudio = null;
					}
				} catch (e) {
					console.warn('Failed to pause audio:', e);
					setSound(null);
					setIsPlaying(false);
				}
			} else {
				// Pause any other currently playing audio
				if (currentlyPlayingAudio && currentlyPlayingAudio !== audioControlRef.current) {
					try {
						await currentlyPlayingAudio.pause();
					} catch (e) {
						// Ignore pause errors
					}
				}

				// If audio has finished, reset to beginning
				if (
					currentStatus.positionMillis &&
					currentStatus.durationMillis &&
					currentStatus.positionMillis >= currentStatus.durationMillis - 100
				) {
					try {
						await sound.setPositionAsync(0);
					} catch (e) {
						console.warn('Failed to reset position:', e);
					}
				}

				// Play this audio
				try {
					await sound.playAsync();
					// Set this as the currently playing audio
					currentlyPlayingAudio = audioControlRef.current;
				} catch (e) {
					console.warn('Failed to play audio:', e);
					setSound(null);
					setIsPlaying(false);
				}
			}
		} catch (error) {
			console.error('Error playing/pausing audio:', error);
			// Reset sound on error
			if (sound) {
				try {
					await sound.unloadAsync();
				} catch (e) {
					// Ignore unload errors
				}
			}
			setSound(null);
			setIsPlaying(false);
		}
	};

	const progressPercentage = duration > 0 ? (position / duration) * 100 : 0;

	// Handle seeking through the audio
	const handleSeek = async (seekPosition: number) => {
		try {
			// Block position updates during seek
			blockPositionUpdateRef.current = true;

			// Use the ref to get the latest sound object
			let audioSound = soundRef.current;
			if (!audioSound) {
				audioSound = await loadAudio();
				if (!audioSound) {
					console.error('Failed to load audio for seeking');
					blockPositionUpdateRef.current = false;
					return;
				}
			}

			// Wrap status check in try-catch for "Player does not exist" error
			let status;
			try {
				status = await audioSound.getStatusAsync();
			} catch (e) {
				console.warn('Sound object no longer valid during seek:', e);
				blockPositionUpdateRef.current = false;
				setSound(null);
				setIsPlaying(false);
				return;
			}

			if (!status.isLoaded) {
				console.error('Audio not loaded');
				blockPositionUpdateRef.current = false;
				return;
			}

			// Get duration from status if not set yet
			const audioDuration = durationRef.current || status.durationMillis || 0;
			if (!audioDuration) {
				console.warn('Audio duration not available');
				blockPositionUpdateRef.current = false;
				return;
			}

			const newPosition = Math.max(0, Math.min(seekPosition, audioDuration));

			// Step 1: Pause if playing
			if (status.isPlaying) {
				await audioSound.pauseAsync();
			}

			// Step 2: Pause any other audio
			if (currentlyPlayingAudio && currentlyPlayingAudio !== audioControlRef.current) {
				try {
					await currentlyPlayingAudio.pause();
				} catch (e) {
					// Ignore
				}
			}

			// Step 3: Seek to position
			await audioSound.setPositionAsync(newPosition);

			// Step 4: Update state
			setPosition(newPosition);

			// Step 5: Start playback
			await audioSound.playAsync();

			// Step 6: Update global state
			currentlyPlayingAudio = audioControlRef.current;
			setIsPlaying(true);

			// Update duration if needed
			if (!duration && status.durationMillis) {
				setDuration(status.durationMillis);
			}

			// Allow position updates after delay
			setTimeout(() => {
				blockPositionUpdateRef.current = false;
			}, 100);
		} catch (error: any) {
			console.error('Seek failed:', error);
			blockPositionUpdateRef.current = false;

			// Reset on critical errors
			if (error?.message?.includes('Player does not exist')) {
				setSound(null);
			}
			setIsPlaying(false);
		}
	};

	// Handle playback speed change (1x -> 1.5x -> 2x -> 1x)
	const handleSpeedChange = async () => {
		if (!sound) return;

		try {
			const status = await sound.getStatusAsync();
			if (status.isLoaded) {
				let newSpeed = 1.0;
				if (playbackSpeed === 1.0) {
					newSpeed = 1.5;
				} else if (playbackSpeed === 1.5) {
					newSpeed = 2.0;
				} else {
					newSpeed = 1.0;
				}

				await sound.setRateAsync(newSpeed, true);
				setPlaybackSpeed(newSpeed);
			}
		} catch (error) {
			console.warn('Error changing playback speed:', error);
			// Reset sound if it's no longer valid
			setSound(null);
			setIsPlaying(false);
		}
	};

	// Slider event handlers for seeking
	const onSliderValueChange = (value: number) => {
		setPosition(value);
	};

	const onSliderSlidingStart = () => {
		setIsSeeking(true);
	};

	const onSliderSlidingComplete = async (value: number) => {
		await handleSeek(value);
		setIsSeeking(false);
	};

	// Progress Bar Component with draggable node (WhatsApp style)
	const ProgressBar = () => {
		const progressBarWidth = useRef(0);
		const progressBarX = useRef(0);

		const panResponder = useRef(
			PanResponder.create({
				onStartShouldSetPanResponder: () => true,
				onStartShouldSetPanResponderCapture: () => true,
				onMoveShouldSetPanResponder: () => true,
				onMoveShouldSetPanResponderCapture: () => true,
				onPanResponderGrant: (evt) => {
					// Extract event values immediately before any async operations
					const locationX = evt.nativeEvent.locationX;

					setIsUserSeeking(true);
					setIsSeeking(true);

					// Immediately update position on touch (synchronously for responsive UI)
					if (progressBarWidth.current > 0 && durationRef.current > 0) {
						const touchX = Math.max(0, Math.min(locationX, progressBarWidth.current));
						const percentage = touchX / progressBarWidth.current;
						const newPosition = percentage * durationRef.current;
						setTempSeekPosition(newPosition);
					}
				},
				onPanResponderMove: (evt, gestureState) => {
					if (progressBarWidth.current > 0 && durationRef.current > 0) {
						// Calculate position based on touch location
						const locationX = evt.nativeEvent.locationX;
						const touchX = Math.max(0, Math.min(locationX, progressBarWidth.current));
						const percentage = touchX / progressBarWidth.current;
						const newPosition = percentage * durationRef.current;
						setTempSeekPosition(newPosition);
					}
				},
				onPanResponderRelease: (evt) => {
					// Extract event values immediately before any async operations
					const locationX = evt.nativeEvent.locationX;

					if (progressBarWidth.current > 0 && durationRef.current > 0) {
						const touchX = Math.max(0, Math.min(locationX, progressBarWidth.current));
						const percentage = touchX / progressBarWidth.current;
						const newPosition = percentage * durationRef.current;

						// Handle seek asynchronously without blocking
						handleSeek(newPosition)
							.then(() => {
								// Clear seeking states after seek completes
								setIsUserSeeking(false);
								setIsSeeking(false);
							})
							.catch((err) => {
								console.error('Seek promise failed:', err);
								setIsUserSeeking(false);
								setIsSeeking(false);
							});
					} else {
						setIsUserSeeking(false);
						setIsSeeking(false);
					}
				}
			})
		).current;

		// Use temp position while dragging, otherwise use actual position
		const displayPosition = isUserSeeking ? tempSeekPosition : position;
		const displayPercentage = duration > 0 ? (displayPosition / duration) * 100 : 0;

		return (
			<View
				style={styles.progressBarContainer}
				onLayout={(event) => {
					progressBarWidth.current = event.nativeEvent.layout.width;
					progressBarX.current = event.nativeEvent.layout.x;
				}}
				{...panResponder.panHandlers}
			>
				{/* Background track */}
				<View
					style={[
						styles.progressBarBackground,
						isUserSeeking && styles.progressBarBackgroundActive
					]}
				>
					{/* Filled progress */}
					<View
						style={[
							styles.progressBarFilled,
							{ width: `${displayPercentage}%` },
							isUserSeeking && styles.progressBarFilledActive
						]}
					/>

					{/* Draggable node/thumb */}
					<View
						style={[
							styles.progressNode,
							{ left: `${displayPercentage}%` },
							isUserSeeking && styles.progressNodeActive
						]}
					/>
				</View>
			</View>
		);
	};

	const AudioContent = () => (
		<View
			style={[
				styles.audioContainer,
				{
					backgroundColor: Colors.primary,
					borderRadius: 10,
					elevation: 5,
					shadowColor: '#000',
					shadowOffset: { width: 0, height: 2 },
					shadowOpacity: 0.15,
					shadowRadius: 3.84
				}
			]}
		>
			<View style={styles.contentWrapper}>
				{/* Play Icon and Progress Bar on Same Line */}
				<View style={styles.progressRow}>
					{/* Play/Pause Button - Just Icon */}
					<TouchableOpacity
						style={styles.playButton}
						onPress={handlePlayPause}
						disabled={isLoadingAudio}
						activeOpacity={0.6}
					>
						{isLoadingAudio ? (
							<ActivityIndicator size='small' color='white' />
						) : (
							<Ionicons
								name={isPlaying ? 'pause' : 'play'}
								size={24}
								color='white'
								style={{ marginLeft: isPlaying ? 0 : 2 }}
							/>
						)}
					</TouchableOpacity>

					{/* Progress Bar with draggable node */}
					<ProgressBar />

					{/* Playback Speed Button - WhatsApp Style */}
					<TouchableOpacity
						style={styles.speedButton}
						onPress={handleSpeedChange}
						activeOpacity={0.6}
					>
						<Text style={styles.speedText}>
							{playbackSpeed === 1.0 ? '1x' : playbackSpeed === 1.5 ? '1.5x' : '2x'}
						</Text>
					</TouchableOpacity>
				</View>

				{/* Duration with microphone icon */}
				<View style={styles.durationRow}>
					<Ionicons name='mic' size={12} color='white' style={styles.micIcon} />
					<Text style={styles.durationText}>
						{isUserSeeking
							? formatDuration(tempSeekPosition)
							: isPlaying
								? formatDuration(position)
								: formatDuration(duration)}
					</Text>
				</View>
			</View>
		</View>
	);

	return (
		<>
			{showTime ? (
				user?.isBubble ? (
					<MessageBubbleView
						selectedMessages={selectedMessages}
						message={message}
						index={index}
						isCurrentUser={isCurrentUser}
					>
						<AudioContent />
					</MessageBubbleView>
				) : (
					<MessageView message={message} index={index} isCurrentUser={isCurrentUser}>
						<AudioContent />
					</MessageView>
				)
			) : (
				<AudioContent />
			)}
		</>
	);
};

export default React.memo(AudioFile);

const styles = StyleSheet.create({
	audioContainer: {
		paddingVertical: 10,
		paddingHorizontal: 10,
		borderLeftWidth: 4,
		borderColor: 'white',
		width: 250,
		overflow: 'hidden'
	},
	contentWrapper: {
		width: '100%'
	},
	progressRow: {
		flexDirection: 'row',
		alignItems: 'center',
		marginBottom: 6,
		width: '100%'
	},
	playButton: {
		justifyContent: 'center',
		alignItems: 'center',
		marginRight: 8,
		padding: 4,
		minWidth: 32,
		minHeight: 32
	},
	slider: {
		flex: 1,
		height: 40,
		marginHorizontal: 0
	},
	durationRow: {
		flexDirection: 'row',
		alignItems: 'center',
		marginTop: 0,
		paddingLeft: 40,
		width: '100%'
	},
	micIcon: {
		marginRight: 4,
		opacity: 0.7
	},
	durationText: {
		fontSize: 11,
		fontWeight: '400',
		letterSpacing: 0.2,
		color: 'white'
	},
	speedButton: {
		paddingHorizontal: 8,
		paddingVertical: 4,
		marginLeft: 8,
		backgroundColor: 'rgba(255, 255, 255, 0.2)',
		borderRadius: 12,
		justifyContent: 'center',
		alignItems: 'center',
		minWidth: 40
	},
	speedText: {
		color: 'white',
		fontSize: 11,
		fontWeight: '600',
		letterSpacing: 0.3
	},
	progressBarContainer: {
		flex: 1,
		justifyContent: 'center',
		paddingHorizontal: 8,
		paddingVertical: 10
	},
	progressBarBackground: {
		height: 4,
		backgroundColor: 'rgba(255, 255, 255, 0.3)',
		borderRadius: 2,
		position: 'relative',
		overflow: 'visible'
	},
	progressBarBackgroundActive: {
		height: 6
	},
	progressBarFilled: {
		height: '100%',
		backgroundColor: 'white',
		borderRadius: 2
	},
	progressBarFilledActive: {
		backgroundColor: 'rgba(255, 255, 255, 0.95)'
	},
	progressNode: {
		position: 'absolute',
		top: -4,
		width: 12,
		height: 12,
		borderRadius: 6,
		backgroundColor: 'white',
		marginLeft: -6,
		shadowColor: '#000',
		shadowOffset: { width: 0, height: 1 },
		shadowOpacity: 0.3,
		shadowRadius: 2,
		elevation: 3
	},
	progressNodeActive: {
		width: 16,
		height: 16,
		borderRadius: 8,
		marginLeft: -8,
		top: -5,
		elevation: 5
	}
});
