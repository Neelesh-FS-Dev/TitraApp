import { HeightStandards } from '@src/theme/GlobalStyle';
import useCustomTheme from '@src/hooks/useCustomTheme';
import MaskInputText from 'react-native-mask-input';
import { RootState } from '@src/redux/store/store';
import { useSelector } from 'react-redux';
import React, { useRef } from 'react';
import {
	View,
	TextInput,
	StyleSheet,
	TextInputProps,
	NativeSyntheticEvent,
	TextInputSelectionChangeEventData
} from 'react-native';

interface MaskInputProps extends TextInputProps {
	value: string;
	setValue: (value: string) => void;
	icon?: React.ReactNode;
	onSubmit?: () => void;
	containerStyle?: object;
	inputStyle?: object;
}

const MaskInput: React.FC<MaskInputProps> = ({
	value,
	setValue,
	icon,
	onSubmit,
	containerStyle,
	inputStyle,
	...props
}) => {
	const { colors } = useCustomTheme();
	const inputRef = useRef<TextInput>(null);
	const { theme } = useSelector((state: RootState) => state.theme);

	const handleChangeText = (masked: string) => {
		// Prevent removing the '+0 ' prefix
		if (!masked.startsWith('+0 ')) return;
		setValue(masked);
	};

	const handleSelectionChange = (e: NativeSyntheticEvent<TextInputSelectionChangeEventData>) => {
		const { start, end } = e.nativeEvent.selection;
		if (start < 3 || end < 3) {
			// Lock the cursor position after "+0 "
			inputRef.current?.setNativeProps({
				selection: { start: 3, end: 3 }
			});
		}
	};

	return (
		<View style={[styles.container, { borderColor: colors.Border }, containerStyle]}>
			{icon}

			<MaskInputText
				ref={inputRef}
				value={value}
				autoCorrect={false}
				spellCheck={false}
				cursorColor={
					value.length === 0 ? colors.Placeholder : theme == 'light' ? colors.Black : colors.White
				}
				selectionColor={
					value.length === 0 ? colors.Placeholder : theme == 'light' ? colors.Black : colors.White
				}
				autoCapitalize='none'
				autoComplete='off'
				placeholder='Enter phone number'
				placeholderTextColor={colors.Placeholder}
				style={[
					styles.input,
					{ color: theme == 'light' ? colors.Black : colors.White },
					inputStyle
				]}
				returnKeyType='next'
				keyboardType='phone-pad'
				onChangeText={handleChangeText}
				onSubmitEditing={onSubmit}
				mask={['+', '0', ' ', /\d/, /\d/, /\d/, ' ', /\d/, /\d/, /\d/, ' ', /\d/, /\d/, /\d/, /\d/]}
				onSelectionChange={handleSelectionChange}
				{...props}
			/>
		</View>
	);
};

export default MaskInput;

const styles = StyleSheet.create({
	container: {
		flexDirection: 'row',
		alignItems: 'center',
		borderRadius: HeightStandards.borderRadius,
		borderWidth: HeightStandards.borderWidth,
		height: 42,
		width: '100%',
		paddingHorizontal: 10,
		marginVertical: 8
	},
	input: {
		flex: 1,
		paddingLeft: 14
	}
});
