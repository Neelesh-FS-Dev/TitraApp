import useCustomTheme from "@src/hooks/useCustomTheme";
import React, { useState } from "react";
import {
  View,
  ActivityIndicator,
  StyleProp,
  ImageStyle,
  StyleSheet,
} from "react-native";
import FastImage, { FastImageProps } from "react-native-fast-image";

interface FastImageComponentProps {
  uri: string;
  style?: StyleProp<ImageStyle>;
  resizeMode?: FastImageProps["resizeMode"];
}

const FastImageComponent: React.FC<FastImageComponentProps> = ({
  uri,
  style,
  resizeMode = FastImage.resizeMode.cover,
}) => {
  const [loading, setLoading] = useState(true);
  const { colors } = useCustomTheme();

  return (
    <View style={[style]}>
      {loading && (
        <View style={[StyleSheet.absoluteFill, styles.loaderContainer]}>
          <ActivityIndicator size="small" color={colors.Primary} />
        </View>
      )}

      <FastImage
        style={StyleSheet.absoluteFill}
        source={{
          uri,
          priority: FastImage.priority.high,
          cache: FastImage.cacheControl.immutable,
        }}
        resizeMode={resizeMode}
        onLoadStart={() => setLoading(true)}
        onLoadEnd={() => setLoading(false)}
      />
    </View>
  );
};

const styles = StyleSheet.create({
  loaderContainer: {
    justifyContent: "center",
    alignItems: "center",
    zIndex: 1,
  },
});

export default FastImageComponent;
