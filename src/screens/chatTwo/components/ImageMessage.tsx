import { StyleSheet, TouchableOpacity } from 'react-native';
import React, { useState } from 'react';
import { Message } from '@src/types/chat';
import MessageView from './MessageView';
import MessageBubbleView from './MessageBubbleView';
import { useAppSelector } from '@src/redux/store/hooks';
import { RootState } from '@src/redux/store/store';
import { FastImage, FullScreenImageModal } from '@src/components';

const ImageMessage = ({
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
	const [isFullScreenVisible, setIsFullScreenVisible] = useState(false);

	const handleImagePress = () => {
		setIsFullScreenVisible(true);
	};

	const handleCloseFullScreen = () => {
		setIsFullScreenVisible(false);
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
					<TouchableOpacity
						onPress={handleImagePress}
						onLongPress={onLongPress}
						activeOpacity={0.8}
					>
						<FastImage uri={message?.image} style={styles.text} />
					</TouchableOpacity>
				</MessageBubbleView>
			) : (
				<MessageView message={message} index={index} isCurrentUser={isCurrentUser}>
					<TouchableOpacity
						onPress={handleImagePress}
						onLongPress={onLongPress}
						activeOpacity={0.8}
					>
						<FastImage uri={message?.image} style={styles.text} />
					</TouchableOpacity>
				</MessageView>
			)}

			<FullScreenImageModal
				visible={isFullScreenVisible}
				imageUri={message?.image}
				onClose={handleCloseFullScreen}
			/>
		</>
	);
};

export default React.memo(ImageMessage);

const styles = StyleSheet.create({
	text: { height: 200, width: 200, borderRadius: 6, overflow: 'hidden' }
});
