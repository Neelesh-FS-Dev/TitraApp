import { useEffect, useRef } from 'react';
import { Platform } from 'react-native';
import { useAppSelector } from '../redux/store/hooks';
import {
  getDB,
  insertCall,
  saveMessages,
  updateAllMessagesStatus,
  updateMessage,
  updateMessageReaction,
} from '../database/db';
import socketServices from './socketService';
import helpers from '../utils/helpers';

const SocketListenerManager = () => {
  const { user } = useAppSelector(state => state.auth);
  const isInitialized = useRef(false); // Flag to avoid double-registration

  useEffect(() => {
    if (!user || isInitialized.current) {
      return;
    }

    isInitialized.current = true;

    // 1. Receive Message
    const handleReceiveMessage = async msg => {
      const roomId = `${msg.receiverId}_${msg.senderId}`;
      const messageToSave = { ...msg, roomId };

      try {
        const db = getDB();
        await saveMessages(db, messageToSave);

        // Emit status update after successful save
        socketServices.emit('messageStatusUpdate', {
          messageId: msg && msg._id,
          receiverId: msg && msg.receiverId,
          status: 'delivered',
          senderId: msg && msg.senderId,
        });
      } catch (e) {
        console.error('💥 Error saving message:', e);
      }
    };

    const handleUpdateMessageStatus = ({ messageId, status }) => {
      const db = getDB();
      updateMessage(db, { _id: messageId, msgStatus: status });
    };

    const handleUpdateAllMessageStatus = ({ senderId, receiverId, status }) => {
      updateAllMessagesStatus({
        roomId: `${receiverId}_${senderId}`,
        receiverId: senderId,
        msgStatus: status,
      });
    };

    const handleUpdateMessageReaction = ({ messageId, reaction }) => {
      const db = getDB();
      updateMessageReaction(db, { _id: messageId, reaction });
    };

    const handleDeleteMessage = ({ messageIds }) => {
      helpers.deleteMessage(messageIds);
    };

    const handlePing = () => {
      socketServices.emit('pong');
    };

    const handleCallEndedBySender = async call => {
      //   if (Platform.OS === 'android') {
      //     RNNotificationCall.hideNotification();
      //   }

      const db = getDB();
      await insertCall({
        _id: call && call.callId,
        callType: call && call.callType,
        date: String(call && call.date),
        friend_id: call && call.friend_id,
        sender_name: '',
        senderId: call && call.senderId,
        senderAvatar: call && call.picture,
        titra_no: call && call.titra_no,
        type: call && call.from ? 'answered' : 'answer',
        callDuration: call && call.callDuration,
      });
    };

    const handleMissedCall = async call => {
      //   if (Platform.OS === 'android') {
      //     RNNotificationCall.hideNotification();
      //   }

      const db = getDB();
      await insertCall({
        _id: call && call.callId,
        callType: call && call.callType,
        date: String(call && call.date),
        friend_id: call && call.friend_id,
        sender_name: '',
        senderId: call && call.senderId,
        senderAvatar: call && call.picture,
        titra_no: call && call.titra_no,
        type: 'Missed',
        callDuration: '',
      });
    };

    socketServices.on('receiveMessage', handleReceiveMessage);
    socketServices.on('messageStatusUpdated', handleUpdateMessageStatus);
    socketServices.on('allMessageSeen', handleUpdateAllMessageStatus);
    socketServices.on('updateReaction', handleUpdateMessageReaction);
    socketServices.on('deleteMessages', handleDeleteMessage);
    socketServices.on('ping', handlePing);
    socketServices.on('CallEndedBySender', handleCallEndedBySender);
    socketServices.on('receiveMissedCallMessage', handleMissedCall);

    return () => {
      socketServices.off('receiveMessage', handleReceiveMessage);
      socketServices.off('messageStatusUpdated', handleUpdateMessageStatus);
      socketServices.off('allMessageSeen', handleUpdateAllMessageStatus);
      socketServices.off('updateReaction', handleUpdateMessageReaction);
      socketServices.off('deleteMessages', handleDeleteMessage);
      socketServices.off('ping', handlePing);
      socketServices.off('CallEndedBySender', handleCallEndedBySender);
      socketServices.off('receiveMissedCallMessage', handleMissedCall);
      isInitialized.current = false;
    };
  }, [user && user._id]);

  return null;
};

export default SocketListenerManager;
