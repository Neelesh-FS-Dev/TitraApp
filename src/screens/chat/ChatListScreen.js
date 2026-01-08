// // src/screens/chat/ChatListScreen.js

// import React, { useState, useEffect, useCallback } from 'react';
// import {
//   View,
//   StyleSheet,
//   FlatList,
//   TouchableOpacity,
//   Text,
//   TextInput,
//   RefreshControl,
//   ActivityIndicator,
//   Alert,
// } from 'react-native';
// import { useAuth } from '../../context/AuthContext';
// import { useNavigation } from '@react-navigation/native';
// import Icon from 'react-native-vector-icons/MaterialIcons';
// import ContactsService from '../../services/contacts';
// import MessagingService from '../../services/messaging';
// import { format } from 'date-fns';
// import { useSocket } from '../../context/SocketContext';

// const ChatListScreen = () => {
//   const { user } = useAuth();
//   const navigation = useNavigation();
//   const { lastMessageEvent } = useSocket();
//   console.log(lastMessageEvent, 'labhsabk');

//   const [chats, setChats] = useState([]);
//   const [searchQuery, setSearchQuery] = useState('');
//   const [isLoading, setIsLoading] = useState(true);
//   const [isRefreshing, setIsRefreshing] = useState(false);

//   const formatTime = timestamp => {
//     if (!timestamp) return '';
//     const date = new Date(timestamp);
//     const now = new Date();

//     if (date.toDateString() === now.toDateString()) {
//       return format(date, 'HH:mm');
//     }
//     if (date.getFullYear() === now.getFullYear()) {
//       return format(date, 'MMM d');
//     }
//     return format(date, 'MM/dd/yy');
//   };

//   useEffect(() => {
//     if (!lastMessageEvent || !user) return;

//     const { sender, receiver, content, timestamp } = lastMessageEvent;

//     setChats(prev =>
//       prev
//         .map(chat => {
//           const chatId = chat.contact_id;
//           const isThisChat = sender === chatId && receiver === user.userId;

//           if (!isThisChat) return chat;

//           return {
//             ...chat,
//             lastMessage: content,
//             lastMessageTime: timestamp || Date.now(),
//             unreadCount:
//               sender === chatId
//                 ? (chat.unreadCount || 0) + 1
//                 : chat.unreadCount,
//           };
//         })
//         .sort((a, b) => (b.lastMessageTime || 0) - (a.lastMessageTime || 0)),
//     );
//   }, [lastMessageEvent, user]);

//   const loadChats = useCallback(async () => {
//     if (!user) return;

//     try {
//       const contacts = await ContactsService.getContacts(user.userId);

//       const chatData = await Promise.all(
//         contacts.map(async contact => {
//           const lastMessage = await MessagingService.getLastMessage(
//             user.userId,
//             contact.contact_id,
//           );
//           console.log(lastMessage, 'lastmessage');

//           // const lastMessage = messages[0];

//           const unreadMessages = await MessagingService.getMessages(
//             user.userId,
//             contact.contact_id,
//             50,
//             0,
//           );

//           const unreadCount = unreadMessages.filter(
//             m => m.sender_id === contact.contact_id && !m.read,
//           ).length;

//           return {
//             ...contact,
//             lastMessage: lastMessage?.content || null,
//             lastMessageTime: lastMessage?.timestamp || null,
//             unreadCount,
//           };
//         }),
//       );

//       chatData.sort((a, b) => {
//         if (!a.lastMessageTime && !b.lastMessageTime) {
//           return a.name.localeCompare(b.name);
//         }
//         if (!a.lastMessageTime) return 1;
//         if (!b.lastMessageTime) return -1;
//         return b.lastMessageTime - a.lastMessageTime;
//       });

//       setChats(chatData);
//     } catch (error) {
//       Alert.alert('Error', 'Failed to load chats');
//       console.error(error);
//     } finally {
//       setIsLoading(false);
//       setIsRefreshing(false);
//     }
//   }, [user]);

//   /* --------------------------------------------------
//      Initial Load + Focus Reload
//   -------------------------------------------------- */

//   useEffect(() => {
//     loadChats();
//   }, [loadChats]);

//   useEffect(() => {
//     const unsubscribe = navigation.addListener('focus', loadChats);
//     return unsubscribe;
//   }, [navigation, loadChats]);

//   const handleRefresh = () => {
//     setIsRefreshing(true);
//     loadChats();
//   };

//   const handleChatPress = contact => {
//     setChats(prev =>
//       prev.map(chat =>
//         chat.contact_id === contact.contact_id
//           ? { ...chat, unreadCount: 0 }
//           : chat,
//       ),
//     );

//     navigation.navigate('Chat', {
//       contactId: contact.contact_id,
//       contactName: contact.name,
//     });
//   };

//   const filteredChats =
//     searchQuery.trim() === ''
//       ? chats
//       : chats.filter(chat =>
//           [chat.name, chat.contact_id, chat.lastMessage]
//             .join(' ')
//             .toLowerCase()
//             .includes(searchQuery.toLowerCase()),
//         );

//   /* --------------------------------------------------
//      Render
//   -------------------------------------------------- */

//   const renderChatItem = ({ item }) => (
//     <TouchableOpacity
//       style={styles.chatItem}
//       onPress={() => handleChatPress(item)}
//       activeOpacity={0.7}
//     >
//       <View style={styles.avatar}>
//         <Text style={styles.avatarText}>
//           {item.name?.charAt(0)?.toUpperCase() || '?'}
//         </Text>
//       </View>

//       <View style={styles.chatInfo}>
//         <View style={styles.chatHeader}>
//           <Text style={styles.contactName} numberOfLines={1}>
//             {item.name || 'Unknown'}
//           </Text>
//           {item.unreadCount > 0 && (
//             <View style={styles.unreadBadge}>
//               <Text style={styles.unreadCount}>
//                 {item.unreadCount > 99 ? '99+' : item.unreadCount}
//               </Text>
//             </View>
//           )}
//           {item.lastMessageTime && (
//             <Text style={styles.timeText}>
//               {formatTime(item.lastMessageTime)}
//             </Text>
//           )}
//         </View>
//       </View>
//     </TouchableOpacity>
//   );

//   if (isLoading) {
//     return (
//       <View style={styles.centered}>
//         <ActivityIndicator size="large" color="#007AFF" />
//       </View>
//     );
//   }

//   return (
//     <View style={styles.container}>
//       <View style={styles.header}>
//         <Text style={styles.headerTitle}>Chats</Text>
//       </View>

//       <View style={styles.searchContainer}>
//         <Icon name="search" size={20} color="#6C757D" />
//         <TextInput
//           style={styles.searchInput}
//           placeholder="Search chats..."
//           value={searchQuery}
//           onChangeText={setSearchQuery}
//           returnKeyType="search"
//         />
//       </View>

//       <FlatList
//         data={filteredChats}
//         renderItem={renderChatItem}
//         keyExtractor={item => item.contact_id}
//         contentContainerStyle={styles.listContainer}
//         refreshControl={
//           <RefreshControl
//             refreshing={isRefreshing}
//             onRefresh={handleRefresh}
//             colors={['#007AFF']}
//           />
//         }
//         ListEmptyComponent={
//           <View style={styles.emptyContainer}>
//             <Icon name="forum" size={64} color="#DEE2E6" />
//             <Text style={styles.emptyText}>No chats yet</Text>
//             <Text style={styles.emptySubText}>
//               Start a conversation from contacts
//             </Text>
//           </View>
//         }
//       />
//     </View>
//   );
// };

// export default ChatListScreen;

// /* --------------------------------------------------
//    Styles
// -------------------------------------------------- */

// const styles = StyleSheet.create({
//   container: {
//     flex: 1,
//     backgroundColor: '#F8F9FA',
//   },
//   centered: {
//     flex: 1,
//     justifyContent: 'center',
//     alignItems: 'center',
//   },
//   header: {
//     paddingHorizontal: 16,
//     paddingVertical: 12,
//     backgroundColor: '#FFFFFF',
//     borderBottomWidth: 1,
//     borderBottomColor: '#E5E5EA',
//   },
//   headerTitle: {
//     fontSize: 20,
//     fontWeight: '700',
//     color: '#212529',
//   },
//   searchContainer: {
//     flexDirection: 'row',
//     alignItems: 'center',
//     backgroundColor: '#FFFFFF',
//     margin: 16,
//     borderRadius: 12,
//     paddingHorizontal: 12,
//     borderWidth: 1,
//     borderColor: '#E5E5EA',
//   },
//   searchInput: {
//     flex: 1,
//     paddingVertical: 12,
//     paddingHorizontal: 8,
//     fontSize: 16,
//     color: '#212529',
//   },
//   listContainer: {
//     paddingHorizontal: 16,
//     paddingBottom: 20,
//   },
//   chatItem: {
//     flexDirection: 'row',
//     alignItems: 'center',
//     backgroundColor: '#FFFFFF',
//     borderRadius: 12,
//     padding: 16,
//     marginBottom: 8,
//     elevation: 2,
//   },
//   avatar: {
//     width: 48,
//     height: 48,
//     borderRadius: 24,
//     backgroundColor: '#007AFF',
//     justifyContent: 'center',
//     alignItems: 'center',
//     marginRight: 12,
//   },
//   avatarText: {
//     fontSize: 18,
//     fontWeight: '700',
//     color: '#FFFFFF',
//   },
//   chatInfo: {
//     flex: 1,
//   },
//   chatHeader: {
//     alignItems: 'center',
//     flexDirection: 'row',
//     justifyContent: 'space-between',
//   },
//   contactName: {
//     fontSize: 16,
//     fontWeight: '600',
//     color: '#212529',
//     flex: 1,
//   },
//   timeText: {
//     fontSize: 12,
//     color: '#6C757D',
//     marginLeft: 8,
//   },
//   chatPreview: {
//     flexDirection: 'row',
//     alignItems: 'center',
//   },
//   lastMessage: {
//     flex: 1,
//     fontSize: 14,
//     color: '#6C757D',
//     marginRight: 8,
//   },
//   unreadMessage: {
//     color: '#212529',
//     fontWeight: '600',
//   },
//   unreadBadge: {
//     backgroundColor: '#007AFF',
//     borderRadius: 10,
//     minWidth: 20,
//     height: 20,
//     justifyContent: 'center',
//     alignItems: 'center',
//     paddingHorizontal: 6,
//   },
//   unreadCount: {
//     color: '#FFFFFF',
//     fontSize: 12,
//     fontWeight: '700',
//   },
//   emptyContainer: {
//     alignItems: 'center',
//     paddingVertical: 60,
//   },
//   emptyText: {
//     fontSize: 18,
//     fontWeight: '600',
//     color: '#6C757D',
//     marginTop: 16,
//   },
//   emptySubText: {
//     fontSize: 14,
//     color: '#ADB5BD',
//     marginTop: 8,
//     textAlign: 'center',
//     paddingHorizontal: 32,
//   },
// });
