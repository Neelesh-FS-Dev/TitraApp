// src/screens/chat/ChatListScreen.js
import React, { useState, useEffect, useCallback } from 'react';
import {
  View,
  StyleSheet,
  FlatList,
  TouchableOpacity,
  Text,
  TextInput,
  RefreshControl,
  ActivityIndicator,
  Alert,
} from 'react-native';
import { useAuth } from '../../context/AuthContext';
import { useNavigation } from '@react-navigation/native';
import Icon from 'react-native-vector-icons/MaterialIcons';
import ContactsService from '../../services/contacts';
import MessagingService from '../../services/messaging';
import { format } from 'date-fns';

const ChatListScreen = () => {
  const [chats, setChats] = useState([]);
  const [searchQuery, setSearchQuery] = useState('');
  const [isLoading, setIsLoading] = useState(true);
  const [isRefreshing, setIsRefreshing] = useState(false);
  const { user } = useAuth();
  const navigation = useNavigation();

  const loadChats = useCallback(async () => {
    if (!user) return;

    try {
      const contacts = await ContactsService.getContacts(user.userId);
      console.log('Contacts for chats:', contacts);

      const chatsWithMessages = await Promise.all(
        contacts.map(async contact => {
          try {
            // Get last message
            const messages = await MessagingService.getMessages(
              user.userId,
              contact.contact_id,
              1,
              0,
            );

            const lastMessage = messages.length > 0 ? messages[0] : null;

            // Get unread count using MessagingService method
            let unreadCount = 0;
            try {
              // First, let's check if we can get messages to count unread
              const allMessages = await MessagingService.getMessages(
                user.userId,
                contact.contact_id,
                100,
                0,
              );

              // Count unread messages manually
              unreadCount = allMessages.filter(
                msg => msg.sender_id === contact.contact_id && !msg.read,
              ).length;

              console.log(`Unread count for ${contact.name}:`, unreadCount);
            } catch (error) {
              console.error('Error counting unread messages:', error);
            }

            return {
              ...contact,
              lastMessage: lastMessage?.content,
              lastMessageTime: lastMessage?.timestamp,
              unreadCount,
            };
          } catch (error) {
            console.error(`Error loading chat for ${contact.name}:`, error);
            return {
              ...contact,
              lastMessage: null,
              lastMessageTime: null,
              unreadCount: 0,
            };
          }
        }),
      );

      // Sort by last message time (most recent first)
      const sortedChats = chatsWithMessages.sort((a, b) => {
        if (!a.lastMessageTime && !b.lastMessageTime) {
          // If both have no messages, sort by name
          return a.name.localeCompare(b.name);
        }
        if (!a.lastMessageTime) return 1;
        if (!b.lastMessageTime) return -1;
        return b.lastMessageTime - a.lastMessageTime;
      });

      console.log('Sorted chats:', sortedChats);
      setChats(sortedChats);
    } catch (error) {
      Alert.alert('Error', 'Failed to load chats');
      console.error('Error loading chats:', error);
    } finally {
      setIsLoading(false);
      setIsRefreshing(false);
    }
  }, [user]);

  useEffect(() => {
    loadChats();
  }, [loadChats]);

  useEffect(() => {
    const unsubscribe = navigation.addListener('focus', loadChats);
    return unsubscribe;
  }, [navigation, loadChats]);

  const handleRefresh = () => {
    setIsRefreshing(true);
    loadChats();
  };

  const handleChatPress = contact => {
    navigation.navigate('Chat', {
      contactId: contact.contact_id,
      contactName: contact.name,
    });
  };

  const formatTime = timestamp => {
    if (!timestamp) return '';

    try {
      const date = new Date(timestamp);
      const now = new Date();

      if (date.toDateString() === now.toDateString()) {
        return format(date, 'HH:mm');
      } else if (date.getFullYear() === now.getFullYear()) {
        return format(date, 'MMM d');
      } else {
        return format(date, 'MM/dd/yy');
      }
    } catch (error) {
      console.error('Error formatting time:', error);
      return '';
    }
  };

  const renderChatItem = ({ item }) => (
    <TouchableOpacity
      style={styles.chatItem}
      onPress={() => handleChatPress(item)}
      activeOpacity={0.7}
    >
      <View style={styles.avatar}>
        <Text style={styles.avatarText}>
          {item.name?.charAt(0)?.toUpperCase() || '?'}
        </Text>
      </View>

      <View style={styles.chatInfo}>
        <View style={styles.chatHeader}>
          <Text style={styles.contactName} numberOfLines={1}>
            {item.name || 'Unknown'}
          </Text>
          {item.lastMessageTime && (
            <Text style={styles.timeText}>
              {formatTime(item.lastMessageTime)}
            </Text>
          )}
        </View>

        <View style={styles.chatPreview}>
          <Text
            style={[
              styles.lastMessage,
              item.unreadCount > 0 && styles.unreadMessage,
            ]}
            numberOfLines={1}
          >
            {item.lastMessage || 'No messages yet'}
          </Text>

          {item.unreadCount > 0 && (
            <View style={styles.unreadBadge}>
              <Text style={styles.unreadCount}>
                {item.unreadCount > 99 ? '99+' : item.unreadCount}
              </Text>
            </View>
          )}
        </View>
      </View>
    </TouchableOpacity>
  );

  const filteredChats =
    searchQuery.trim() === ''
      ? chats
      : chats.filter(
          chat =>
            chat.name?.toLowerCase().includes(searchQuery.toLowerCase()) ||
            chat.contact_id
              ?.toLowerCase()
              .includes(searchQuery.toLowerCase()) ||
            (chat.lastMessage &&
              chat.lastMessage
                .toLowerCase()
                .includes(searchQuery.toLowerCase())),
        );

  if (isLoading) {
    return (
      <View style={styles.centered}>
        <ActivityIndicator size="large" color="#007AFF" />
      </View>
    );
  }

  return (
    <View style={styles.container}>
      <View style={styles.header}>
        <Text style={styles.headerTitle}>Chats</Text>
      </View>

      <View style={styles.searchContainer}>
        <Icon
          name="search"
          size={20}
          color="#6C757D"
          style={styles.searchIcon}
        />
        <TextInput
          style={styles.searchInput}
          placeholder="Search chats..."
          value={searchQuery}
          onChangeText={setSearchQuery}
          clearButtonMode="while-editing"
          returnKeyType="search"
        />
      </View>

      <FlatList
        data={filteredChats}
        renderItem={renderChatItem}
        keyExtractor={item => item.contact_id || item.id?.toString()}
        contentContainerStyle={styles.listContainer}
        refreshControl={
          <RefreshControl
            refreshing={isRefreshing}
            onRefresh={handleRefresh}
            colors={['#007AFF']}
            tintColor="#007AFF"
          />
        }
        ListEmptyComponent={
          <View style={styles.emptyContainer}>
            <Icon name="forum" size={64} color="#DEE2E6" />
            <Text style={styles.emptyText}>
              {searchQuery ? 'No chats found' : 'No chats yet'}
            </Text>
            <Text style={styles.emptySubText}>
              {searchQuery
                ? 'Try a different search'
                : 'Start a conversation by selecting a contact'}
            </Text>
            {!searchQuery && (
              <TouchableOpacity
                style={styles.emptyButton}
                onPress={() => navigation.navigate('ContactsTab')}
              >
                <Text style={styles.emptyButtonText}>Go to Contacts</Text>
              </TouchableOpacity>
            )}
          </View>
        }
      />
    </View>
  );
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#F8F9FA',
  },
  centered: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
  },
  header: {
    paddingHorizontal: 16,
    paddingVertical: 12,
    backgroundColor: '#FFFFFF',
    borderBottomWidth: 1,
    borderBottomColor: '#E5E5EA',
  },
  headerTitle: {
    fontSize: 20,
    fontWeight: 'bold',
    color: '#212529',
  },
  searchContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#FFFFFF',
    margin: 16,
    borderRadius: 12,
    paddingHorizontal: 12,
    borderWidth: 1,
    borderColor: '#E5E5EA',
  },
  searchIcon: {
    marginRight: 8,
  },
  searchInput: {
    flex: 1,
    paddingVertical: 12,
    fontSize: 16,
    color: '#212529',
  },
  listContainer: {
    paddingHorizontal: 16,
    paddingBottom: 20,
  },
  chatItem: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#FFFFFF',
    borderRadius: 12,
    padding: 16,
    marginBottom: 8,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 1 },
    shadowOpacity: 0.05,
    shadowRadius: 2,
    elevation: 2,
  },
  avatar: {
    width: 50,
    height: 50,
    borderRadius: 25,
    backgroundColor: '#007AFF',
    justifyContent: 'center',
    alignItems: 'center',
    marginRight: 12,
  },
  avatarText: {
    fontSize: 20,
    fontWeight: 'bold',
    color: '#FFFFFF',
  },
  chatInfo: {
    flex: 1,
  },
  chatHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 4,
  },
  contactName: {
    fontSize: 16,
    fontWeight: '600',
    color: '#212529',
    flex: 1,
  },
  timeText: {
    fontSize: 12,
    color: '#6C757D',
    marginLeft: 8,
  },
  chatPreview: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  lastMessage: {
    fontSize: 14,
    color: '#6C757D',
    flex: 1,
    marginRight: 8,
  },
  unreadMessage: {
    color: '#212529',
    fontWeight: '500',
  },
  unreadBadge: {
    backgroundColor: '#007AFF',
    borderRadius: 10,
    minWidth: 20,
    height: 20,
    justifyContent: 'center',
    alignItems: 'center',
    paddingHorizontal: 6,
  },
  unreadCount: {
    color: '#FFFFFF',
    fontSize: 12,
    fontWeight: '600',
  },
  emptyContainer: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    paddingVertical: 60,
  },
  emptyText: {
    fontSize: 18,
    fontWeight: '600',
    color: '#6C757D',
    marginTop: 16,
  },
  emptySubText: {
    fontSize: 14,
    color: '#ADB5BD',
    textAlign: 'center',
    marginTop: 8,
    marginHorizontal: 32,
  },
  emptyButton: {
    backgroundColor: '#007AFF',
    paddingHorizontal: 24,
    paddingVertical: 12,
    borderRadius: 8,
    marginTop: 20,
  },
  emptyButtonText: {
    color: '#FFFFFF',
    fontSize: 16,
    fontWeight: '600',
  },
});

export default ChatListScreen;
