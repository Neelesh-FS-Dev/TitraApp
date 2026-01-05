import useCustomTheme from '@src/hooks/useCustomTheme';
import { useAppSelector } from '@src/redux/store/hooks';
import { RootState } from '@src/redux/store/store';
import { Message } from '@src/types/chat';
import React, { useEffect } from 'react';
import {
	Modal,
	View,
	Text,
	TouchableOpacity,
	TouchableWithoutFeedback,
	StyleSheet,
	Animated,
	useWindowDimensions
} from 'react-native';

interface LogoutConfirmationModalProps {
	myId: string;
	selectedMessages: Message[];
	visible: boolean;
	onClose: () => void;
	onCancel: () => void;
	deleteForEveryOne: () => void;
	deleteForMe: () => void;
}

const LogoutConfirmationModal: React.FC<LogoutConfirmationModalProps> = ({
	myId,
	selectedMessages,
	visible,
	onClose,
	onCancel,
	deleteForEveryOne,
	deleteForMe
}) => {
	const scaleValue = new Animated.Value(0);
	const { colors } = useCustomTheme();
	const { width } = useWindowDimensions();
	const { theme } = useAppSelector((state: RootState) => state.theme);
	const hasDeletedMessage = selectedMessages.some((message) => message.isDeleted === true);
	const hasOtherSender = selectedMessages.some((message) => message.senderId !== myId);

	useEffect(() => {
		if (visible) {
			Animated.spring(scaleValue, {
				toValue: 1,
				useNativeDriver: true
			}).start();
		} else {
			scaleValue.setValue(0);
		}
	}, [visible]);
	return (
		<View>
			<Modal transparent visible={visible} animationType='fade' onRequestClose={onClose}>
				<TouchableWithoutFeedback onPress={onClose}>
					<View style={styles.overlay}>
						<Animated.View
							style={[
								styles.modalContainer,
								{ transform: [{ scale: scaleValue }] },
								{ width: width - 50 }
							]}
						>
							<Text
								style={[styles.heading, { color: theme == 'light' ? colors.Black : colors.White }]}
							>
								Delete message?
							</Text>
							<View style={styles.descView}>
								{hasDeletedMessage == false && hasOtherSender == false && (
									<TouchableOpacity onPress={deleteForEveryOne}>
										<Text style={[styles.description, { color: colors.Primary }]}>
											Delete for everyone
										</Text>
									</TouchableOpacity>
								)}
								<TouchableOpacity onPress={deleteForMe}>
									<Text style={[styles.description, { color: colors.Primary }]}>Delete for me</Text>
								</TouchableOpacity>
								<TouchableOpacity onPress={onCancel}>
									<Text style={[styles.description, { color: colors.Primary }]}>Cancel</Text>
								</TouchableOpacity>
							</View>
						</Animated.View>
					</View>
				</TouchableWithoutFeedback>
			</Modal>
		</View>
	);
};

const styles = StyleSheet.create({
	overlay: {
		flex: 1,
		backgroundColor: 'rgba(0,0,0,0.5)',
		justifyContent: 'center',
		alignItems: 'center',
		position: 'absolute',
		top: 0,
		left: 0,
		right: 0,
		bottom: 0
	},
	modalContainer: {
		backgroundColor: '#fff',
		borderRadius: 20,
		padding: 30,
		elevation: 5,
		shadowColor: '#000',
		shadowOffset: { width: 0, height: 2 },
		shadowOpacity: 0.3,
		shadowRadius: 10
	},
	heading: {
		fontSize: 16,
		fontWeight: '300',
		marginBottom: 10,
		color: '#333'
	},
	description: {
		fontSize: 18,
		textAlign: 'right',
		marginTop: 25
	},
	descView: { alignSelf: 'flex-end' }
});

export default LogoutConfirmationModal;
