import {
	GestureResponderEvent,
	StyleSheet,
	TouchableOpacity,
	View,
	Text,
	Image
} from 'react-native';
import React from 'react';
import { images } from '@src/assets/images';
import useCustomTheme from '@src/hooks/useCustomTheme';
import { useAppSelector } from '@src/redux/store/hooks';
import { RootState } from '@src/redux/store/store';

const ProfileView = ({
	onBackPress,
	onDeletePress,
	length
}: {
	onBackPress: (event: GestureResponderEvent) => void;
	onDeletePress: (event: GestureResponderEvent) => void;
	length: number;
}) => {
	const { colors } = useCustomTheme();
	const { theme } = useAppSelector((state: RootState) => state.theme);
	return (
		<View style={styles.profileView}>
			<TouchableOpacity hitSlop={styles.hitSlop} style={styles.backButton} onPress={onBackPress}>
				<images.Back width={25} height={25} />
			</TouchableOpacity>

			<View style={styles.messageContainer}>
				<Text style={[styles.count, {}]}>{length}</Text>
			</View>

			<View style={styles.callView}>
				<TouchableOpacity
					hitSlop={styles.hitSlop}
					style={styles.backButton}
					onPress={onDeletePress}
				>
					<Image
						source={images.Trash}
						tintColor={theme == 'light' ? colors.White : colors.Black}
						style={styles.trashIcon}
					/>
				</TouchableOpacity>
				<TouchableOpacity hitSlop={styles.hitSlop} style={styles.rightButton} onPress={() => {}}>
					<Image
						source={images.More}
						tintColor={theme == 'light' ? colors.White : colors.Black}
						style={styles.moreIcon}
					/>
				</TouchableOpacity>
			</View>
		</View>
	);
};

export default ProfileView;

const styles = StyleSheet.create({
	profileView: {
		flexDirection: 'row',
		alignItems: 'center',
		marginBottom: 15,
		borderRadius: 8
	},
	backButton: { marginRight: 10 },
	rightButton: { marginRight: 0, marginLeft: 5 },
	hitSlop: { top: 5, bottom: 5, left: 5, right: 5 },
	count: { fontSize: 20, fontWeight: 'bold', color: '#FFF' },
	callView: {
		flexDirection: 'row',
		alignItems: 'center'
	},
	messageContainer: {
		flex: 1,
		marginLeft: 0
	},
	trashIcon: { height: 25, width: 20 },
	moreIcon: { height: 27, width: 20 }
});
