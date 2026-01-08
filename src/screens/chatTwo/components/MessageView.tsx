import { StyleSheet, View } from "react-native";
import React, { ReactNode } from "react";
import useCustomTheme from "@src/hooks/useCustomTheme";
import { Message } from "@src/types/chat";
import DateTimeComponent from "./DateTimeComponent";
import TicksComponent from "./TickComponent";
import Animated, { FadeInDown, FadeOut } from "react-native-reanimated";
const MessageView = ({
  message,
  index,
  isCurrentUser,
  children,
}: {
  message: Message;
  index: number;
  isCurrentUser: boolean;
  children: ReactNode;
}) => {
  const { colors } = useCustomTheme();

  return (
    <Animated.View
      style={[
        isCurrentUser
          ? styles.bubbleContainerRight
          : styles.bubbleContainerLeft,
        { backgroundColor: isCurrentUser ? colors.Primary : colors.Bubble },
      ]}
      entering={FadeInDown.delay((index % 20) * 100).springify()}
      exiting={FadeOut}
    >
      {children}
      <View style={styles.statuStyle}>
        <DateTimeComponent message={message} isCurrentUser={isCurrentUser} />
        {isCurrentUser && !message.isDeleted && message.type != "call" && (
          <TicksComponent message={message} />
        )}
      </View>
    </Animated.View>
  );
};

export default MessageView;

const styles = StyleSheet.create({
  bubbleContainerLeft: {
    paddingVertical: 8,
    paddingHorizontal: 8,
    marginVertical: 4,
    maxWidth: "80%",
    borderTopLeftRadius: 12,
    borderTopRightRadius: 12,
    borderBottomRightRadius: 12,
  },
  bubbleContainerRight: {
    paddingVertical: 8,
    paddingHorizontal: 8,
    marginVertical: 4,
    maxWidth: "80%",
    borderTopLeftRadius: 12,
    borderTopRightRadius: 12,
    borderBottomLeftRadius: 12,
  },
  statuStyle: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "flex-end",
  },
});
