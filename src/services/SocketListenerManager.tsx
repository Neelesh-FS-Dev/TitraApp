// import { useEffect, useRef } from 'react';
// import socketServices from '@src/services/socketService';
// import {
//   saveMessages,
//   updateMessage,
//   updateAllMessagesStatus,
//   updateMessageReaction,
//   getDB,
//   insertCall,
// } from '@src/database/database';
// import { Message } from '@src/types/chat';
// import { useAppSelector } from '@src/redux/store/hooks';
// import { RootState } from '@src/redux/store/store';
// import helper from '@src/utills/Helper';
// import RNNotificationCall from 'react-native-full-screen-notification-incoming-call';
// import { Platform } from 'react-native';

// const SocketListenerManager = () => {
//   const { user } = useAppSelector((state: RootState) => state.auth);
//   const isInitialized = useRef(false); // 👈 Flag to avoid double-registration

//   useEffect(() => {
//     if (!user || isInitialized.current) {
//       return;
//     }

//     isInitialized.current = true; // ✅ Set flag to true

//     // 1. Receive Message
//     const handleReceiveMessage = async (msg: Message) => {
//       const roomId = `${msg.receiverId}_${msg.senderId}`;
//       const messageToSave = { ...msg, roomId };

//       try {
//         const db = getDB();
//         await saveMessages(db, messageToSave);

//         // Emit status update after successful save
//         socketServices.emit('messageStatusUpdate', {
//           messageId: msg?._id,
//           receiverId: msg?.receiverId,
//           status: 'delivered',
//           senderId: msg?.senderId,
//         });
//       } catch (e) {
//         console.error('💥 Error saving message:', e);
//       }
//     };

//     // Other handlers
//     const handleUpdateMessageStatus = ({
//       messageId,
//       status,
//     }: {
//       messageId: string;
//       status: string;
//     }) => {
//       const db = getDB();
//       updateMessage(db, { _id: messageId, msgStatus: status });
//     };

//     const handleUpdateAllMessageStatus = ({
//       senderId,
//       receiverId,
//       status,
//     }: {
//       senderId: string;
//       receiverId: string;
//       status: string;
//     }) => {
//       const db = getDB();
//       updateAllMessagesStatus(db, {
//         roomId: `${receiverId}_${senderId}`,
//         receiverId: senderId,
//         msgStatus: status,
//       });
//     };

//     const handleUpdateMessageReaction = ({
//       messageId,
//       reaction,
//     }: {
//       messageId: string;
//       reaction: string;
//     }) => {
//       const db = getDB();
//       updateMessageReaction(db, { _id: messageId, reaction: reaction });
//     };

//     const handleDeleteMessage = ({ messageIds }: { messageIds: string[] }) =>
//       helper.deleteMessage(messageIds);

//     const handlePing = () => socketServices.emit('pong');
//     const handleCallEndedBySender = async call => {
//       if (Platform.OS == 'android') {
//         RNNotificationCall.hideNotification();
//       }
//       const db = getDB();
//       await insertCall(db, {
//         _id: call?.callId,
//         callType: call?.callType,
//         date: String(call?.date),
//         friend_id: call?.friend_id,
//         sender_name: '',
//         senderId: call?.senderId,
//         senderAvatar: call?.picture,
//         titra_no: call?.titra_no,
//         type: call?.from ? 'answered' : 'answer',
//         callDuration: call?.callDuration,
//       });
//     };

//     const handleMissedCall = async call => {
//       if (Platform.OS == 'android') {
//         RNNotificationCall.hideNotification();
//       }

//       const db = getDB();
//       await insertCall(db, {
//         _id: call?.callId,
//         callType: call?.callType,
//         date: String(call?.date),
//         friend_id: call?.friend_id,
//         sender_name: '',
//         senderId: call?.senderId,
//         senderAvatar: call?.picture,
//         titra_no: call?.titra_no,
//         type: 'Missed',
//         callDuration: '',
//       });
//     };

//     socketServices.on('receiveMessage', handleReceiveMessage);
//     socketServices.on('messageStatusUpdated', handleUpdateMessageStatus);
//     socketServices.on('allMessageSeen', handleUpdateAllMessageStatus);
//     socketServices.on('updateReaction', handleUpdateMessageReaction);
//     socketServices.on('deleteMessages', handleDeleteMessage);
//     socketServices.on('ping', handlePing);
//     socketServices.on('CallEndedBySender', handleCallEndedBySender);
//     socketServices.on('receiveMissedCallMessage', handleMissedCall);

//     // Cleanup function (only if component unmounts)
//     return () => {
//       socketServices.off('receiveMessage', handleReceiveMessage);
//       socketServices.off('messageStatusUpdated', handleUpdateMessageStatus);
//       socketServices.off('allMessageSeen', handleUpdateAllMessageStatus);
//       socketServices.off('updateReaction', handleUpdateMessageReaction);
//       socketServices.off('deleteMessages', handleDeleteMessage);
//       socketServices.off('ping', handlePing);
//       socketServices.off('CallEndedBySender', handleCallEndedBySender);
//       socketServices.off('receiveMissedCallMessage', handleMissedCall);
//       isInitialized.current = false;
//     };
//   }, [user?._id]);

//   return null;
// };

// export default SocketListenerManager;
