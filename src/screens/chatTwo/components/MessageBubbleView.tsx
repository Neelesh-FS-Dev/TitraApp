import { StyleSheet, View } from "react-native";
import React, { ReactNode } from "react";
import { Message } from "@src/types/chat";
import DateTimeComponent from "./DateTimeComponent";
import TicksComponent from "./TickComponent";
import Animated, { FadeInDown, FadeOut } from "react-native-reanimated";
import useCustomTheme from "@src/hooks/useCustomTheme";

const MessageBubbleView = ({
  message,
  index,
  isCurrentUser,
  children,
  selectedMessages,
}: {
  message: Message;
  index: number;
  isCurrentUser: boolean;
  children: ReactNode;
  selectedMessages: Message[];
}) => {
  const { colors } = useCustomTheme();
  const isSelected = selectedMessages.some((msg) => msg._id === message._id);
  const SelectedStyle = {
    backgroundColor: isSelected ? "rgba(36, 179, 138, 0.5)" : colors.Primary,
  };
  const SelectedStyleRightArrow = {
    backgroundColor: isSelected ? "rgba(36, 179, 138, 0.1)" : colors.Primary,
  };
  const SelectedRightArrowOverlap = {
    backgroundColor: isSelected ? "rgba(36, 179, 138, 0.1)" : colors.White,
  };
  const SelectedStyleLeft = {
    backgroundColor: isSelected ? "rgba(36, 179, 138, 0.5)" : colors.Bubble,
  };
  const SelectedStyleLeftArrow = {
    backgroundColor: isSelected ? "rgba(36, 179, 138, 0.1)" : colors.Bubble,
  };
  const SelectedLeftArrowOverlap = {
    backgroundColor: isSelected ? "rgba(36, 179, 138, 0.1)" : colors.White,
  };

  return (
    <Animated.View
      entering={FadeInDown.delay((index % 20) * 100).springify()}
      exiting={FadeOut}
    >
      {isCurrentUser ? (
        <View
          style={[styles.bubble, styles.currentUser, SelectedStyle]}
          key={index}
        >
          {children}
          <View style={[styles.rightArrow, SelectedStyleRightArrow]} />
          <View style={[styles.rightArrowOverlap, SelectedRightArrowOverlap]} />
          <View style={styles.statuStyle}>
            <DateTimeComponent
              message={message}
              isCurrentUser={isCurrentUser}
            />
            {isCurrentUser && !message.isDeleted && message.type != "call" && (
              <TicksComponent message={message} />
            )}
          </View>
        </View>
      ) : (
        <View
          style={[styles.bubble, styles.otherUser, SelectedStyleLeft]}
          key={index}
        >
          {children}
          <View style={[styles.leftArrow, SelectedStyleLeftArrow]} />
          <View style={[styles.leftArrowOverlap, SelectedLeftArrowOverlap]} />
          <View style={styles.statuStyle}>
            <DateTimeComponent
              message={message}
              isCurrentUser={isCurrentUser}
            />
          </View>
        </View>
      )}
    </Animated.View>
  );
};

export default MessageBubbleView;

const styles = StyleSheet.create({
  bubble: {
    padding: 10,
    marginTop: 5,
    maxWidth: "80%",
    borderRadius: 12,
    marginVertical: 4,
  },

  currentUser: {
    marginRight: "2%",
    alignSelf: "flex-end",
  },

  otherUser: {
    marginLeft: "2%",
    alignSelf: "flex-start",
  },

  rightArrow: {
    position: "absolute",
    width: 20,
    height: 30,
    bottom: -1,
    borderBottomLeftRadius: 25,
    right: -10,
  },

  rightArrowOverlap: {
    position: "absolute",
    width: 20,
    height: 40,
    bottom: -4,
    borderBottomLeftRadius: 18,
    right: -20,
  },

  leftArrow: {
    position: "absolute",
    width: 20,
    height: 25,
    bottom: 0,
    borderBottomRightRadius: 25,
    left: -10,
  },

  leftArrowOverlap: {
    position: "absolute",
    width: 20,
    height: 35,
    bottom: -6,
    borderBottomRightRadius: 18,
    left: -20,
  },
  statuStyle: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "flex-end",
  },
});
