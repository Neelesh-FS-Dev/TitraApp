import { StyleSheet, Text, View, Image } from 'react-native';
import React from 'react';
import useCustomTheme from '@src/hooks/useCustomTheme';
import { Message } from '@src/types/chat';
import MessageView from './MessageView';
import MessageBubbleView from './MessageBubbleView';
import { useAppSelector } from '@src/redux/store/hooks';
import { RootState } from '@src/redux/store/store';
import { images } from '@src/assets/images';
import Colors from '@src/theme/Colors';
import Ionicons from 'react-native-vector-icons/Ionicons';

// Get file extension from filename
const getFileExtension = (fileName: string): string => {
	return fileName?.split('.').pop()?.toLowerCase() || '';
};

// Get appropriate file icon based on extension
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
			return images.doc; // Default to doc icon for unknown types
	}
};

// Get extension name in uppercase
const getExtensionName = (fileName: string): string => {
	const extension = getFileExtension(fileName);
	return extension.toUpperCase();
};

// Format file size
const formatFileSize = (bytes: number): string => {
	if (bytes === 0) return '0 B';
	const k = 1024;
	const sizes = ['B', 'KB', 'MB', 'GB'];
	const i = Math.floor(Math.log(bytes) / Math.log(k));
	return parseFloat((bytes / Math.pow(k, i)).toFixed(1)) + ' ' + sizes[i];
};

const FileMessage = ({
	message,
	index,
	isCurrentUser,
	selectedMessages
}: {
	message: Message;
	index: number;
	isCurrentUser: boolean;
	selectedMessages: Message[];
}) => {
	const { user } = useAppSelector((state: RootState) => state.auth);
	const { colors } = useCustomTheme();
	const { theme } = useAppSelector((state: RootState) => state.theme);

	const fileName = message.fileName || 'Unknown file';
	const fileIcon = getFileIcon(fileName);
	const fileSize = message.total ? parseInt(message.total) : 0;
	const extensionName = getExtensionName(fileName);

	return (
		<>
			{user?.isBubble ? (
				<MessageBubbleView
					selectedMessages={selectedMessages}
					message={message}
					index={index}
					isCurrentUser={isCurrentUser}
				>
					<View style={styles.fileContainer}>
						<Image source={fileIcon} style={styles.fileIcon} resizeMode='contain' />
						<View style={styles.fileInfo}>
							<Text
								style={[
									styles.fileName,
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
								numberOfLines={2}
							>
								{fileName}
							</Text>
							<Text
								style={[
									styles.fileSizeAndType,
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
								{fileSize > 0 ? `${formatFileSize(fileSize)} • ${extensionName}` : extensionName}
							</Text>
							<View style={styles.tapToOpenContainer}>
								<Ionicons
									name='open-outline'
									size={14}
									color={isCurrentUser ? colors.White : colors.Black}
									style={styles.openIcon}
								/>
								<Text
									style={[
										styles.tapToOpenText,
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
									Tap to open
								</Text>
							</View>
						</View>
					</View>
				</MessageBubbleView>
			) : (
				<MessageView message={message} index={index} isCurrentUser={isCurrentUser}>
					<View style={styles.fileContainer}>
						<Image source={fileIcon} style={styles.fileIcon} resizeMode='contain' />
						<View style={styles.fileInfo}>
							<Text
								style={[
									styles.fileName,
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
								numberOfLines={2}
							>
								{fileName}
							</Text>
							<Text
								style={[
									styles.fileSizeAndType,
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
								{fileSize > 0 ? `${formatFileSize(fileSize)} • ${extensionName}` : extensionName}
							</Text>
							<View style={styles.tapToOpenContainer}>
								<Ionicons
									name='open-outline'
									size={14}
									color={isCurrentUser ? colors.White : colors.Black}
									style={styles.openIcon}
								/>
								<Text
									style={[
										styles.tapToOpenText,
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
									Tap to open
								</Text>
							</View>
						</View>
					</View>
				</MessageView>
			)}
		</>
	);
};

export default React.memo(FileMessage);

const styles = StyleSheet.create({
	fileContainer: {
		flexDirection: 'row',
		alignItems: 'center',
		backgroundColor: Colors.primary,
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
		marginTop: 4
	},
	openIcon: {
		marginRight: 4,
		opacity: 0.7
	},
	tapToOpenText: {
		fontSize: 11,
		fontStyle: 'italic',
		opacity: 0.7
	}
});
