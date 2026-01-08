import { StyleSheet, Text } from 'react-native';
import React from 'react';
import useCustomTheme from '@src/hooks/useCustomTheme';
import { Message } from '@src/types/chat';
import MessageView from './MessageView';
import MessageBubbleView from './MessageBubbleView';
import { useAppSelector } from '@src/redux/store/hooks';
import { RootState } from '@src/redux/store/store';

const TextMessage = ({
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

	return (
		<>
			{user?.isBubble ? (
				<MessageBubbleView
					selectedMessages={selectedMessages}
					message={message}
					index={index}
					isCurrentUser={isCurrentUser}
				>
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
				</MessageBubbleView>
			) : (
				<MessageView message={message} index={index} isCurrentUser={isCurrentUser}>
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
				</MessageView>
			)}
		</>
	);
};

export default React.memo(TextMessage);

const styles = StyleSheet.create({
	text: {
		fontSize: 15,
		lineHeight: 22,
		marginRight: 10
	}
});
