import {
	StyleSheet,
	View,
	TouchableOpacity,
	Modal,
	Dimensions,
	StatusBar,
	Text,
	Animated
} from 'react-native';
import React, { useState, useRef } from 'react';
import Video from 'react-native-video';
import Icon from 'react-native-vector-icons/MaterialIcons';
import { Message } from '@src/types/chat';
import MessageView from './MessageView';
import MessageBubbleView from './MessageBubbleView';
import { useAppSelector } from '@src/redux/store/hooks';
import { RootState } from '@src/redux/store/store';

const VideoMessage = ({
	message,
	index,
	isCurrentUser,
	selectedMessages,
	onLongPress
}: {
	message: Message;
	index: number;
	isCurrentUser: boolean;
	selectedMessages: Message[];
	onLongPress?: () => void;
}) => {
	const { user } = useAppSelector((state: RootState) => state.auth);
	const [isModalVisible, setIsModalVisible] = useState(false);
	const [isVideoPlaying, setIsVideoPlaying] = useState(true);
	const [currentTime, setCurrentTime] = useState(0);
	const [duration, setDuration] = useState(0);
	// eslint-disable-next-line @typescript-eslint/no-explicit-any
	const videoRef = useRef<any>(null);

	const handleVideoPress = () => {
		setIsModalVisible(true);
		setIsVideoPlaying(true);
	};

	const handleCloseModal = () => {
		setIsModalVisible(false);
		setIsVideoPlaying(false);
		setCurrentTime(0);
	};

	const handleTogglePlay = () => {
		setIsVideoPlaying(!isVideoPlaying);
	};

	const handleProgress = (data: { currentTime: number }) => {
		setCurrentTime(data.currentTime);
	};

	const handleLoad = (data: { duration: number }) => {
		setDuration(data.duration);
	};

	const handleSeek = (progress: number) => {
		if (videoRef.current && duration > 0) {
			const seekTime = (progress / 100) * duration;
			videoRef.current.seek(seekTime);
		}
	};

	const handleFastForward = () => {
		if (videoRef.current) {
			const newTime = Math.min(currentTime + 10, duration);
			videoRef.current.seek(newTime);
		}
	};

	const handleRewind = () => {
		if (videoRef.current) {
			const newTime = Math.max(currentTime - 10, 0);
			videoRef.current.seek(newTime);
		}
	};

	const formatTime = (timeInSeconds: number) => {
		const minutes = Math.floor(timeInSeconds / 60);
		const seconds = Math.floor(timeInSeconds % 60);
		return `${minutes}:${seconds.toString().padStart(2, '0')}`;
	};

	const renderVideoThumbnail = () => (
		<View style={styles.videoContainer}>
			<Video
				source={{ uri: message?.video || message?.image }}
				style={styles.video}
				resizeMode='cover'
				paused={true}
				muted={true}
				repeat={false}
				controls={false}
			/>
			<TouchableOpacity
				onPress={handleVideoPress}
				onLongPress={onLongPress}
				style={styles.playButton}
				activeOpacity={0.8}
			>
				<Icon name='play-arrow' size={30} color='white' />
			</TouchableOpacity>
		</View>
	);

	const renderFullScreenVideo = () => (
		<Modal
			visible={isModalVisible}
			animationType='fade'
			onRequestClose={handleCloseModal}
			statusBarTranslucent
		>
			<StatusBar hidden />
			<View style={styles.fullScreenContainer}>
				<Animated.View style={styles.header}>
					<TouchableOpacity style={styles.closeButton} onPress={handleCloseModal}>
						<Icon name='close' size={24} color='white' />
					</TouchableOpacity>
				</Animated.View>

				<Video
					ref={videoRef}
					source={{ uri: message?.video || message?.image }}
					style={styles.fullScreenVideo}
					resizeMode='contain'
					paused={!isVideoPlaying}
					muted={false}
					repeat={false}
					controls={false}
					onProgress={handleProgress}
					onLoad={handleLoad}
					onEnd={() => {
						setIsVideoPlaying(false);
						setCurrentTime(0);
					}}
				/>

				{/* Custom Controls */}
				<View style={styles.controlsContainer}>
					<View style={styles.progressContainer}>
						<Text style={styles.timeText}>{formatTime(currentTime)}</Text>
						<TouchableOpacity
							style={styles.progressBar}
							onPress={(event) => {
								const { locationX } = event.nativeEvent;
								const progressBarWidth = screenWidth - 120; // Account for time labels
								const progress = (locationX / progressBarWidth) * 100;
								handleSeek(Math.max(0, Math.min(100, progress)));
							}}
							activeOpacity={1}
						>
							<View style={styles.progressTrack}>
								<View
									style={[
										styles.progressFill,
										{ width: `${duration > 0 ? (currentTime / duration) * 100 : 0}%` }
									]}
								/>
								<View
									style={[
										styles.progressThumb,
										{ left: `${duration > 0 ? (currentTime / duration) * 100 : 0}%` }
									]}
								/>
							</View>
						</TouchableOpacity>
						<Text style={styles.timeText}>{formatTime(duration)}</Text>
					</View>

					<View style={styles.controlButtons}>
						<TouchableOpacity onPress={handleRewind} style={styles.controlButton}>
							<Icon name='replay-10' size={25} color='white' />
						</TouchableOpacity>

						<TouchableOpacity onPress={handleTogglePlay} style={styles.controlButton}>
							<Icon name={isVideoPlaying ? 'pause' : 'play-arrow'} size={30} color='white' />
						</TouchableOpacity>

						<TouchableOpacity onPress={handleFastForward} style={styles.controlButton}>
							<Icon name='forward-10' size={25} color='white' />
						</TouchableOpacity>
					</View>
				</View>
			</View>
		</Modal>
	);

	return (
		<>
			{user?.isBubble ? (
				<MessageBubbleView
					selectedMessages={selectedMessages}
					message={message}
					index={index}
					isCurrentUser={isCurrentUser}
				>
					{renderVideoThumbnail()}
				</MessageBubbleView>
			) : (
				<MessageView message={message} index={index} isCurrentUser={isCurrentUser}>
					{renderVideoThumbnail()}
				</MessageView>
			)}
			{renderFullScreenVideo()}
		</>
	);
};

export default React.memo(VideoMessage);

const { width: screenWidth, height: screenHeight } = Dimensions.get('window');

const styles = StyleSheet.create({
	videoContainer: {
		height: 200,
		width: 200,
		borderRadius: 6,
		overflow: 'hidden',
		backgroundColor: '#000',
		position: 'relative'
	},
	video: {
		height: '100%',
		width: '100%'
	},
	playButton: {
		position: 'absolute',
		top: 0,
		left: 0,
		right: 0,
		bottom: 0,
		justifyContent: 'center',
		alignItems: 'center',
		backgroundColor: 'rgba(0, 0, 0, 0.3)'
	},
	fullScreenContainer: {
		flex: 1,
		backgroundColor: '#000'
	},
	closeButton: {
		width: 40,
		height: 40,
		borderRadius: 20,
		backgroundColor: 'rgba(255,255,255,0.2)',
		justifyContent: 'center',
		alignItems: 'center',
		alignSelf: 'flex-end'
	},
	fullScreenVideo: {
		width: screenWidth,
		height: screenHeight,
		position: 'absolute',
		top: 0,
		left: 0
	},
	header: {
		position: 'absolute',
		top: 30,
		right: 0,
		left: 0,
		zIndex: 10,
		paddingTop: 10,
		paddingHorizontal: 20,
		paddingBottom: 10,
		backgroundColor: 'rgba(0,0,0,0.3)'
	},
	controlsContainer: {
		position: 'absolute',
		bottom: 0,
		left: 0,
		right: 0,
		backgroundColor: 'rgba(0, 0, 0, 0.7)',
		paddingHorizontal: 20,
		paddingVertical: 20
	},
	progressContainer: {
		flexDirection: 'row',
		alignItems: 'center',
		marginBottom: 15
	},
	timeText: {
		color: 'white',
		fontSize: 12,
		minWidth: 40,
		textAlign: 'center'
	},
	progressBar: {
		flex: 1,
		height: 30,
		marginHorizontal: 10,
		justifyContent: 'center'
	},
	progressTrack: {
		height: 4,
		backgroundColor: 'rgba(255, 255, 255, 0.3)',
		borderRadius: 2,
		position: 'relative'
	},
	progressFill: {
		height: 4,
		backgroundColor: '#fff',
		borderRadius: 2,
		position: 'absolute',
		top: 0,
		left: 0
	},
	progressThumb: {
		width: 12,
		height: 12,
		backgroundColor: '#fff',
		borderRadius: 6,
		position: 'absolute',
		top: -4,
		marginLeft: -6
	},
	controlButtons: {
		flexDirection: 'row',
		justifyContent: 'center',
		alignItems: 'center',
		gap: 20
	},
	controlButton: {
		padding: 12,
		backgroundColor: 'rgba(255, 255, 255, 0.2)',
		borderRadius: 30,
		alignItems: 'center',
		justifyContent: 'center',
		minWidth: 50,
		minHeight: 50
	}
});
