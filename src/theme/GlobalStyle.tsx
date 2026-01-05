import { moderateScale } from './scaling';

export const FONTS = {
	h26: { fontSize: moderateScale(25), fontFamily: 'Montserrat-SemiBold' },
	h22: { fontSize: moderateScale(22), fontFamily: 'Montserrat-Medium' },
	h18: { fontSize: moderateScale(15.9), fontFamily: 'Montserrat-SemiBold' },
	h16: { fontSize: moderateScale(14), fontFamily: 'Montserrat-Medium' },
	h16_: { fontSize: moderateScale(14), fontFamily: 'Montserrat-Bold' },
	h12: { fontSize: moderateScale(10), fontFamily: 'Montserrat-Bold' },
	h12_: { fontSize: moderateScale(14), fontFamily: 'Montserrat-Medium' },

	h28: { fontSize: 28, fontWeight: '700', fontFamily: '' },
	h24: { fontSize: 24, fontWeight: '500', fontFamily: '' },
	h20: { fontSize: 22, fontWeight: '500', fontFamily: '' },
	h17: { fontSize: 17, fontWeight: '500', fontFamily: '' },

	h15: { fontSize: 15, fontWeight: '500', fontFamily: '' },
	h14: { fontSize: 14, fontWeight: '500', fontFamily: '' },
	h13: { fontSize: 13, fontWeight: '500', fontFamily: '' },
	h11: { fontSize: 11, fontWeight: '500', fontFamily: '' },
	h10: { fontSize: 10, fontWeight: '500', fontFamily: '' },
	h9: { fontSize: 9, fontWeight: '500', fontFamily: '' },
	h8: { fontSize: 8, fontWeight: '500', fontFamily: '' },
	h7: { fontSize: 7, fontWeight: '500', fontFamily: '' },
	h6: { fontSize: 6, fontWeight: '500', fontFamily: '' },
	h5: { fontSize: 5, fontWeight: '500', fontFamily: '' }
};
export const FlexBox = {
	flexRowAlign: { flexDirection: 'row', alignItems: 'center' },
	alignJustifyCenter: {
		flexDirection: 'row',
		alignItems: 'center',
		justifyContent: 'center'
	},
	flexRowAlignJustifySB: {
		flexDirection: 'row',
		alignItems: 'center',
		justifyContent: 'space-between'
	},
	flexCenter: { alignItems: 'center', justifyContent: 'center', flex: 1 },
	centerAlign: { alignItems: 'center', justifyContent: 'center' }
};
export const HeightStandards = {
	button: 56,
	textInput: 48,
	borderRadius: 6,
	borderWidth: 1
};
const appTheme = { FONTS, FlexBox, HeightStandards };
export default appTheme;
