import {
  Text,
  View,
  TouchableOpacity,
  StyleSheet,
  ViewStyle,
} from "react-native";
import useCustomTheme from "@src/hooks/useCustomTheme";
import { RootState } from "@src/redux/store/store";
import { FONTS } from "@src/theme/GlobalStyle";
import { useSelector } from "react-redux";
import React from "react";

interface Props {
  onSignUpPress: () => void;
  containerStyle?: ViewStyle;
}

const SignUpPrompt: React.FC<Props> = ({ onSignUpPress, containerStyle }) => {
  const { colors } = useCustomTheme();
  const { theme } = useSelector((state: RootState) => state.theme);
  return (
    <View style={[styles.container, containerStyle]}>
      <Text
        style={[
          FONTS.h16,
          { color: theme == "light" ? colors.Black : colors.White },
        ]}
      >
        {`Don't have an account?`}
      </Text>
      <TouchableOpacity onPress={onSignUpPress}>
        <Text style={[FONTS.h16_, { color: colors.Primary }]}> Sign Up.</Text>
      </TouchableOpacity>
    </View>
  );
};

const styles = StyleSheet.create({
  container: {
    flexDirection: "row",
    justifyContent: "center",
    alignItems: "center",
    marginTop: 10,
  },
});

export default SignUpPrompt;
