import {
  StyleSheet,
  Text,
  View,
  Image,
  TouchableOpacity,
  NativeModules,
  BackHandler,
  Alert,
  Platform,
} from 'react-native';
import React, { useCallback, useEffect, useRef, useState } from 'react';
import {
  useFocusEffect,
  useIsFocused,
  useNavigation,
  useRoute,
} from '@react-navigation/native';
import { onMessage } from '@react-native-firebase/messaging';
import {
  CallContent,
  useStreamVideoClient,
  StreamCall,
} from '@stream-io/video-react-native-sdk';
import { useIsInPiPMode } from '@stream-io/video-react-native-sdk';
import InCallManager from 'react-native-incall-manager';
import useCustomTheme from '../../hooks/useCustomTheme';
import { useAppSelector } from '../../redux/store/hooks';
import socketServices from '../../services/socketService';
import { getDB, insertCall, saveMessages } from '../../database/db';
import { messaging } from '../../constants/Config';
import { Call_KEY, storage } from '../../utils/storage';
import { strings } from '../../constants';
import { images } from '../../assets/images';
import FastImage from 'react-native-fast-image';

const ActiveCallScreen = () => {
  const { colors } = useCustomTheme();
  const navigation = useNavigation();
  const route = useRoute();
  const { chatData } = route.params;
  const { user } = useAppSelector(state => state.auth);
  const [callDuration, setCallDuration] = useState(0);
  const [timerInterval, setTimerInterval] = useState(null);
  const [callState, setCallState] = useState('calling');
  const isFocused = useIsFocused();
  const myCallType = chatData?.callType == 'video' ? 'default' : 'audio_room';
  const [call, setCall] = React.useState(null);
  const client = useStreamVideoClient();
  const isInPiPMode = useIsInPiPMode();
  const isCallDeclined = useRef(false);
  const isCallConnnected = useRef(false);
  const callConnectedDuration = useRef(0);
  const _call = useRef(null);

  // send call and joind call
  useFocusEffect(
    useCallback(() => {
      if (chatData?.from) {
        socketServices.emit('sendCall', {
          ...chatData,
          titra_no: user?.phoneNumber,
        });
        setTimeout(() => {
          socketServices.emit('checkOnlineStatusOfFriend', {
            friendId: chatData?.friend_id,
            myId: chatData?.my_Id,
          });
        }, 800);
      } else {
        setCallState('connecting...');
        socketServices.emit('callConnected', {
          ...chatData,
          titra_no: user?.phoneNumber,
        });
        setTimeout(() => {
          _call.current = client?.call(myCallType, chatData?.callId);
          _call?.current
            ?.join({ create: true })
            .then(() => {
              isCallConnnected.current = true;
              setCallState('connected');
              setCall(_call.current);
            })
            .catch(error => {
              console.error('Error joining call on Receiver Side:', error);
            });
        }, 2000);
      }
    }, []),
  );

  // Run Time to show time while call is connected
  useEffect(() => {
    if (callState === 'connected') {
      InCallManager.stop();
      const interval = setInterval(() => {
        console.log('Here is interval value');
        setCallDuration(prev => prev + 1);
        callConnectedDuration.current = callConnectedDuration.current + 1;
      }, 1000);
      setTimerInterval(interval);
    } else {
      if (timerInterval) clearInterval(timerInterval);
      setTimerInterval(null);
    }
    return () => {
      if (timerInterval) clearInterval(timerInterval);
    };
  }, [callState]);

  // play Ringing sound
  useEffect(() => {
    if (callState === 'ringing') {
      InCallManager.start({
        media: 'audio',
        ringback: '_BUNDLE_',
      });

      InCallManager.setSpeakerphoneOn(false);
      InCallManager.setForceSpeakerphoneOn(false);
    } else if (callState === 'declined') {
      InCallManager.stop({ busytone: '_BUNDLE_' });
    } else if (callState === 'Not Responding') {
      InCallManager.stop({ busytone: '_BUNDLE_' });
    }
  }, [callState]);

  useEffect(() => {
    return () => {
      InCallManager.stop();
    };
  }, []);

  // To check either user is responding my call or not
  useEffect(() => {
    if ((callState === 'calling' || callState === 'ringing') && isFocused) {
      const timeout = setTimeout(async () => {
        setCallState('Not Responding');
        socketServices.emit('MissedCall', {
          ...chatData,
          titra_no: user?.phoneNumber,
        });
        const db = getDB();
        await insertCall(db, {
          _id: chatData?.callId,
          callType: chatData?.callType,
          date: String(new Date()),
          friend_id: chatData?.friend_id,
          sender_name:
            chatData.friend_name == ''
              ? chatData.titra_no
              : chatData.friend_name,
          senderId: chatData?.my_Id,
          senderAvatar: chatData?.picture,
          titra_no:
            chatData.friend_name == ''
              ? chatData.titra_no
              : chatData.friend_name,
          type: 'No answer',
          callDuration: '',
        });
        const msg = {
          _id: chatData?.callId,
          text:
            chatData?.callType === 'audio'
              ? `Voice Call,No answer`
              : `Video Call,No answer`,
          type: 'call',
          createdAt: new Date(),
          sent: true,
          delivered: false,
          seen: false,
          user: {
            _id: chatData?.my_Id,
            name: user ? user?.phoneNumber : '',
            avatar: user ? user?.profileImage : '',
          },
        };
        handleSendMessage(msg);
      }, 22000);

      return async () => {
        clearTimeout(timeout);
      };
    }
  }, [callState, isFocused]);

  useEffect(() => {
    const backAction = () => {
      Alert.alert('Hold on!', 'Are you sure you want to end this call?', [
        {
          text: 'Cancel',
          onPress: () => null,
          style: 'cancel',
        },
        { text: 'YES', onPress: () => handleGoBack() },
      ]);
      return true;
    };

    const backHandler = BackHandler.addEventListener(
      'hardwareBackPress',
      backAction,
    );

    return () => backHandler.remove();
  }, []);

  // if call is declined , go back after some time
  useEffect(() => {
    if (
      callState === 'declined' ||
      (callState === 'Not Responding' && isFocused && navigation.canGoBack())
    ) {
      const timeout = setTimeout(() => {
        isCallDeclined.current = false;
        handleMoveBack();
      }, 8000);

      return () => clearTimeout(timeout);
    }
  }, [callState, isFocused, navigation]);

  // check online / offline for ringing purpose
  useEffect(() => {
    const handleFriendOnline = ({ friendId, isOnline }) => {
      if (chatData?.friend_id === friendId) {
        if (
          chatData?.from &&
          callState !== 'declined' &&
          callState !== 'Not Responding' &&
          !isCallDeclined.current &&
          !isCallConnnected.current
        ) {
          setCallState(isOnline == 0 ? 'calling' : 'ringing');
        }
      }
    };

    socketServices.on('friendOnline', handleFriendOnline);
    return () => {
      socketServices.off('friendOnline', handleFriendOnline);
    };
  }, []);

  // Receive Event  From Sender to end call
  useFocusEffect(
    useCallback(() => {
      const handleCallEndedBySender = async () => {
        setCallState('ended');
        if (_call?.current) {
          setCall(null);
          await _call?.current?.leave();
        }
        if (isInPiPMode && Platform.OS === 'android') {
          NativeModules.ClosePipModule.closePipMode();
        }
        if (chatData?.from === true) {
          const msg = {
            _id: chatData?.callId,
            text:
              chatData?.callType === 'audio'
                ? `Voice Call,${formatDuration(callConnectedDuration.current)}`
                : `Video Call,${formatDuration(callConnectedDuration.current)}`,
            type: 'call',
            createdAt: new Date(),
            sent: true,
            delivered: false,
            seen: false,
            user: {
              _id: chatData?.my_Id,
              name: user ? user?.phoneNumber : '',
              avatar: user ? user?.profileImage : '',
            },
          };
          handleSendMessage(msg);
        }

        handleMoveBack();
      };
      const handleCallEndedByReceiver = async () => {
        isCallDeclined.current = true;
        setCallState('declined');
        socketServices.emit('callDeclined', {
          ...chatData,
          titra_no: user?.phoneNumber,
        });

        const db = getDB();
        await insertCall(db, {
          _id: chatData?.callId,
          callType: chatData?.callType,
          date: String(new Date()),
          friend_id: chatData?.friend_id,
          sender_name:
            chatData.friend_name == ''
              ? chatData.titra_no
              : chatData.friend_name,
          senderId: chatData?.my_Id,
          senderAvatar: chatData?.picture,
          titra_no:
            chatData.friend_name == ''
              ? chatData.titra_no
              : chatData.friend_name,
          type: chatData?.from ? 'answered' : 'answer',
          callDuration: '',
        });
        if (chatData?.from === true) {
          const msg = {
            _id: chatData?.callId,
            text:
              chatData?.callType === 'audio'
                ? `Voice Call,No answer`
                : `Video Call,No answer`,
            type: 'call',
            createdAt: new Date(),
            sent: true,
            delivered: false,
            seen: false,
            user: {
              _id: chatData?.my_Id,
              name: user ? user?.phoneNumber : '',
              avatar: user ? user?.profileImage : '',
            },
          };
          handleSendMessage(msg);
        }
      };
      const handleCallConnected = () => {
        _call.current = client?.call(myCallType, chatData?.callId);
        _call.current
          ?.join({ create: true })
          .then(() => {
            isCallConnnected.current = true;
            setCallState('connected');
            setCall(_call.current);
          })
          .catch(error => {
            console.error('Error joining call:', error);
          });
      };

      socketServices.on('CallEndedBySender', handleCallEndedBySender);
      socketServices.on('CallEndedByReceiver', handleCallEndedByReceiver);
      socketServices.on('callConnected', handleCallConnected);

      return () => {
        socketServices.off('CallEndedBySender', handleCallEndedBySender);
        socketServices.off('CallEndedByReceiver', handleCallEndedByReceiver);
        socketServices.off('callConnected', handleCallConnected);
      };
    }, []),
  );

  useEffect(() => {
    if (Platform.OS === 'android') {
      NativeModules.ClosePipModule.saveCallData({
        ...chatData,
        senderId: user?._id,
        titra_no: user?.phoneNumber,
      });
    }

    return () => {
      if (Platform.OS === 'android') {
        NativeModules.ClosePipModule.removeCallData();
      }
    };
  }, []);

  // on message Received
  useEffect(() => {
    const unsubscribe = onMessage(messaging, async remoteMessage => {
      if (remoteMessage && isFocused) {
        let parsedData;
        if (typeof remoteMessage?.data === 'string') {
          parsedData = JSON.parse(remoteMessage.data);
        } else if (remoteMessage?.data) {
          parsedData = remoteMessage.data;
        }
        if (parsedData.notificationType === 'CallEndedBySender') {
          setCallState('ended');
          if (navigation.canGoBack() && isFocused) {
            if (_call?.current) {
              setCall(null);
              await _call?.current?.leave();
            }
            if (isInPiPMode && Platform.OS === 'android') {
              NativeModules.ClosePipModule.closePipMode();
            }
            handleMoveBack();
          }
        } else if (parsedData.notificationType === 'CallEndedByReceiver') {
          if (isFocused) {
            isCallDeclined.current = true;
            setCallState('declined');
          }
        } else if (parsedData.notificationType === 'callConnected') {
          if (isFocused) {
            if (_call.current) {
              console.log('Go');
            } else {
              _call.current = client?.call(myCallType, chatData?.callId);
              _call.current
                ?.join({ create: true })
                .then(() => {
                  isCallConnnected.current = true;
                  setCallState('connected');
                  setCall(_call.current);
                })
                .catch(error => {
                  console.error('Error joining call:', error);
                });
            }
          }
        }
      }
    });
    return () => unsubscribe();
  }, []);

  const formatDuration = seconds => {
    const mins = Math.floor(seconds / 60);
    const secs = seconds % 60;
    return `${mins < 10 ? '0' : ''}${mins}:${secs < 10 ? '0' : ''}${secs}`;
  };

  const handleCallAgain = async () => {
    setCallState('calling');
    socketServices.emit('sendCall', {
      ...chatData,
      titra_no: user?.phoneNumber,
    });
    setTimeout(() => {
      socketServices.emit('checkOnlineStatusOfFriend', {
        friendId: chatData?.friend_id,
        myId: chatData?.my_Id,
      });
    }, 800);
  };

  const handleGoBack = async () => {
    try {
      if (chatData?.from === true) {
        const msg = {
          _id: chatData?.callId,
          text:
            chatData?.callType === 'audio'
              ? `Voice Call,${formatDuration(callDuration)}`
              : `Video Call,${formatDuration(callDuration)}`,
          type: 'call',
          createdAt: new Date(),
          sent: true,
          delivered: false,
          seen: false,
          user: {
            _id: chatData?.my_Id,
            name: user?.phoneNumber,
            avatar: user?.profileImage,
          },
        };
        handleSendMessage(msg);
      }

      setCallState('ended');

      socketServices.emit('CallEndedBySender', {
        ...chatData,
        callId: chatData?.callId,
        callDuration: formatDuration(callDuration),
        from: true,
        titra_no: user?.phoneNumber,
      });
      const db = getDB();

      await insertCall(db, {
        _id: chatData?.callId,
        callType: chatData?.callType,
        date: String(new Date()),
        friend_id: chatData?.friend_id,
        sender_name:
          chatData.friend_name == '' ? chatData.titra_no : chatData.friend_name,
        senderId: chatData?.my_Id,
        senderAvatar: chatData?.picture,
        titra_no:
          chatData.friend_name == '' ? chatData.titra_no : chatData.friend_name,
        type: chatData?.from ? 'answered' : 'answer',
        callDuration: formatDuration(callDuration),
      });

      if (_call?.current) {
        setCall(null);
        await _call?.current?.leave();
      }
      const callData = await storage.getItem(Call_KEY);
      if (callData) {
        storage.removeItem(Call_KEY);
        navigation.reset({
          index: 0,
          routes: [{ name: strings.BottomTab }],
        });
      } else {
        navigation.goBack();
      }
    } catch (error) {
      console.log('Here is error', error);
    }
  };

  const handleGoPrevious = async () => {
    try {
      setCallState('ended');
      socketServices.emit('MissedCall', {
        ...chatData,
        titra_no: user?.phoneNumber,
      });
      const db = getDB();

      await insertCall(db, {
        _id: chatData?.callId,
        callType: chatData?.callType,
        date: String(new Date()),
        friend_id: chatData?.friend_id,
        sender_name:
          chatData.friend_name == '' ? chatData.titra_no : chatData.friend_name,
        senderId: chatData?.my_Id,
        senderAvatar: chatData?.picture,
        titra_no:
          chatData.friend_name == '' ? chatData.titra_no : chatData.friend_name,
        type: 'No answer',
        callDuration: '',
      });
      const msg = {
        _id: chatData?.callId,
        text:
          chatData?.callType === 'audio'
            ? `Voice Call,No answer`
            : `Video Call,No answer`,
        type: 'call',
        createdAt: new Date(),
        sent: true,
        delivered: false,
        seen: false,
        user: {
          _id: chatData?.my_Id,
          name: user ? user?.phoneNumber : '',
          avatar: user ? user?.profileImage : '',
        },
      };
      handleSendMessage(msg);
      const callData = await storage.getItem(Call_KEY);
      if (callData) {
        storage.removeItem(Call_KEY);
        navigation.reset({
          index: 0,
          routes: [{ name: strings.BottomTab }],
        });
      } else {
        navigation.goBack();
      }
    } catch (error) {
      console.log('Here is error', error);
    }
  };

  const handleMoveBack = async () => {
    if (navigation.canGoBack()) {
      const callData = await storage.getItem(Call_KEY);
      if (callData) {
        storage.removeItem(Call_KEY);
        navigation.reset({
          index: 0,
          routes: [{ name: strings.BottomTab }],
        });
      } else {
        navigation.goBack();
      }
    }
  };

  // save message in local database and send to friend
  const handleSendMessage = async msg => {
    const newMessage = {
      _id: String(msg._id),
      text: msg.text,
      type: msg.type,
      msgStatus: 'pending',
      senderId: String(msg.user._id),
      senderName: msg.user.name,
      senderNumber: user?.phoneNumber ?? '',
      senderAvatar: msg.user.avatar,
      receiverId: chatData.friend_id,
      receiverName:
        chatData.friend_name == '' ? chatData?.titra_no : chatData.friend_name,
      receiverAvatar: chatData?.picture,
      receiverFCM: '',
      roomId: chatData.my_Id + '_' + chatData.friend_id,
      createdAt: String(msg?.createdAt),
      deletedAt: '',
      isDeleted: false,
      reaction: '',
      isChild: false,
      replyMessage: '',
      fileName: '',
      image: '',
      video: '',
      location: '',
      contact: '',
      audio: '',
    };

    const db = getDB();
    socketServices.emit('sendMessage', newMessage);
    await saveMessages(db, newMessage);
  };

  if (!call) {
    return (
      <View style={[styles.container, { backgroundColor: colors.Primary }]}>
        <View style={styles.topView}>
          <TouchableOpacity
            style={styles.fleX}
            onPress={() => {
              if (callState !== 'declined' && callState !== 'Not Responding') {
                handleMoveBack();
              }
            }}
          >
            {callState !== 'declined' && callState !== 'Not Responding' && (
              <Image source={images.Minimize} style={styles.minimzeView} />
            )}
          </TouchableOpacity>

          <View style={styles.centerFlex}>
            <Text style={[styles.heading, { color: colors.White }]}>
              {chatData.friend_name == ''
                ? chatData.titra_no
                : chatData.friend_name}
            </Text>
          </View>
          <TouchableOpacity style={[styles.fleX]} />
        </View>
        <Text style={[styles.desc, { color: colors.White }]}>
          {callState === 'calling'
            ? 'calling...'
            : callState === 'ringing'
            ? 'Ringing...'
            : callState === 'connected'
            ? formatDuration(callDuration)
            : callState === 'declined'
            ? 'Call declined'
            : callState === 'connecting...'
            ? 'Connecting...'
            : callState === 'Not Responding'
            ? 'No answer'
            : 'Call Ended'}
        </Text>
        <View style={styles.centerView}>
          <FastImage
            uri={chatData?.picture ?? ''}
            style={styles.profilePicture}
          />
        </View>
        <View style={styles.bottomView}>
          {callState === 'declined' ? (
            <View style={styles.callDeclinedView}>
              <TouchableOpacity
                hitSlop={styles.hitSlop}
                onPress={() => {
                  handleMoveBack();
                }}
                style={styles.centerAlign}
              >
                <Image
                  source={images.Cancel}
                  style={[styles.hangIconDeclined, { tintColor: colors.White }]}
                />
                <Text style={styles.textStyle}>Cancel</Text>
              </TouchableOpacity>
              <TouchableOpacity
                hitSlop={styles.hitSlop}
                onPress={() => {
                  handleMoveBack();
                }}
                style={styles.centerAlign}
              >
                <Image
                  source={images.Message}
                  style={[styles.hangIconDeclined, { tintColor: colors.White }]}
                />
                <Text style={[styles.textStyle]}>Message</Text>
              </TouchableOpacity>
            </View>
          ) : callState === 'Not Responding' ? (
            <View style={styles.callDeclinedView}>
              <TouchableOpacity
                hitSlop={styles.hitSlop}
                onPress={() => {
                  handleMoveBack();
                }}
                style={styles.centerAlign}
              >
                <Image
                  source={images.Cancel}
                  style={[styles.hangIconDeclined, { tintColor: colors.White }]}
                />
                <Text style={styles.textStyle}>Cancel</Text>
              </TouchableOpacity>
              <TouchableOpacity
                hitSlop={styles.hitSlop}
                onPress={() => {
                  handleMoveBack();
                }}
                style={styles.centerAlign}
              >
                <Image
                  source={images.Message}
                  style={[styles.hangIconDeclined, { tintColor: colors.White }]}
                />
                <Text style={[styles.textStyle]}>Message</Text>
              </TouchableOpacity>
              <TouchableOpacity
                hitSlop={styles.hitSlop}
                onPress={() => {
                  handleCallAgain();
                }}
                style={styles.centerAlign}
              >
                <Image
                  source={images.PhoneCall}
                  style={[styles.hangIconDeclined, { tintColor: colors.White }]}
                />
                <Text style={[styles.textStyle]}>Call Again</Text>
              </TouchableOpacity>
            </View>
          ) : callState === 'calling' ? (
            <View style={styles.callControllerView}>
              <TouchableOpacity
                hitSlop={styles.hitSlop}
                onPress={handleGoPrevious}
              >
                <Image source={images.Hang} style={styles.hangIcon} />
              </TouchableOpacity>
            </View>
          ) : (
            callState === 'ringing' && (
              <View style={styles.callControllerView}>
                <TouchableOpacity
                  hitSlop={styles.hitSlop}
                  onPress={handleGoPrevious}
                >
                  <Image source={images.Hang} style={styles.hangIcon} />
                </TouchableOpacity>
              </View>
            )
          )}
        </View>
      </View>
    );
  }
  return (
    <StreamCall call={call}>
      <View style={styles.mainFlex}>
        <CallContent
          isVideoCall={chatData?.callType == 'video' ? true : false}
          name={
            chatData?.friend_name == ''
              ? chatData?.titra_no
              : chatData?.friend_name
          }
          callDuration={formatDuration(callDuration)}
          picture={chatData?.picture}
          onHangupCallHandler={() => {
            handleGoBack();
          }}
        />
      </View>
    </StreamCall>
  );
};

export default ActiveCallScreen;

const styles = StyleSheet.create({
  mainFlex: { flex: 1 },
  container: { flex: 1, paddingTop: 60 },
  topView: {
    alignItems: 'center',
    flexDirection: 'row',
    justifyContent: 'space-between',
    marginHorizontal: 16,
  },
  fleX: {
    height: 40,
    width: 40,
    alignItems: 'center',
    justifyContent: 'center',
  },
  centerAlign: { alignItems: 'center' },
  centerFlex: { flex: 1, alignItems: 'center', height: 40 },
  minimzeView: { height: 30, width: 30, tintColor: '#FFF' },
  heading: { fontSize: 24 },
  desc: { fontSize: 16, marginTop: 5, alignSelf: 'center' },
  centerView: {
    flex: 0.55,
    alignItems: 'center',
    justifyContent: 'flex-end',
  },
  profilePicture: {
    width: 240,
    height: 240,
    borderRadius: 120,
    overflow: 'hidden',
  },
  bottomView: {
    flex: 0.45,
    justifyContent: 'flex-end',
    paddingBottom: 30,
    paddingHorizontal: 16,
  },
  callControllerView: {
    height: 60,
    width: 220,
    alignSelf: 'center',
    borderRadius: 12,
    alignItems: 'center',
    justifyContent: 'space-around',
    flexDirection: 'row',
  },
  hangIcon: { height: 65, width: 65, resizeMode: 'contain' },
  hitSlop: { right: 5, left: 5, bottom: 5, top: 5 },
  callDeclinedView: {
    height: 50,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 20,
  },
  textStyle: {
    fontSize: 16,
    color: '#FFF',
    marginVertical: 7,
    fontWeight: '700',
  },
  hangIconDeclined: { height: 40, width: 40, resizeMode: 'contain' },
});
