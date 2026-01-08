import { StyleSheet, Text, View } from 'react-native';
import React from 'react';
import { format } from 'date-fns';
import { Message } from '@src/types/chat';
import useCustomTheme from '@src/hooks/useCustomTheme';
import { useAppSelector } from '@src/redux/store/hooks';
import { RootState } from '@src/redux/store/store';

const DateTimeComponent = ({
	message,
	isCurrentUser
}: {
	message: Message;
	isCurrentUser: boolean;
}) => {
	const { colors } = useCustomTheme();
	const { theme } = useAppSelector((state: RootState) => state.theme);

	return (
		<View style={styles.container}>
			<Text
				style={[
					styles.dateStyle,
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
				{format(new Date(message.isDeleted ? message.deletedAt : message.createdAt), 'hh:mm a')}
			</Text>
		</View>
	);
};

export default DateTimeComponent;

const styles = StyleSheet.create({
	container: { alignItems: 'flex-end', marginTop: 5 },
	dateStyle: {
		fontSize: 10,
		fontWeight: '500',
		marginRight: 5
	}
});
