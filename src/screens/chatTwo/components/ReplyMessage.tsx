import { Platform, StyleSheet, Text, View, TouchableOpacity, Image } from 'react-native';
import React from 'react';
import useCustomTheme from '@src/hooks/useCustomTheme';
import { Message } from '@src/types/chat';
import MessageView from './MessageView';
import MessageBubbleView from './MessageBubbleView';
import AudioFile from './AudioFile';
import { useAppSelector } from '@src/redux/store/hooks';
import { RootState } from '@src/redux/store/store';
import { ChatData } from '@src/navigation/types';
import { text } from 'stream/consumers';
import { FastImage } from '@src/components';
import Video from 'react-native-video';
import Icon from 'react-native-vector-icons/MaterialIcons';
import { images } from '@src/assets/images';
import Ionicons from 'react-native-vector-icons/Ionicons';

const ReplyMessage = ({
	message,
	index,
	isCurrentUser,
	selectedMessages,
	allMessages,
	myId,
	chatData
}: {
	message: Message;
	index: number;
	isCurrentUser: boolean;
	selectedMessages: Message[];
	allMessages: Message[];
	myId: string;
	chatData: ChatData;
}) => {
	const { user } = useAppSelector((state: RootState) => state.auth);
	const { colors } = useCustomTheme();
	const { theme } = useAppSelector((state: RootState) => state.theme);

	// Helper function to format duration (seconds to MM:SS)
	const formatDuration = (seconds: number) => {
		const mins = Math.floor(seconds / 60);
		const secs = seconds % 60;
		return `${mins}:${secs.toString().padStart(2, '0')}`;
	};

	// Helper function to format file size or pages
	const formatFileInfo = (total: string, fileName: string) => {
		if (!total) return '';
		
		const num = parseInt(total);
		if (isNaN(num)) return '';
		
		// If it's a small number (likely pages), show as pages
		if (num <= 100) {
			return `${num} page${num !== 1 ? 's' : ''}`;
		}
		
		// If it's a larger number, format as file size
		const kb = num / 1024;
		const mb = kb / 1024;
		
		if (mb >= 1) {
			return `${mb.toFixed(1)} MB`;
		} else if (kb >= 1) {
			return `${kb.toFixed(1)} KB`;
		} else {
			return `${num} bytes`;
		}
	};

	// Helper function to get file extension
	const getFileExtension = (fileName: string): string => {
		return fileName?.split('.').pop()?.toLowerCase() || '';
	};

	// Helper function to get file icon
	const getFileIcon = (fileName: string) => {
		const extension = getFileExtension(fileName);
		switch (extension) {
			case 'pdf':
				return images.pdf;
			case 'doc':
			case 'docx':
				return images.doc;
			case 'xls':
			case 'xlsx':
				return images.xls;
			case 'ppt':
			case 'pptx':
				return images.pptx;
			default:
				return images.doc;
		}
	};

	// Helper function to format file size
	const formatFileSize = (bytes: number): string => {
		if (bytes === 0) return '0 B';
		const k = 1024;
		const sizes = ['B', 'KB', 'MB', 'GB'];
		const i = Math.floor(Math.log(bytes) / Math.log(k));
		return parseFloat((bytes / Math.pow(k, i)).toFixed(1)) + ' ' + sizes[i];
	};

	const getParentMessage = (messageId: string) => {
		const parentMessage = allMessages.find((msg) => msg._id === messageId);
		if (parentMessage?.type == 'call') {
			return {
				text: parentMessage?.text?.split(',')[0],
				senderName:
					parentMessage?.senderId === myId
						? 'You'
						: chatData.friend_name === ''
							? parentMessage?.senderName || 'Unknown'
							: chatData.friend_name,
				type: parentMessage?.type
			};
		} else if (parentMessage?.type == 'text') {
			return {
				text: parentMessage?.text,
				senderName:
					parentMessage?.senderId === myId
						? 'You'
						: chatData.friend_name === ''
							? parentMessage?.senderName || 'Unknown'
							: chatData.friend_name,
				type: parentMessage?.type
			};
		} else if (parentMessage?.type == 'image') {
			return {
				text: parentMessage?.image,
				senderName:
					parentMessage?.senderId === myId
						? 'You'
						: chatData.friend_name === ''
							? parentMessage?.senderName || 'Unknown'
							: chatData.friend_name,
				type: parentMessage?.type
			};
		} else if (parentMessage?.type == 'video') {
			return {
				text: parentMessage?.video,
				senderName:
					parentMessage?.senderId === myId
						? 'You'
						: chatData.friend_name === ''
							? parentMessage?.senderName || 'Unknown'
							: chatData.friend_name,
				type: parentMessage?.type
			};
		} else if (parentMessage?.type == 'audio' || parentMessage?.audio) {
			return {
				text: 'Voice message',
				senderName:
					parentMessage?.senderId === myId
						? 'You'
						: chatData.friend_name === ''
							? parentMessage?.senderName || 'Unknown'
							: chatData.friend_name,
				type: 'audio',
				duration: parentMessage?.total
			};
		} else if (parentMessage?.file) {
			return {
				text: parentMessage?.fileName || 'Document',
				senderName:
					parentMessage?.senderId === myId
						? 'You'
						: chatData.friend_name === ''
							? parentMessage?.senderName || 'Unknown'
							: chatData.friend_name,
				type: 'file',
				size: parentMessage?.total
			};
		}
	};

	const getParentMessageView = (message: string) => {
		const parentMessage = getParentMessage(message);
		
		if (parentMessage?.type === 'text') {
			return (
				<Text
					style={[
						styles.text,
						{
							color: isCurrentUser
								? theme === 'light'
									? colors.White
									: colors.Black
								: theme === 'light'
									? colors.Black
									: colors.White
						}
					]}
				>
					{parentMessage.text}
				</Text>
			);
		} else if (parentMessage?.type === 'call') {
			return (
				<Text
					style={[
						styles.text,
						{
							color: isCurrentUser
								? theme === 'light'
									? colors.White
									: colors.Black
								: theme === 'light'
									? colors.Black
									: colors.White
						}
					]}
				>
					{parentMessage.text}
				</Text>
			);
		} else if (parentMessage?.type === 'image') {
			return <FastImage uri={parentMessage.text} style={styles.image} />;
		} else if (parentMessage?.type === 'video') {
			return <FastImage uri={parentMessage.text} style={styles.image} />;
		} else if (parentMessage?.type === 'audio') {
			return (
				<Text
					style={[
						styles.text,
						{
							color: isCurrentUser
								? theme === 'light'
									? colors.White
									: colors.Black
								: theme === 'light'
									? colors.Black
									: colors.White
						}
					]}
				>
					{parentMessage.text}
					{parentMessage.duration && ` (${formatDuration(parseInt(parentMessage.duration))})`}
				</Text>
			);
		} else if (parentMessage?.type === 'file') {
			return (
				<Text
					style={[
						styles.text,
						{
							color: isCurrentUser
								? theme === 'light'
									? colors.White
									: colors.Black
								: theme === 'light'
									? colors.Black
									: colors.White
						}
					]}
				>
					{parentMessage.text}
					{parentMessage.size && ` (${formatFileInfo(parentMessage.size, parentMessage.text)})`}
				</Text>
			);
		}
	};
	const getChildMessageView = (message: Message) => {
		if (message?.type === 'text') {
			return (
				<Text
					style={[
						styles.text,
						{
							color: isCurrentUser
								? theme === 'light'
									? colors.White
									: colors.Black
								: theme === 'light'
									? colors.Black
									: colors.White
						}
					]}
				>
					{message.text}
				</Text>
			);
		} else if (message?.type === 'call') {
			return (
				<Text
					style={[
						styles.text,
						{
							color: isCurrentUser
								? theme === 'light'
									? colors.White
									: colors.Black
								: theme === 'light'
									? colors.Black
									: colors.White
						}
					]}
				>
					{message.text}
				</Text>
			);
		} else if (message?.type === 'image') {
			return <FastImage uri={message?.image} style={styles.image} />;
		} else if (message?.type === 'video') {
			return (
				<View style={styles.videoContainer}>
					<Video
						source={{ uri: message?.video }}
						style={styles.video}
						resizeMode="cover"
						repeat={false}
						paused={true}
						muted={true}
						controls={false}
					/>
					<View style={styles.playButtonOverlay}>
						<Icon name="play-arrow" size={30} color="white" />
					</View>
				</View>
			);
		} else if (message?.type === 'location') {
			return (
				<View style={styles.locationContainer}>
					<Icon name="location-on" size={20} color={colors.Primary} />
					<Text
						style={[
							styles.text,
							{
								color: isCurrentUser
									? theme === 'light'
										? colors.White
										: colors.Black
									: theme === 'light'
										? colors.Black
										: colors.White
							}
						]}
					>
						Location
					</Text>
				</View>
			);
		} else if (message?.type === 'audio' || message?.audio || 
			message?.type === 'audio/mpeg' || message?.type === 'audio/mp3' || 
			message?.type === 'audio/wav' || message?.type === 'audio/m4a' || 
			message?.type === 'audio/aac' || message?.type === 'audio/ogg' ||
			message?.type?.startsWith('audio/')) {
			return (
				<AudioFile
					selectedMessages={selectedMessages}
					message={message}
					index={index}
					isCurrentUser={isCurrentUser}
					showTime={false}
				/>
			);
		} else if (message?.file || message?.type === 'application/pdf' ||
			message?.type === 'application/msword' ||
			message?.type === 'application/vnd.openxmlformats-officedocument.wordprocessingml.document' ||
			message?.type === 'application/vnd.ms-excel' ||
			message?.type === 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet' ||
			message?.type === 'application/vnd.ms-powerpoint' ||
			message?.type === 'application/vnd.openxmlformats-officedocument.presentationml.presentation') {
			const fileName = message.fileName || 'Unknown file';
			const fileIcon = getFileIcon(fileName);
			const fileSize = message.total ? parseInt(message.total) : 0;
			const extension = getFileExtension(fileName).toUpperCase();
			
			return (
				<View style={styles.fileContainer}>
					<Image source={fileIcon} style={styles.fileIcon} resizeMode='contain' />
					<View style={styles.fileInfo}>
						<Text
							style={[
								styles.fileName,
								{
									color: colors.White
								}
							]}
							numberOfLines={2}
						>
							{fileName}
						</Text>
						<Text
							style={[
								styles.fileSizeAndType,
								{
									color: colors.White
								}
							]}
						>
							{fileSize > 0 ? `${formatFileSize(fileSize)} • ${extension}` : extension}
						</Text>
						<View style={styles.tapToOpenContainer}>
							<Ionicons
								name='open-outline'
								size={14}
								color={colors.White}
								style={styles.openIcon}
							/>
							<Text
								style={[
									styles.tapToOpenText,
									{
										color: colors.White
									}
								]}
							>
								Tap to open
							</Text>
						</View>
					</View>
				</View>
			);
		}
	};
	return (
		<>
			{user?.isBubble ? (
				<MessageBubbleView
					selectedMessages={selectedMessages}
					message={message}
					index={index}
					isCurrentUser={isCurrentUser}
				>
					<View>
						<View
							style={[
								{
									backgroundColor: isCurrentUser ? colors.Primary : colors.Bubble
								},
								styles.replyMessageView,
								styles.shadow
							]}
						>
							<Text
								style={[
									styles.name,
									{
										color: isCurrentUser
											? theme === 'light'
												? colors.White
												: colors.Black
											: theme === 'light'
												? colors.Black
												: colors.White
									}
								]}
							>
								{getParentMessage(message.replyMessage)?.senderName}
							</Text>
							{getParentMessageView(message.replyMessage)}
						</View>
						{getChildMessageView(message)}
					</View>
				</MessageBubbleView>
			) : (
				<MessageView message={message} index={index} isCurrentUser={isCurrentUser}>
					<View>
						<View
							style={[
								{
									backgroundColor: isCurrentUser ? colors.Primary : colors.Bubble
								},
								styles.replyMessageView,
								styles.shadow
							]}
						>
							<Text
								style={[
									styles.name,
									{
										color: isCurrentUser
											? theme === 'light'
												? colors.White
												: colors.Black
											: theme === 'light'
												? colors.Black
												: colors.White
									}
								]}
							>
								{getParentMessage(message.replyMessage)?.senderName}
							</Text>
							{getParentMessageView(message.replyMessage)}
						</View>
						{getChildMessageView(message)}
					</View>
				</MessageView>
			)}
		</>
	);
};

export default React.memo(ReplyMessage);

const styles = StyleSheet.create({
	text: {
		fontSize: 15,
		lineHeight: 22,
		marginRight: 10
	},
	name: {
		fontSize: 12,
		lineHeight: 18,
		marginRight: 10,
		marginBottom: 5
	},
	shadow: {
		...Platform.select({
			ios: {
				shadowColor: '#000',
				shadowOffset: { width: 0, height: 2 },
				shadowOpacity: 0.2,
				shadowRadius: 6
			},
			android: {
				elevation: 5
			}
		})
	},
	replyMessageView: {
		padding: 5,
		borderRadius: 6,
		borderLeftWidth: 4,
		borderLeftColor: '#F0F8FF',
		marginBottom: 15,
		marginLeft: -2
	},
	image: { height: 200, width: 200, borderRadius: 6, overflow: 'hidden' },
	videoContainer: {
		position: 'relative',
		height: 200,
		width: 200,
		borderRadius: 6,
		overflow: 'hidden',
		backgroundColor: '#000'
	},
	video: {
		height: '100%',
		width: '100%'
	},
	playButtonOverlay: {
		position: 'absolute',
		top: 0,
		left: 0,
		right: 0,
		bottom: 0,
		justifyContent: 'center',
		alignItems: 'center',
		backgroundColor: 'rgba(0, 0, 0, 0.3)'
	},
	fileContainer: {
		flexDirection: 'row',
		alignItems: 'center',
		backgroundColor: '#24B38A',
		padding: 10,
		borderLeftWidth: 4,
		borderColor: 'white',
		width: 250,
		borderRadius: 8,
		shadowColor: '#000',
		shadowOffset: {
			width: 0,
			height: 2
		},
		shadowOpacity: 0.25,
		shadowRadius: 3.84,
		elevation: 5
	},
	fileIcon: {
		width: 30,
		height: 30,
		marginRight: 10
	},
	fileInfo: {
		flex: 1
	},
	fileName: {
		fontSize: 15,
		lineHeight: 20,
		marginBottom: 2,
		fontWeight: '500'
	},
	fileSizeAndType: {
		fontSize: 12,
		lineHeight: 16,
		opacity: 0.8,
		marginBottom: 4
	},
	tapToOpenContainer: {
		flexDirection: 'row',
		alignItems: 'center',
		marginTop: 4,
	},
	openIcon: {
		marginRight: 4,
		opacity: 0.7
	},
	tapToOpenText: {
		fontSize: 11,
		fontStyle: 'italic',
		opacity: 0.7
	},
	locationContainer: {
		flexDirection: 'row',
		alignItems: 'center',
		backgroundColor: '#F5F5F5',
		padding: 10,
		borderLeftWidth: 4,
		borderColor: '#24B38A',
		borderRadius: 8,
		width: 150
	}
});
