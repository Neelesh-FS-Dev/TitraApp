import React, { useRef, useEffect, useState } from 'react';
import {
	View,
	TextInput,
	TouchableOpacity,
	StyleSheet,
	Image,
	Platform,
	LayoutAnimation,
	Animated,
	Text,
	PanResponder,
	Alert
} from 'react-native';
import { images } from '@src/assets/images';
import useCustomTheme from '@src/hooks/useCustomTheme';
import socketServices from '@src/services/socketService';
import { ChatData } from '@src/navigation/types';
import { Message } from '@src/types/chat';
import ReplyMessageBar from './ReplyMessageBar';
import { RootState } from '@src/redux/store/store';
import { useAppSelector } from '@src/redux/store/hooks';
import FloaButton from './FloatingModal';
import { Audio } from 'expo-av';
import { getAudioRecordingPermissions } from '@src/permissions';

interface Props {
	chatData: ChatData;
	currentMessage: string;
	setCurrentMessage: (msg: string) => void;
	handleAdd: () => void;
	handleSend: () => void;
	swipeableMessage: Message | null;
	clearReply: () => void;
	onPickImage?: () => void;
	onPickDocument?: () => Promise<any>;
	onPickAudio?: () => void;
	navigation?: any;
	setSelectedData?: (callback: (prev: any[]) => any[]) => void;
	onSendRecordedAudio?: (audioUri: string, duration: number) => void;
}

let typingTimeout: NodeJS.Timeout | undefined;

const CustomChatFooter: React.FC<Props> = ({
	chatData,
	currentMessage,
	setCurrentMessage,
	handleAdd,
	handleSend,
	swipeableMessage,
	clearReply,
	onPickImage,
	onPickDocument,
	onPickAudio,
	navigation,
	setSelectedData,
	onSendRecordedAudio
}) => {
	const { colors } = useCustomTheme();
	const { theme } = useAppSelector((state: RootState) => state.theme);
	const textInputRef = useRef<TextInput>(null);

	// Recording state
	const [isRecording, setIsRecording] = useState(false);
	const [recordingDuration, setRecordingDuration] = useState(0);
	const recordingRef = useRef<Audio.Recording | null>(null);
	const recordingTimerRef = useRef<NodeJS.Timeout | null>(null);
	const slideAnimX = useRef(new Animated.Value(0)).current;

	// scale animation for send button
	const scaleAnim = useRef(new Animated.Value(1)).current;

	const onChangeText = (text: string) => {
		LayoutAnimation.configureNext({
			duration: 200,
			create: { type: 'easeInEaseOut', property: 'scaleY' },
			update: { type: 'spring', springDamping: 0.7 },
			delete: { type: 'easeInEaseOut', property: 'scaleY' }
		});

		socketServices.emit('typing', {
			userA: chatData?.my_Id,
			userB: chatData?.friend_id,
			typing: true
		});

		if (typingTimeout) clearTimeout(typingTimeout);
		typingTimeout = setTimeout(() => {
			socketServices.emit('typing', {
				userA: chatData?.my_Id,
				userB: chatData?.friend_id,
				typing: false
			});
		}, 1500);

		setCurrentMessage(text);
	};

	const handleSendPress = () => {
		Animated.sequence([
			Animated.timing(scaleAnim, {
				toValue: 0.8,
				duration: 100,
				useNativeDriver: true
			}),
			Animated.spring(scaleAnim, {
				toValue: 1,
				friction: 3,
				useNativeDriver: true
			})
		]).start();

		handleSend();
	};

	// Start recording
	const startRecording = async () => {
		try {
			// Request permissions
			getAudioRecordingPermissions(async (allowed: boolean) => {
				if (!allowed) {
					Alert.alert('Permission Denied', 'Microphone permission is required to record audio.');
					return;
				}

				try {
					// Set audio mode for recording
					await Audio.setAudioModeAsync({
						allowsRecordingIOS: true,
						playsInSilentModeIOS: true
					});

					// Create recording instance
					const { recording } = await Audio.Recording.createAsync(
						Audio.RecordingOptionsPresets.HIGH_QUALITY
					);

					recordingRef.current = recording;
					setIsRecording(true);
					setRecordingDuration(0);

					// Start timer
					recordingTimerRef.current = setInterval(() => {
						setRecordingDuration((prev) => prev + 1);
					}, 1000);
				} catch (error) {
					console.error('Failed to start recording:', error);
					Alert.alert('Error', 'Failed to start recording. Please try again.');
				}
			});
		} catch (error) {
			console.error('Error requesting permission:', error);
		}
	};

	// Stop recording and send
	const stopRecording = async () => {
		try {
			if (!recordingRef.current) {
				return;
			}

			// Clear timer
			if (recordingTimerRef.current) {
				clearInterval(recordingTimerRef.current);
				recordingTimerRef.current = null;
			}

			// Stop recording
			await recordingRef.current.stopAndUnloadAsync();
			await Audio.setAudioModeAsync({
				allowsRecordingIOS: false
			});

			const uri = recordingRef.current.getURI();
			const duration = recordingDuration;

			// Reset states
			recordingRef.current = null;
			setIsRecording(false);
			setRecordingDuration(0);

			// Send audio if valid
			if (uri && onSendRecordedAudio) {
				onSendRecordedAudio(uri, duration);
			}
		} catch (error) {
			console.error('Failed to stop recording:', error);
			Alert.alert('Error', 'Failed to save recording.');
		}
	};

	// Cancel recording
	const cancelRecording = async () => {
		try {
			if (!recordingRef.current) {
				return;
			}

			// Clear timer
			if (recordingTimerRef.current) {
				clearInterval(recordingTimerRef.current);
				recordingTimerRef.current = null;
			}

			// Stop and discard recording
			await recordingRef.current.stopAndUnloadAsync();
			await Audio.setAudioModeAsync({
				allowsRecordingIOS: false
			});

			recordingRef.current = null;
			setIsRecording(false);
			setRecordingDuration(0);
		} catch (error) {
			console.error('Failed to cancel recording:', error);
		}
	};

	// Pan responder for slide to cancel
	const panResponder = useRef(
		PanResponder.create({
			onStartShouldSetPanResponder: () => true,
			onMoveShouldSetPanResponder: () => true,
			onPanResponderMove: (_, gestureState) => {
				if (gestureState.dx < 0) {
					slideAnimX.setValue(gestureState.dx);
				}
			},
			onPanResponderRelease: (_, gestureState) => {
				// If slid left more than 150px, cancel
				if (gestureState.dx < -150) {
					Animated.timing(slideAnimX, {
						toValue: -500,
						duration: 200,
						useNativeDriver: true
					}).start(() => {
						slideAnimX.setValue(0);
						cancelRecording();
					});
				} else {
					// Return to original position and send
					Animated.spring(slideAnimX, {
						toValue: 0,
						useNativeDriver: true
					}).start(() => {
						stopRecording();
					});
				}
			}
		})
	).current;

	const handleRecordPress = () => {
		Animated.sequence([
			Animated.timing(scaleAnim, {
				toValue: 0.8,
				duration: 100,
				useNativeDriver: true
			}),
			Animated.spring(scaleAnim, {
				toValue: 1,
				friction: 3,
				useNativeDriver: true
			})
		]).start();
	};

	// Cleanup on unmount
	useEffect(() => {
		return () => {
			if (recordingTimerRef.current) {
				clearInterval(recordingTimerRef.current);
			}
			if (recordingRef.current) {
				recordingRef.current.stopAndUnloadAsync();
			}
		};
	}, []);

	// Format duration as MM:SS
	const formatDuration = (seconds: number) => {
		const mins = Math.floor(seconds / 60);
		const secs = seconds % 60;
		return `${mins.toString().padStart(2, '0')}:${secs.toString().padStart(2, '0')}`;
	};

	return (
		<>
			{swipeableMessage != null && (
				<AnimatedReplyBar chatData={chatData} message={swipeableMessage} clearReply={clearReply} />
			)}

			<View style={styles.footerContainer}>
				{!isRecording && (
					<FloaButton
						onPickImage={onPickImage}
						onPickDocument={onPickDocument}
						onPickAudio={onPickAudio}
						navigation={navigation}
						setSelectedData={setSelectedData}
					/>
				)}

				{isRecording ? (
					<Animated.View
						{...panResponder.panHandlers}
						style={[
							styles.recordingContainer,
							{
								backgroundColor: colors.White,
								transform: [{ translateX: slideAnimX }]
							}
						]}
					>
						<View style={styles.recordingContent}>
							<TouchableOpacity onPress={cancelRecording} style={styles.cancelButton}>
								<images.Cross width={20} height={20} />
							</TouchableOpacity>
							<View style={styles.recordingInfo}>
								<View style={styles.recordingDot} />
								<Text style={[styles.recordingText, { color: colors.Black }]}>
									{formatDuration(recordingDuration)}
								</Text>
							</View>
							<Text style={[styles.slideText, { color: colors.Placeholder }]}>
								← Slide to cancel
							</Text>
						</View>
					</Animated.View>
				) : (
					<View style={styles.inputWrapper}>
						<TextInput
							ref={textInputRef}
							value={currentMessage}
							onChangeText={onChangeText}
							placeholder='Type here ...'
							placeholderTextColor={colors.Placeholder}
							cursorColor={theme === 'light' ? colors.Black : colors.White}
							selectionColor={theme === 'light' ? colors.Black : colors.White}
							multiline
							autoCorrect={false}
							spellCheck={false}
							style={[
								styles.textInput,
								{
									color: theme === 'light' ? colors.Black : colors.White
								}
							]}
						/>
					</View>
				)}

				<Animated.View style={{ transform: [{ scale: scaleAnim }] }}>
					{currentMessage.trim().length === 0 ? (
						<TouchableOpacity
							style={[styles.sendButtonView, { backgroundColor: colors.Primary }]}
							onLongPress={() => {
								startRecording();
							}}
							onPressOut={() => {
								if (isRecording) {
									stopRecording();
								}
							}}
							onPress={() => {
								handleRecordPress();
							}}
							delayLongPress={300}
					>
						<Image  source={images.voice} style={[styles.sendImage, {tintColor: 'white'}]}/>
					</TouchableOpacity>
					) : (
						<TouchableOpacity
							style={[styles.sendButtonView, { backgroundColor: colors.Primary }]}
							onPress={handleSendPress}
						>
							<Image source={images.Send} style={styles.sendImage} />
						</TouchableOpacity>
					)}
				</Animated.View>
			</View>
		</>
	);
};

interface AnimatedReplyBarProps {
	chatData: ChatData;
	message: Message;
	clearReply: () => void;
}
const AnimatedReplyBar: React.FC<AnimatedReplyBarProps> = ({ chatData, message, clearReply }) => {
	const slideAnim = useRef(new Animated.Value(-50)).current;
	const opacityAnim = useRef(new Animated.Value(0)).current;

	useEffect(() => {
		Animated.parallel([
			Animated.timing(slideAnim, {
				toValue: 0,
				duration: 200,
				useNativeDriver: true
			}),
			Animated.timing(opacityAnim, {
				toValue: 1,
				duration: 200,
				useNativeDriver: true
			})
		]).start();
	}, []);

	return (
		<Animated.View
			style={{
				transform: [{ translateY: slideAnim }],
				opacity: opacityAnim
			}}
		>
			<ReplyMessageBar chatData={chatData} message={message} clearReply={clearReply} />
		</Animated.View>
	);
};

const styles = StyleSheet.create({
	footerContainer: {
		width: '100%',
		flexDirection: 'row',
		alignItems: 'flex-end',
		paddingHorizontal: 10,
		marginTop: 10,
		marginBottom: Platform.OS == 'ios' ? 20 : 10
	},
	inputWrapper: {
		flex: 1,
		marginHorizontal: 8,
		justifyContent: 'flex-end'
	},
	textInput: {
		borderWidth: 1,
		borderColor: '#F2F2F2',
		backgroundColor: '#F2F2F2',
		borderRadius: 20,
		paddingHorizontal: 16,
		paddingTop: Platform.OS === 'ios' ? 12 : 8,
		paddingBottom: Platform.OS === 'ios' ? 12 : 8,
		fontSize: 16,
		lineHeight: 24,
		textAlignVertical: 'top',
		maxHeight: 96 // grows up to 4 lines
	},
	sendButtonView: {
		height: 44,
		width: 44,
		borderRadius: 22,
		alignItems: 'center',
		justifyContent: 'center',
		marginBottom: 4
	},
	sendAudioView: {
		height: 44,
		alignItems: 'center',
		justifyContent: 'center',
		width: 44,
		borderRadius: 22,	
	},
	sendImage: { height: 22, width: 22 },
	recordingContainer: {
		flex: 1,
		height: 44,
		marginHorizontal: 8,
		marginBottom: 4,
		justifyContent: 'center',
		paddingHorizontal: 12,
		borderRadius: 22,
		borderWidth: 1,
		borderColor: '#F2F2F2'
	},
	recordingContent: {
		flexDirection: 'row',
		alignItems: 'center',
		justifyContent: 'space-between'
	},
	cancelButton: {
		padding: 8
	},
	recordingInfo: {
		flexDirection: 'row',
		alignItems: 'center',
		flex: 1,
		marginLeft: 16
	},
	recordingDot: {
		width: 12,
		height: 12,
		borderRadius: 6,
		backgroundColor: '#FF3B30',
		marginRight: 8
	},
	recordingText: {
		fontSize: 16,
		fontWeight: '600'
	},
	slideText: {
		fontSize: 14,
		marginRight: 8
	}
});

export default CustomChatFooter;
