// // src/screens/chat/ChatScreen.js

// import React, { useEffect, useState, useCallback, useRef } from 'react';
// import {
//   View,
//   StyleSheet,
//   ActivityIndicator,
//   Alert,
//   TouchableOpacity,
//   Text,
//   StatusBar,
//   KeyboardAvoidingView,
//   Platform,
// } from 'react-native';
// import { useRoute, useNavigation } from '@react-navigation/native';
// import {
//   GiftedChat,
//   Bubble,
//   Send,
//   Time,
//   InputToolbar,
// } from 'react-native-gifted-chat';
// import Icon from 'react-native-vector-icons/MaterialIcons';

// import { useAuth } from '../../context/AuthContext';
// import MessagingService from '../../services/messaging';
// import { useSocket } from '../../context/SocketContext';

// const PAGE_SIZE = 20;

// const ChatScreen = () => {
//   const { user } = useAuth();
//   const route = useRoute();
//   const { lastMessageEvent, sendMessage } = useSocket();

//   const contactId = route.params?.contactId;
//   const contactName = route.params?.contactName;
//   const contactAvatar = route.params?.contactAvatar;

//   const [messages, setMessages] = useState([]);
//   const [page, setPage] = useState(0);
//   const [hasEarlierMessages, setHasEarlierMessages] = useState(false);
//   const [isLoadingEarlier, setIsLoadingEarlier] = useState(false);
//   const [isLoading, setIsLoading] = useState(true);
//   const [isSending, setIsSending] = useState(false);

//   const chatRef = useRef(null);
//   const navigation = useNavigation();
//   /* --------------------------------------------------
//      Helpers
//   -------------------------------------------------- */
//   useEffect(() => {
//     if (!user || !contactId) return;

//     // 🔥 MARK DB MESSAGES AS READ
//     MessagingService.markAsRead(user.userId, contactId);
//   }, [user, contactId]);

//   const sortMessages = msgs =>
//     [...msgs].sort((a, b) => new Date(b.createdAt) - new Date(a.createdAt));

//   const normalizeIncoming = signal => ({
//     _id: signal.id, // ✅ ONLY THIS
//     text: signal.content,
//     createdAt: new Date(signal.timestamp),
//     user: {
//       _id: signal.sender,
//       name: signal.sender === user.userId ? 'You' : contactName,
//       avatar: signal.sender === user.userId ? null : contactAvatar,
//     },
//     sent: signal.sender === user.userId,
//     received: signal.sender !== user.userId,
//     pending: false,
//   });

//   const formatFromDB = useCallback(
//     rows =>
//       rows.map(m => ({
//         _id: m.local_id || m.message_id || m.id,
//         text: m.content,
//         createdAt: new Date(m.timestamp),
//         user: {
//           _id: m.sender_id,
//           name: m.sender_id === user?.userId ? 'You' : contactName,
//           avatar: m.sender_id === user?.userId ? null : contactAvatar,
//         },
//         sent: m.status !== 'sending',
//         received: m.status === 'read' || m.status === 'delivered',
//         pending: m.status === 'sending',
//       })),
//     [user?.userId, contactName, contactAvatar],
//   );
//   useEffect(() => {
//     if (!lastMessageEvent || !user) return;
//     console.log(lastMessageEvent, 'last');
//     const isForThisChat =
//       (lastMessageEvent.sender === contactId &&
//         lastMessageEvent.receiver === user.userId) ||
//       (lastMessageEvent.sender === user.userId &&
//         lastMessageEvent.receiver === contactId);

//     if (!isForThisChat) return;

//     const incoming = normalizeIncoming(lastMessageEvent);
//     if (!incoming) return;
//     setMessages(prev => {
//       if (prev.some(m => m._id === incoming._id)) return prev;
//       return GiftedChat.append(prev, incoming);
//     });
//   }, [lastMessageEvent, user, contactId]);

//   /* --------------------------------------------------
//      Initial Load + Enhanced Pagination
//   -------------------------------------------------- */

//   const loadMessages = useCallback(
//     async (pageNumber = 0, showLoader = true) => {
//       if (!user || !contactId) return;

//       if (showLoader && pageNumber === 0) {
//         setIsLoading(true);
//       }

//       try {
//         const offset = pageNumber * PAGE_SIZE;

//         const raw = await MessagingService.getMessages(
//           user.userId,
//           contactId,
//           PAGE_SIZE,
//           offset,
//         );

//         const formatted = formatFromDB(raw);

//         setMessages(prev => {
//           const map = new Map(prev.map(m => [m._id, m]));
//           formatted.forEach(m => map.set(m._id, m));
//           return sortMessages([...map.values()]);
//         });

//         // Check if there are more messages to load
//         setHasEarlierMessages(raw.length === PAGE_SIZE);
//       } catch (e) {
//         Alert.alert('Error', 'Failed to load messages');
//         console.error(e);
//       } finally {
//         setIsLoading(false);
//         setIsLoadingEarlier(false);
//       }
//     },
//     [user, contactId, formatFromDB],
//   );

//   useEffect(() => {
//     const unsubscribe = navigation.addListener('focus', async () => {
//       setMessages([]); // clear stale memory
//       setPage(0);
//       setHasEarlierMessages(false);

//       await loadMessages(0, true); // 🔥 LOAD FROM SQLITE
//     });

//     return unsubscribe;
//   }, [navigation, loadMessages]);

//   const onLoadEarlier = async () => {
//     if (isLoadingEarlier || !hasEarlierMessages) return;
//     setIsLoadingEarlier(true);
//     const nextPage = page + 1;
//     await loadMessages(nextPage, false);
//     setPage(nextPage);
//   };

//   const onSend = useCallback(
//     async (newMessages = []) => {
//       if (!newMessages.length) return;

//       const text = newMessages[0].text;

//       const optimistic = {
//         ...newMessages[0],
//         pending: true,
//         sent: false,
//         received: false,
//       };

//       setMessages(prev => GiftedChat.append(prev, optimistic));

//       await MessagingService.sendMessage(user.userId, contactId, text);
//       sendMessage(contactId, text);
//     },
//     [user, contactId, sendMessage],
//   );

//   const renderBubble = props => (
//     <Bubble
//       {...props}
//       wrapperStyle={{
//         left: {
//           backgroundColor: '#FFFFFF',
//           borderWidth: 1,
//           borderColor: '#E5E7EB',
//           marginVertical: 4,
//           shadowColor: '#000',
//           shadowOffset: { width: 0, height: 1 },
//           shadowOpacity: 0.05,
//           shadowRadius: 2,
//           elevation: 1,
//         },
//         right: {
//           backgroundColor: '#007AFF',
//           marginVertical: 4,
//           shadowColor: '#007AFF',
//           shadowOffset: { width: 0, height: 2 },
//           shadowOpacity: 0.2,
//           shadowRadius: 3,
//           elevation: 2,
//         },
//       }}
//       textStyle={{
//         left: {
//           color: '#1F2937',
//           fontSize: 16,
//         },
//         right: {
//           color: '#FFFFFF',
//           fontSize: 16,
//         },
//       }}
//       timeTextStyle={{
//         left: {
//           color: '#9CA3AF',
//           fontSize: 12,
//         },
//         right: {
//           color: '#E0E7FF',
//           fontSize: 12,
//         },
//       }}
//     />
//   );

//   const renderSend = props => (
//     <Send
//       {...props}
//       disabled={!props.text?.trim() || isSending}
//       containerStyle={{
//         justifyContent: 'center',
//         alignItems: 'center',
//         marginRight: 8,
//         marginBottom: 8,
//       }}
//     >
//       <View
//         style={[
//           styles.sendButton,
//           (!props.text?.trim() || isSending) && styles.sendButtonDisabled,
//         ]}
//       >
//         {isSending ? (
//           <ActivityIndicator size="small" color="#FFFFFF" />
//         ) : (
//           <Icon name="send" size={20} color="#FFFFFF" />
//         )}
//       </View>
//     </Send>
//   );

//   const renderTime = props => (
//     <View style={styles.timeContainer}>
//       <Time
//         {...props}
//         timeTextStyle={{
//           left: { color: '#9CA3AF', fontSize: 11 },
//           right: { color: '#E0E7FF', fontSize: 11 },
//         }}
//       />
//       {props.currentMessage.user._id === user.userId && (
//         <View style={styles.statusContainer}>
//           {props.currentMessage.pending ? (
//             <Icon name="schedule" size={12} color="#9CA3AF" />
//           ) : props.currentMessage.sent ? (
//             <Icon
//               name={props.currentMessage.received ? 'done-all' : 'done'}
//               size={14}
//               color={props.currentMessage.received ? '#007AFF' : '#9CA3AF'}
//             />
//           ) : null}
//         </View>
//       )}
//     </View>
//   );

//   const renderInputToolbar = props => (
//     <InputToolbar
//       {...props}
//       containerStyle={styles.inputToolbar}
//       primaryStyle={styles.inputPrimary}
//     />
//   );

//   const renderLoadEarlier = props => (
//     <View style={styles.loadEarlierContainer}>
//       {isLoadingEarlier ? (
//         <ActivityIndicator size="small" color="#007AFF" />
//       ) : (
//         <TouchableOpacity
//           onPress={props.onLoadEarlier}
//           style={styles.loadEarlierButton}
//         >
//           <Icon name="keyboard-arrow-up" size={20} color="#007AFF" />
//           <Text style={styles.loadEarlierText}>Load earlier messages</Text>
//         </TouchableOpacity>
//       )}
//     </View>
//   );

//   if (isLoading) {
//     return (
//       <View style={styles.centered}>
//         <ActivityIndicator size="large" color="#007AFF" />
//         <Text style={styles.loadingText}>Loading messages...</Text>
//       </View>
//     );
//   }

//   return (
//     <KeyboardAvoidingView
//       style={styles.container}
//       behavior={Platform.OS === 'ios' ? 'padding' : undefined}
//       keyboardVerticalOffset={Platform.OS === 'ios' ? 0 : 0}
//     >
//       <GiftedChat
//         ref={chatRef}
//         messages={messages}
//         onSend={onSend}
//         user={{ _id: user.userId }}
//         renderBubble={renderBubble}
//         renderSend={renderSend}
//         renderTime={renderTime}
//         renderInputToolbar={renderInputToolbar}
//         renderLoadEarlier={renderLoadEarlier}
//         loadEarlier={hasEarlierMessages}
//         onLoadEarlier={onLoadEarlier}
//         isLoadingEarlier={isLoadingEarlier}
//         infiniteScroll
//         scrollToBottom
//         scrollToBottomComponent={() => (
//           <Icon name="keyboard-arrow-down" size={24} color="#007AFF" />
//         )}
//         placeholder="Type a message..."
//         alwaysShowSend
//         messagesContainerStyle={styles.messagesContainer}
//         bottomOffset={Platform.OS === 'ios' ? 0 : 0}
//         minInputToolbarHeight={60}
//       />
//     </KeyboardAvoidingView>
//   );
// };

// export default ChatScreen;

// /* -------------------------------------------------- */

// const styles = StyleSheet.create({
//   container: {
//     flex: 1,
//     backgroundColor: '#F9FAFB',
//   },
//   centered: {
//     flex: 1,
//     justifyContent: 'center',
//     alignItems: 'center',
//     backgroundColor: '#F9FAFB',
//   },
//   loadingText: {
//     marginTop: 12,
//     fontSize: 14,
//     color: '#6B7280',
//   },

//   /* Header Styles */
//   header: {
//     backgroundColor: '#FFFFFF',
//     borderBottomWidth: 1,
//     borderBottomColor: '#E5E7EB',
//     shadowColor: '#000',
//     shadowOffset: { width: 0, height: 2 },
//     shadowOpacity: 0.05,
//     shadowRadius: 3,
//     elevation: 3,
//   },
//   headerContent: {
//     flexDirection: 'row',
//     alignItems: 'center',
//     paddingHorizontal: 12,
//     paddingVertical: 12,
//     paddingTop: Platform.OS === 'ios' ? 50 : 12,
//   },
//   backButton: {
//     padding: 4,
//     marginRight: 8,
//   },
//   headerInfo: {
//     flex: 1,
//     flexDirection: 'row',
//     alignItems: 'center',
//   },
//   avatarContainer: {
//     marginRight: 12,
//   },
//   avatar: {
//     width: 40,
//     height: 40,
//     borderRadius: 20,
//   },
//   avatarPlaceholder: {
//     width: 40,
//     height: 40,
//     borderRadius: 20,
//     backgroundColor: '#007AFF',
//     justifyContent: 'center',
//     alignItems: 'center',
//   },
//   avatarText: {
//     color: '#FFFFFF',
//     fontSize: 18,
//     fontWeight: '600',
//   },
//   headerTextContainer: {
//     flex: 1,
//   },
//   headerName: {
//     fontSize: 17,
//     fontWeight: '600',
//     color: '#1F2937',
//     marginBottom: 2,
//   },
//   headerStatus: {
//     fontSize: 13,
//     color: '#10B981',
//     fontWeight: '500',
//   },
//   headerActions: {
//     flexDirection: 'row',
//     alignItems: 'center',
//     gap: 8,
//   },
//   headerActionButton: {
//     padding: 8,
//   },

//   /* Message Styles */
//   messagesContainer: {
//     backgroundColor: '#F9FAFB',
//     paddingHorizontal: 8,
//   },
//   timeContainer: {
//     flexDirection: 'row',
//     alignItems: 'center',
//     marginTop: 4,
//   },
//   statusContainer: {
//     marginLeft: 4,
//   },

//   /* Input Toolbar Styles */
//   inputToolbar: {
//     backgroundColor: '#FFFFFF',
//     borderTopWidth: 1,
//     borderTopColor: '#E5E7EB',
//     paddingVertical: 8,
//     paddingHorizontal: 8,
//     minHeight: 60,
//   },
//   inputPrimary: {
//     alignItems: 'center',
//   },
//   sendButton: {
//     width: 36,
//     height: 36,
//     borderRadius: 18,
//     backgroundColor: '#007AFF',
//     justifyContent: 'center',
//     alignItems: 'center',
//     shadowColor: '#007AFF',
//     shadowOffset: { width: 0, height: 2 },
//     shadowOpacity: 0.3,
//     shadowRadius: 4,
//     elevation: 3,
//   },
//   sendButtonDisabled: {
//     backgroundColor: '#D1D5DB',
//     shadowOpacity: 0,
//     elevation: 0,
//   },

//   /* Load Earlier Styles */
//   loadEarlierContainer: {
//     alignItems: 'center',
//     paddingVertical: 16,
//   },
//   loadEarlierButton: {
//     flexDirection: 'row',
//     alignItems: 'center',
//     paddingVertical: 8,
//     paddingHorizontal: 16,
//     backgroundColor: '#EFF6FF',
//     borderRadius: 20,
//     borderWidth: 1,
//     borderColor: '#BFDBFE',
//   },
//   loadEarlierText: {
//     marginLeft: 4,
//     fontSize: 14,
//     color: '#007AFF',
//     fontWeight: '500',
//   },
// });
