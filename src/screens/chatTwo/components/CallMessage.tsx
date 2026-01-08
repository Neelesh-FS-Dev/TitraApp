import { StyleSheet, Text, View, Image } from "react-native";
import React from "react";
import useCustomTheme from "@src/hooks/useCustomTheme";
import { Message } from "@src/types/chat";
import MessageView from "./MessageView";
import MessageBubbleView from "./MessageBubbleView";
import { useAppSelector } from "@src/redux/store/hooks";
import { RootState } from "@src/redux/store/store";
import { images } from "@src/assets/images/index";

const TextMessage = ({
  message,
  index,
  isCurrentUser,
  selectedMessages,
}: {
  message: Message;
  index: number;
  isCurrentUser: boolean;
  selectedMessages: Message[];
}) => {
  const { user } = useAppSelector((state: RootState) => state.auth);
  const { colors } = useCustomTheme();
  const { theme } = useAppSelector((state: RootState) => state.theme);
  const msg = message?.text?.split(",");
  const isMissedCall = msg[1] === "No answer" && isCurrentUser === false;
  const isVoiceCall = msg[0] === "Voice Call";
  function getBestTimeUnit(timeStr) {
    const parts = timeStr.split(":").map(Number);

    let hours = 0,
      minutes = 0,
      seconds = 0;

    if (parts.length === 2) {
      // MM:SS
      [minutes, seconds] = parts;
    } else if (parts.length === 3) {
      // HH:MM:SS
      [hours, minutes, seconds] = parts;
    } else {
      throw new Error("Invalid time format. Use MM:SS or HH:MM:SS");
    }

    const totalSeconds = hours * 3600 + minutes * 60 + seconds;

    if (totalSeconds >= 3600) {
      return `${(totalSeconds / 3600).toFixed(2)} hr`;
    } else if (totalSeconds >= 60) {
      return `${(totalSeconds / 60).toFixed(2)} min`;
    } else {
      return `${totalSeconds} sec`;
    }
  }

  return (
    <>
      {user?.isBubble ? (
        <MessageBubbleView
          selectedMessages={selectedMessages}
          message={message}
          index={index}
          isCurrentUser={isCurrentUser}
        >
          <View style={styles.row}>
            <Image
              source={isCurrentUser ? images.OutgoingCall : images.IncomingCall}
              style={styles.missedCallStyle(isMissedCall, isCurrentUser)}
            />
            <View>
              <Text
                style={[
                  styles.text,
                  {
                    color: isCurrentUser
                      ? theme === "light"
                        ? colors.White
                        : colors.Black
                      : theme === "light"
                      ? colors.Black
                      : colors.White,
                  },
                ]}
              >
                {isMissedCall
                  ? `Missed ${isVoiceCall ? "voice" : "video"} call`
                  : msg[0]}
              </Text>
              <Text
                style={[
                  styles.call,
                  {
                    color: isCurrentUser
                      ? theme === "light"
                        ? colors.White
                        : colors.Black
                      : theme === "light"
                      ? colors.Black
                      : colors.White,
                  },
                ]}
              >
                {isMissedCall
                  ? "Tap to call back"
                  : msg[1] === "No answer"
                  ? msg[1]
                  : getBestTimeUnit(msg[1])}
              </Text>
            </View>
          </View>
        </MessageBubbleView>
      ) : (
        <MessageView
          message={message}
          index={index}
          isCurrentUser={isCurrentUser}
        >
          <View style={styles.row}>
            <Image
              source={isCurrentUser ? images.OutgoingCall : images.IncomingCall}
              style={styles.missedCallStyle(isMissedCall, isCurrentUser)}
            />
            <View>
              <Text
                style={[
                  styles.text,
                  {
                    color: isCurrentUser
                      ? theme === "light"
                        ? colors.White
                        : colors.Black
                      : theme === "light"
                      ? colors.Black
                      : colors.White,
                  },
                ]}
              >
                {isMissedCall
                  ? `Missed ${isVoiceCall ? "voice" : "video"} call`
                  : msg[0]}
              </Text>
              <Text
                style={[
                  styles.call,
                  {
                    color: isCurrentUser
                      ? theme === "light"
                        ? colors.White
                        : colors.Black
                      : theme === "light"
                      ? colors.Black
                      : colors.White,
                  },
                ]}
              >
                {isMissedCall
                  ? "Tap to call back"
                  : msg[1] === "No answer"
                  ? msg[1]
                  : getBestTimeUnit(msg[1])}
              </Text>
            </View>
          </View>
        </MessageView>
      )}
    </>
  );
};

export default React.memo(TextMessage);

const styles = StyleSheet.create({
  text: {
    fontSize: 15,
    lineHeight: 16,
    marginRight: 10,
    marginBottom: 5,
  },
  call: {
    fontSize: 12,
    marginRight: 10,
  },
  row: { flexDirection: "row", alignItems: "center" },
  missedCallStyle: (isMissedCall: boolean, isCurrentUser: boolean) => {
    return {
      height: 25,
      width: 25,
      tintColor: isMissedCall ? "red" : isCurrentUser ? "#FFF" : "#000",
      marginRight: 15,
    };
  },
});
