import {
  StatusBar,
  StyleSheet,
  TouchableOpacity,
  View,
  Text,
  Modal,
  Platform,
  Alert,
  Image,
} from 'react-native';
import React, { useState } from 'react';
import { useNavigation, useRoute } from '@react-navigation/native';
import useCustomTheme from '../../hooks/useCustomTheme';
import { useAppDispatch, useAppSelector } from '../../redux/store/hooks';
import helper from '../../utils/helpers';
import { storage, User_KEY } from '../../utils/storage';
import { API } from '../../services/Api';
import { setCredentials } from '../../redux/slices/authSlice';
import socketServices from '../../services/socketService';
import { LoadingPage } from '../../components';
import { images } from '../../assets/images';
import { FONTS } from '../../theme/GlobalStyle';
import { Entypo } from 'react-native-vector-icons/Entypo';
import FastImage from 'react-native-fast-image';
import { strings } from '../../constants';

const ViewChatProfile = () => {
  const route = useRoute();
  const navigation = useNavigation();
  const { colors } = useCustomTheme();
  const { chatData } = route.params;
  const [isModalVisible, setIsModalVisible] = useState(false);
  const [option, setOption] = useState('Clear Chat');
  const { user } = useAppSelector(state => state.auth);
  const [isLoading, setIsLoading] = useState(false);
  const isBlocked = user?.blockedUsers.some(
    blocked => blocked.user === chatData?.friend_id,
  );
  const dispatch = useAppDispatch();

  const handleChatClear = async () => {
    Alert.alert(
      'Confirmation',
      'Are you sure you want to clear chat?',
      [
        {
          text: 'Cancel',
          onPress: () => {},
          style: 'cancel',
        },
        {
          text: 'Yes',
          onPress: () => {
            helper.clearChat(chatData.my_Id + '_' + chatData.friend_id);
            navigation.goBack();
          },
        },
      ],
      { cancelable: false },
    );
    setOption('Clear Chat');
    setIsModalVisible(false);
  };

  const handleBlockUnblockUser = async () => {
    try {
      setOption(isBlocked ? 'Unblock' : 'Block');
      setIsModalVisible(false);
      setTimeout(async () => {
        if (isBlocked) {
          Alert.alert(
            'Confirmation',
            'Are you sure you want to unBlock this user?',
            [
              {
                text: 'Cancel',
                onPress: () => {},
                style: 'cancel',
              },
              {
                text: 'Yes',
                onPress: async () => {
                  setIsLoading(true);
                  const { data } = await API.unblock_User({
                    targetUserId: chatData?.friend_id,
                  });
                  storage.setItem(User_KEY, JSON.stringify(data?.user));
                  dispatch(setCredentials(data?.user));
                  socketServices.emit('updateRedis', {
                    userId: data?.user?._id,
                    existingUser: data?.user,
                  });
                  setIsLoading(false);
                  Alert.alert('Success', 'User unBlocked Successfully!');
                  navigation.goBack();
                },
              },
            ],
            { cancelable: false },
          );
        } else {
          Alert.alert(
            'Confirmation',
            'Are you sure you want to Block this user?',
            [
              {
                text: 'Cancel',
                onPress: () => {},
                style: 'cancel',
              },
              {
                text: 'Yes',
                onPress: async () => {
                  setIsLoading(true);
                  const { data } = await API.block_User({
                    targetUserId: chatData?.friend_id,
                  });
                  storage.setItem(User_KEY, JSON.stringify(data?.user));
                  dispatch(setCredentials(data?.user));
                  setIsLoading(false);
                  socketServices.emit('updateRedis', {
                    userId: data?.user?._id,
                    existingUser: data?.user,
                  });
                  Alert.alert('Success', 'User Blocked Successfully!');
                  navigation.goBack();
                },
              },
            ],
            { cancelable: false },
          );
        }
      }, 200);
    } catch (error) {
      console.log('Error while blocking friend', error);
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <View style={[styles.container, { backgroundColor: colors.Primary }]}>
      <LoadingPage visible={isLoading} />
      <StatusBar
        translucent
        backgroundColor="transparent"
        barStyle="light-content"
      />
      <View style={[styles.topView, { backgroundColor: colors.Primary }]}>
        <View style={styles.headerStyle}>
          <View style={styles.fleX}>
            <TouchableOpacity
              hitSlop={styles.hitSlop}
              style={styles.backButton}
              onPress={() => navigation.goBack()}
            >
              <Image
                source={images.Back}
                style={{ width: 25, height: 25 }}
                resizeMode="contain"
              />{' '}
            </TouchableOpacity>
          </View>
          <View style={styles.centerView}>
            <Text style={[FONTS.h16_, { color: colors.White }]}>
              Contact info
            </Text>
          </View>
          <View style={styles.rightView}>
            <TouchableOpacity
              onPress={() => {
                setIsModalVisible(true);
              }}
            >
              <Entypo
                name="dots-three-vertical"
                size={20}
                color={colors.White}
              />
            </TouchableOpacity>
          </View>
        </View>
      </View>
      <View style={[styles.bottomView, { backgroundColor: colors.Primary }]}>
        <View style={styles.ImageView}>
          <FastImage
            uri={chatData?.picture ?? ''}
            style={styles.profilePicture}
          />
          {chatData.friend_name !== '' && (
            <Text style={[styles.name, { color: colors.White }]}>
              {chatData.friend_name}
            </Text>
          )}
          <Text style={[styles.contact, { color: colors.White }]}>
            {chatData.titra_no}
          </Text>
        </View>
        <View style={styles.callView}>
          <TouchableOpacity
            style={[styles.audioCallView, { backgroundColor: colors.Primary }]}
            onPress={() => {
              navigation.navigate(strings.ActiveCallScreen, {
                chatData: {
                  ...chatData,
                  callType: 'audio',
                  from: true,
                  callId: helper.generateMessageId(),
                },
              });
            }}
          >
            <images.CallAudio width={20} height={20} />
            <Text style={[{ color: colors.White }, styles.callText]}>
              Audio
            </Text>
          </TouchableOpacity>
          <TouchableOpacity
            style={[styles.audioCallView, { backgroundColor: colors.Primary }]}
            onPress={() => {
              navigation.navigate(strings.ActiveCallScreen, {
                chatData: {
                  ...chatData,
                  callType: 'video',
                  from: true,
                  callId: helper.generateMessageId(),
                },
              });
            }}
          >
            <images.CallVideo width={23} height={23} />
            <Text style={[{ color: colors.White }, styles.callText]}>
              Audio
            </Text>
          </TouchableOpacity>
        </View>
      </View>

      <Modal
        visible={isModalVisible}
        transparent={true}
        animationType="fade"
        onRequestClose={() => setIsModalVisible(false)}
      >
        <TouchableOpacity
          style={styles.modalOverlay}
          activeOpacity={1}
          onPress={() => setIsModalVisible(false)}
        >
          <View style={styles.sortModal}>
            <TouchableOpacity onPress={() => handleChatClear()}>
              <Text
                style={[
                  styles.sortOption,
                  option === 'Clear Chat' && styles.sortOptionSelected,
                ]}
              >
                Clear Chat
              </Text>
            </TouchableOpacity>
            <TouchableOpacity onPress={() => handleBlockUnblockUser()}>
              <Text
                style={[
                  styles.sortOption,
                  option === 'Block' && styles.sortOptionSelected,
                ]}
              >
                {isBlocked ? 'Unblock' : 'Block'}
              </Text>
            </TouchableOpacity>
          </View>
        </TouchableOpacity>
      </Modal>
    </View>
  );
};

export default ViewChatProfile;

const styles = StyleSheet.create({
  container: {
    flex: 1,
  },
  topView: {
    height: 125,
    borderBottomLeftRadius: 15,
    borderBottomRightRadius: 15,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 14,
    paddingTop: 40,
  },
  backButton: { marginRight: 10, flex: 0.2, alignItems: 'flex-start' },
  hitSlop: { top: 5, bottom: 5, left: 5, right: 5 },
  headerStyle: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    flex: 1,
  },
  fleX: { flex: 1 },
  centerView: { flex: 1, alignItems: 'center' },
  rightView: { flex: 1, alignItems: 'flex-end' },
  bottomView: { flex: 1 },
  ImageView: { alignItems: 'center' },
  profilePicture: {
    width: 100,
    height: 100,
    borderRadius: 50,
    marginRight: 8,
    resizeMode: 'cover',
    overflow: 'hidden',
  },
  name: {
    fontSize: 18,
    fontWeight: 'bold',
    marginTop: 15,
  },
  contact: {
    fontSize: 12,
    marginTop: 5,
  },
  callView: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginTop: 30,
    marginHorizontal: 16,
  },
  audioCallView: {
    height: 60,
    width: 100,
    borderRadius: 6,
    shadowColor: '#000',
    shadowOffset: {
      width: 0,
      height: 1,
    },
    shadowOpacity: 0.1,
    shadowRadius: 6,
    elevation: 3,
    borderWidth: 1,
    borderColor: 'rgba(255, 255, 255, 0.2)',
    alignItems: 'center',
    justifyContent: 'center',
  },
  callText: { fontSize: 14, marginTop: 6 },
  modalOverlay: {
    flex: 1,
    backgroundColor: 'rgba(0, 0, 0, 0.5)',
    justifyContent: 'flex-start',
    alignItems: 'flex-end',
    paddingTop: Platform.OS == 'ios' ? 70 : 20,
    paddingRight: 46,
  },
  sortModal: {
    backgroundColor: '#FFF',
    borderRadius: 8,
    paddingVertical: 8,
    width: 200,
    elevation: 5,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.3,
    shadowRadius: 3,
  },
  sortOption: {
    fontSize: 16,
    paddingVertical: 12,
    paddingHorizontal: 16,
    color: '#000',
  },
  sortOptionSelected: {
    backgroundColor: '#E5F6F2',
    color: '#00C4B4',
    fontWeight: 'bold',
  },
});
