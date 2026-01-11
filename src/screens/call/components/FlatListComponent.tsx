import {
  FlatList,
  StyleSheet,
  Text,
  View,
  Image,
  ListRenderItemInfo,
  RefreshControl,
  ActivityIndicator,
  TouchableOpacity,
} from "react-native";
import React, { useCallback } from "react";
import useCustomTheme from "@src/hooks/useCustomTheme";
import Animated, { FadeInDown, FadeOut } from "react-native-reanimated";
import { images } from "@src/assets/images";
import { FONTS } from "@src/theme/GlobalStyle";
import helper from "@src/utils/helpers";
import { RootState } from "@src/redux/store/store";
import { useAppSelector } from "@src/redux/store/hooks";
import { strings } from "@src/constants";
import { useNavigation } from "@react-navigation/native";

interface ChatData {
  id: string;
  name: string;
  date: string;
  time: string;
  type: string;
  avatar: string;
  isVoiceCall: boolean;
}

interface FlatListComponentProps {
  chatData: ChatData[];
  refreshing: boolean;
  onRefresh: () => void;
  loadingMore: boolean;
  onEndReached: () => void; // Added onEndReached prop
}

const FlatListComponent: React.FC<FlatListComponentProps> = ({
  chatData,
  refreshing,
  onRefresh,
  loadingMore,
  onEndReached,
}) => {
  const { colors } = useCustomTheme();
  const { user } = useAppSelector((state: RootState) => state.auth);
  const navigation = useNavigation();

  const handleNavigation = (item) => {
    // console.log(item);
    // console.log(user);
    const obj = {
      callId: helper.generateMessageId(),
      callType: item?.callType,
      friend_id:
        user?._id === item?.friend_id ? item?.senderId : item?.friend_id,
      friend_name: item?.sender_name,
      from: true,
      my_Id: user?._id,
      my_name: "null null",
      picture: item?.senderAvatar,
      roomId: "",
      senderId: user?._id,
      titra_no: item?.titra_no,
    };
    navigation.navigate(strings.ActiveCallScreen, { chatData: obj });
  };
  const renderCallIcon = (item) => {
    if (item?.callType === "audio") {
      if (
        item.type == "No answer" ||
        item?.type == "answered" ||
        item.type == "answer"
      ) {
        return <images.AudioCall width={35} height={35} />;
      } else {
        return <images.AudioCallGreen width={35} height={35} />;
      }
    } else {
      if (
        item.type == "No answer" ||
        item?.type == "answered" ||
        item.type == "answer"
      ) {
        return <images.VideoCallGreen width={35} height={35} />;
      } else {
        return <images.VideoCall width={35} height={35} />;
      }
    }
  };

  const renderCallStatusIcon = (item) => {
    if (item.type == "No answer" || item?.type == "answered") {
      return <images.OutGoing width={10} height={10} />;
    } else if (item.type == "Missed") {
      return <images.Missed width={10} height={10} />;
    } else {
      return <images.InComing width={10} height={10} />;
    }
  };

  const renderItem = useCallback(
    ({ item, index }: ListRenderItemInfo<ChatData>) => {
      return (
        <Animated.View
          style={[styles.chatItem, { backgroundColor: colors.TileBgColor }]}
          entering={FadeInDown.delay((index % 20) * 100).springify()}
          exiting={FadeOut}
        >
          <View style={styles.profileContainer}>
            <Image
              source={{ uri: item.senderAvatar }}
              style={styles.profilePicture}
            />
          </View>
          <View style={styles.messageContainer}>
            <Text
              style={[
                styles.name,
                {
                  color:
                    item.type == "No answer" ||
                    item.type == "answered" ||
                    item.type == "answer"
                      ? colors.Primary
                      : colors.Red,
                },
              ]}
            >
              {item?.sender_name == "" ? item?.titra_no : item?.sender_name}
            </Text>
            <View style={styles.callIconView}>
              {renderCallStatusIcon(item)}
              <Text
                style={[styles.lastMessage, { color: colors.Gray }]}
                numberOfLines={1}
              >
                {`${item?.date?.substring(0, 24)}`}
              </Text>
            </View>
          </View>
          <TouchableOpacity
            hitSlop={styles.hitSlop}
            onPress={() => {
              handleNavigation(item);
            }}
          >
            {renderCallIcon(item)}
          </TouchableOpacity>
        </Animated.View>
      );
    },
    [colors]
  );

  const renderEmptyComponent = () => (
    <View style={styles.emptyContainer}>
      <Image source={images.NoCallsFound} style={styles.emptyImage} />
      <Text style={[FONTS.h18, { color: colors.Primary }, styles.heading]}>
        No Call History
      </Text>
      <Text style={[FONTS.h12_, { color: colors.Primary }]}>
        Your call history is empty
      </Text>
    </View>
  );

  const renderFooter = () => {
    if (!loadingMore) return null;
    return (
      <View style={styles.footerLoaderContainer}>
        <ActivityIndicator size="large" color={"red"} />
      </View>
    );
  };

  return (
    <View style={styles.container}>
      <FlatList
        data={chatData}
        renderItem={renderItem}
        keyExtractor={(item) => item._id}
        contentContainerStyle={[
          styles.flatListContent,
          !chatData?.length && styles.emptyListContent,
        ]}
        showsVerticalScrollIndicator={false}
        ListEmptyComponent={renderEmptyComponent}
        ListFooterComponent={renderFooter}
        refreshControl={
          <RefreshControl
            refreshing={refreshing}
            onRefresh={onRefresh}
            tintColor={colors.Black}
          />
        }
        onEndReached={onEndReached}
        onEndReachedThreshold={0.5}
      />
    </View>
  );
};

export default FlatListComponent;

const styles = StyleSheet.create({
  container: {
    flex: 1,
  },
  flatListContent: {
    paddingTop: 10,
    paddingBottom: 20,
  },
  emptyListContent: {
    flexGrow: 1,
    justifyContent: "center",
    alignItems: "center",
  },
  chatItem: {
    flexDirection: "row",
    alignItems: "center",
    marginBottom: 15,
    paddingHorizontal: 16,
    paddingVertical: 12,
    backgroundColor: "rgba(0, 0, 0, 0.03)",
    borderRadius: 8,
  },
  profileContainer: {
    position: "relative",
  },
  profilePicture: {
    width: 45,
    height: 45,
    borderRadius: 22.5,
    marginRight: 12,
  },

  messageContainer: {
    flex: 1,
    marginLeft: 8,
  },
  name: {
    fontSize: 16,
    fontWeight: "bold",
  },
  lastMessage: {
    fontSize: 12,
    maxWidth: "80%",
    marginLeft: 5,
  },

  emptyContainer: {
    alignItems: "center",
    marginTop: 15,
  },

  footerLoaderContainer: {
    paddingVertical: 20,
    justifyContent: "center",
    alignItems: "center",
  },
  callIconView: { flexDirection: "row", alignItems: "center", marginTop: 4 },
  heading: { marginTop: 20, marginBottom: 5 },
  emptyImage: {
    height: 140,
    width: 300,
    resizeMode: "contain",
    tintColor: "#D3D3D3",
  },
  hitSlop: { right: 5, left: 5, bottom: 5, top: 5 },
});
