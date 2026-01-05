import { DefaultTheme, DarkTheme, Theme } from '@react-navigation/native';
import colors from './Colors';

export interface CustomTheme extends Theme {
	colors: Theme['colors'] & {
		White: string;
		Black: string;
		BlackA: string;
		Primary: string;
		LightPrimary: string;
		Border: string;
		Placeholder: string;
		Red: string;
		Gray: string;
		placeholderA: string;
		TileBgColor: string;
		Bubble: string;
		WhiteA: string;
	};
}

export const lightTheme: CustomTheme = {
	...DefaultTheme,
	colors: {
		...DefaultTheme.colors,
		White: colors.white,
		Black: colors.black,
		BlackA: colors.blackA,
		Primary: colors.primary,
		LightPrimary: colors.lightPrimary,
		Border: colors.border,
		Placeholder: colors.placeholder,
		Red: colors.red,
		Gray: colors.gray,
		placeholderA: colors.placeholderA,
		TileBgColor: colors.tileBgColor,
		Bubble: colors.bubble,
		WhiteA: colors.whiteA
	}
};

export const darkTheme: CustomTheme = {
	...DarkTheme,
	colors: {
		...DarkTheme.colors,
		White: colors.black,
		Black: colors.white,
		BlackA: colors.blackA,
		Primary: colors.primary,
		LightPrimary: colors.lightPrimary,
		Border: colors.border,
		Placeholder: colors.placeholder,
		Red: colors.red,
		Gray: colors.gray,
		placeholderA: colors.placeholderA,
		TileBgColor: colors.white,
		Bubble: colors.bubble,
		WhiteA: colors.whiteA
	}
};
