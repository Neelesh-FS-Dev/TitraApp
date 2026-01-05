import useCustomTheme from '@src/hooks/useCustomTheme';
import React from 'react';
import { View, ActivityIndicator, StyleSheet, Modal, ModalProps, StatusBar } from 'react-native';

interface LoadingOverlayProps extends Partial<ModalProps> {
	visible?: boolean;
}

const LoadingOverlay: React.FC<LoadingOverlayProps> = ({ visible = false }) => {
	const { colors } = useCustomTheme();

	return (
		<Modal transparent animationType='none' visible={visible} statusBarTranslucent>
			<StatusBar translucent backgroundColor='transparent' barStyle='light-content' />
			<View style={[StyleSheet.absoluteFillObject, styles.container]}>
				<ActivityIndicator size='large' color={colors.Primary} />
			</View>
		</Modal>
	);
};

const styles = StyleSheet.create({
	container: {
		alignItems: 'center',
		justifyContent: 'center',
		backgroundColor: 'rgba(0, 0, 0, 0.2)'
	}
});

export default LoadingOverlay;
