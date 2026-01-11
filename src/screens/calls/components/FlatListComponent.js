import React, { useCallback } from 'react';
import {
  FlatList,
  StyleSheet,
  Text,
  View,
  Image,
  RefreshControl,
  ActivityIndicator,
  TouchableOpacity,
} from 'react-native';
import Animated, { FadeInDown, FadeOut } from 'react-native-reanimated';
import { useNavigation } from '@react-navigation/native';
import useCustomTheme from '../../../hooks/useCustomTheme';
import { useAppSelector } from '../../../redux/store/hooks';
import helper from '../../../utils/helpers';
import { strings } from '../../../constants';
import { images } from '../../../assets/images';
import { FONTS } from '../../../theme/GlobalStyle';

const FlatListComponent = ({
  chatData,
  refreshing,
  onRefresh,
  loadingMore,
  onEndReached,
}) => {
  const { colors } = useCustomTheme();
  const { user } = useAppSelector(state => state.auth);
  const navigation = useNavigation();

  const handleNavigation = item => {
    const obj = {
      callId: helper.generateMessageId(),
      callType: item?.callType,
      friend_id:
        user?._id === item?.friend_id ? item?.senderId : item?.friend_id,
      friend_name: item?.sender_name,
      from: true,
      my_Id: user?._id,
      my_name: 'null null',
      picture: item?.senderAvatar,
      roomId: '',
      senderId: user?._id,
      titra_no: item?.titra_no,
    };

    navigation.navigate(strings.ActiveCallScreen, { chatData: obj });
  };

  /* -------------------------- CALL ICON (RIGHT) -------------------------- */
  const renderCallIcon = item => {
    if (item?.callType === 'audio') {
      return (
        <Image
          source={
            item.type === 'Missed' ? images.AudioCall : images.AudioCallGreen
          }
          style={styles.callIcon}
        />
      );
    }

    return (
      <Image
        source={
          item.type === 'Missed' ? images.VideoCall : images.VideoCallGreen
        }
        style={styles.callIcon}
      />
    );
  };

  /* ---------------------- CALL STATUS (LEFT SMALL) ----------------------- */
  const renderCallStatusIcon = item => {
    let icon = images.InComing;

    if (item.type === 'Missed') {
      icon = images.Missed;
    } else if (item.type === 'No answer' || item.type === 'answered') {
      icon = images.OutGoing;
    }

    return <Image source={icon} style={styles.statusIcon} />;
  };

  const renderItem = useCallback(
    ({ item, index }) => {
      return (
        <Animated.View
          style={[styles.chatItem, { backgroundColor: colors.TileBgColor }]}
          entering={FadeInDown.delay((index % 20) * 100).springify()}
          exiting={FadeOut}
        >
          <Image
            source={{ uri: item.senderAvatar }}
            style={styles.profilePicture}
          />

          <View style={styles.messageContainer}>
            <Text
              style={[
                styles.name,
                {
                  color: item.type === 'Missed' ? colors.Red : colors.Primary,
                },
              ]}
            >
              {item?.sender_name || item?.titra_no}
            </Text>

            <View style={styles.callIconView}>
              {renderCallStatusIcon(item)}
              <Text style={[styles.lastMessage, { color: colors.Gray }]}>
                {item?.date?.substring(0, 24)}
              </Text>
            </View>
          </View>

          <TouchableOpacity
            hitSlop={styles.hitSlop}
            onPress={() => handleNavigation(item)}
          >
            {renderCallIcon(item)}
          </TouchableOpacity>
        </Animated.View>
      );
    },
    [colors],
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

  const renderFooter = () =>
    loadingMore ? (
      <View style={styles.footerLoaderContainer}>
        <ActivityIndicator size="large" color="red" />
      </View>
    ) : null;

  return (
    <View style={styles.container}>
      <FlatList
        data={chatData}
        renderItem={renderItem}
        keyExtractor={item => item._id}
        contentContainerStyle={[
          styles.flatListContent,
          !chatData.length && styles.emptyListContent,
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

/* -------------------------------------------------------------------------- */
/*                                   STYLES                                   */
/* -------------------------------------------------------------------------- */

const styles = StyleSheet.create({
  container: { flex: 1 },

  flatListContent: {
    paddingTop: 10,
    paddingBottom: 20,
  },

  emptyListContent: {
    flexGrow: 1,
    justifyContent: 'center',
    alignItems: 'center',
  },

  chatItem: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 15,
    paddingHorizontal: 16,
    paddingVertical: 12,
    borderRadius: 8,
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
    fontWeight: 'bold',
  },

  lastMessage: {
    fontSize: 12,
    marginLeft: 6,
  },

  callIconView: {
    flexDirection: 'row',
    alignItems: 'center',
    marginTop: 4,
  },

  callIcon: {
    width: 35,
    height: 35,
  },

  statusIcon: {
    width: 10,
    height: 10,
  },

  footerLoaderContainer: {
    paddingVertical: 20,
    alignItems: 'center',
  },

  emptyContainer: {
    alignItems: 'center',
    marginTop: 15,
  },

  emptyImage: {
    height: 140,
    width: 300,
    resizeMode: 'contain',
    tintColor: '#D3D3D3',
  },

  heading: {
    marginTop: 20,
    marginBottom: 5,
  },

  hitSlop: {
    top: 5,
    bottom: 5,
    left: 5,
    right: 5,
  },
});
