import {
  Text,
  View,
  TouchableOpacity,
  StyleSheet,
  ViewStyle,
} from 'react-native';
import { useSelector } from 'react-redux';
import React from 'react';
import useCustomTheme from '../../hooks/useCustomTheme';
import { RootState } from '../../redux/store/store';
import { FONTS } from '../../theme/GlobalStyle';

interface Props {
  onSignInPress: () => void;
  containerStyle?: ViewStyle;
}

const SignInPrompt: React.FC<Props> = ({ onSignInPress, containerStyle }) => {
  const { colors } = useCustomTheme();
  const { theme } = useSelector((state: RootState) => state.theme);
  return (
    <View style={[styles.container, containerStyle]}>
      <Text
        style={[
          FONTS.h16,
          { color: theme == 'light' ? colors.Black : colors.White },
        ]}
      >
        Already have an account?{' '}
      </Text>
      <TouchableOpacity onPress={onSignInPress}>
        <Text style={[FONTS.h16_, { color: colors.Primary }]}>Login.</Text>
      </TouchableOpacity>
    </View>
  );
};

const styles = StyleSheet.create({
  container: {
    flexDirection: 'row',
    justifyContent: 'center',
    alignItems: 'center',
    marginTop: 10,
  },
});

export default SignInPrompt;
