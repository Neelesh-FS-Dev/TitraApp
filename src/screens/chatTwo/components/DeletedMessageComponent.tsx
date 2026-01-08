import { StyleSheet, Text, View, Image } from 'react-native';
import React from 'react';
import useCustomTheme from '@src/hooks/useCustomTheme';
import { Message } from '@src/types/chat';
import MessageView from './MessageView';
import MessageBubbleView from './MessageBubbleView';
import { useAppSelector } from '@src/redux/store/hooks';
import { RootState } from '@src/redux/store/store';
import { images } from '@src/assets/images';

const DeletedMessage = ({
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

	return (
		<>
			{user?.isBubble ? (
				<MessageBubbleView
					selectedMessages={selectedMessages}
					message={message}
					index={index}
					isCurrentUser={isCurrentUser}
				>
					<View style={styles.container}>
						<Image
							tintColor={isCurrentUser ? colors.White : colors.Black}
							source={images.Prohibited}
							style={styles.imageStyle}
						/>
						<Text
							style={[styles.textStyle, { color: isCurrentUser ? colors.White : colors.Black }]}
						>
							{isCurrentUser ? 'You deleted this message' : 'This message was deleted'}
						</Text>
					</View>
				</MessageBubbleView>
			) : (
				<MessageView message={message} index={index} isCurrentUser={isCurrentUser}>
					<View style={styles.container}>
						<Image
							tintColor={isCurrentUser ? colors.White : colors.Black}
							source={images.Prohibited}
							style={styles.imageStyle}
						/>
						<Text
							style={[styles.textStyle, { color: isCurrentUser ? colors.White : colors.Black }]}
						>
							{isCurrentUser ? 'You deleted this message' : 'This message was deleted'}
						</Text>
					</View>
				</MessageView>
			)}
		</>
	);
};

export default React.memo(DeletedMessage);

const styles = StyleSheet.create({
	container: { flexDirection: 'row', alignItems: 'center' },
	textStyle: { fontSize: 12, fontWeight: '400', marginLeft: 5 },
	imageStyle: { height: 12, width: 12 }
});
