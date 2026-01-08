import React from 'react';
import { StyleSheet, View } from 'react-native';
import MaterialIcons from 'react-native-vector-icons/MaterialCommunityIcons';
import Ionicons from 'react-native-vector-icons/Ionicons';
import { Message } from '@src/types/chat';
const MessageStatus = ({ message }: { message: Message }) => {
	const Ionicon = Ionicons as unknown as React.FC<{
		name: string;
		size: number;
		color: string;
	}>;

	let iconName = 'checkmark';
	let iconColor = '#FFF';

	if (message.msgStatus === 'sent') {
		iconName = 'checkmark';
		iconColor = '#FFF';
	} else if (message.msgStatus === 'delivered') {
		iconName = 'checkmark-done';
		iconColor = '#FFF';
	} else if (message.msgStatus === 'seen') {
		iconName = 'checkmark-done';
		iconColor = '#4fc3f7';
	} else if (message.msgStatus === 'pending') {
		return (
			<MaterialIcons
				name='clock-time-four-outline'
				size={12}
				color='#FFF'
				style={styles.pendingIcon}
			/>
		);
	} else if (message.msgStatus === 'uploading') {
		return (
			<MaterialIcons
				name='clock-time-four-outline'
				size={12}
				color='red'
				style={styles.pendingIcon}
			/>
		);
	}

	return (
		<View style={styles.container}>
			<Ionicon name={iconName} size={18} color={iconColor} />
		</View>
	);
};

export default MessageStatus;

const styles = StyleSheet.create({
	container: {
		marginLeft: 0,
		marginTop: 3
	},
	pendingIcon: { marginTop: 5 }
});
