import { HeightStandards } from '@src/theme/GlobalStyle';
import useCustomTheme from '@src/hooks/useCustomTheme';
import Entypo from 'react-native-vector-icons/Entypo';
import { RootState } from '@src/redux/store/store';
import { useSelector } from 'react-redux';
import React, { useState } from 'react';
import {
	View,
	TextInput,
	StyleSheet,
	TextInputProps,
	TextStyle,
	ViewStyle,
	TouchableOpacity
} from 'react-native';

interface InputPasswordProps extends TextInputProps {
	value: string;
	containerStyle?: ViewStyle;
	inputStyle?: TextStyle;
	reference?: React.Ref<TextInput>;
	leftIcon?: React.ReactNode;
	onChangeText: (text: string) => void;
	onSubmit: () => void;
}

const InputPassword: React.FC<InputPasswordProps> = ({
	value,
	onChangeText,
	onSubmit,
	containerStyle,
	inputStyle,
	reference,
	leftIcon,
	...props
}) => {
	const EntypoIcon = Entypo as unknown as React.FC<{ name: string; size: number; color: string }>;
	const { colors } = useCustomTheme();
	const [isSecure, setIsSecure] = useState(true);
	const { theme } = useSelector((state: RootState) => state.theme);

	const handleChangeText = (text: string) => onChangeText(text);
	const dynamicInputStyle: ViewStyle = {
		borderColor: colors.Border,
		paddingLeft: leftIcon ? 36 : 12
	};
	return (
		<View style={{}}>
			<View style={[styles.inputContainer, dynamicInputStyle, containerStyle]}>
				<View style={styles.leftIconContainer}>{leftIcon}</View>

				<TextInput
					ref={reference}
					style={[
						styles.input,
						inputStyle,
						{ color: theme == 'light' ? colors.Black : colors.White }
					]}
					value={value}
					onChangeText={handleChangeText}
					textContentType='none'
					autoCorrect={false}
					autoComplete='off'
					cursorColor={
						value.length == 0 ? colors.Placeholder : theme == 'light' ? colors.Black : colors.White
					}
					selectionColor={
						value.length == 0 ? colors.Placeholder : theme == 'light' ? colors.Black : colors.White
					}
					secureTextEntry={isSecure}
					placeholderTextColor={colors.Placeholder}
					onSubmitEditing={onSubmit}
					{...props}
				/>

				<TouchableOpacity onPress={() => setIsSecure(!isSecure)} style={styles.rightIconContainer}>
					<EntypoIcon name={isSecure ? 'eye' : 'eye-with-line'} size={24} color={colors.Primary} />
				</TouchableOpacity>
			</View>
		</View>
	);
};

const styles = StyleSheet.create({
	inputContainer: {
		marginVertical: 8,
		width: '100%',
		height: 42,
		borderRadius: HeightStandards.borderRadius,
		borderWidth: HeightStandards.borderWidth,
		flexDirection: 'row',
		alignItems: 'center'
	},
	input: {
		fontSize: 16,
		flex: 1,
		paddingVertical: 10,
		paddingHorizontal: 12
	},
	leftIconContainer: {
		position: 'absolute',
		left: 10
	},
	rightIconContainer: {
		right: 0,
		height: 48,
		width: 48,
		alignItems: 'center',
		justifyContent: 'center'
	}
});

export default InputPassword;
