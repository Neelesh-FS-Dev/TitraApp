// src/screens/contacts/ContactListScreen.js
import React, {
  useState,
  useEffect,
  useCallback,
  useLayoutEffect,
} from 'react';
import {
  View,
  StyleSheet,
  FlatList,
  TouchableOpacity,
  Text,
  TextInput,
  Alert,
  RefreshControl,
  ActivityIndicator,
} from 'react-native';
import { useAuth } from '../../context/AuthContext';
import { useNavigation } from '@react-navigation/native';
import Icon from 'react-native-vector-icons/MaterialIcons';
import ContactsService from '../../services/contacts';
import { useCall } from '../../context/CallContext';

const ContactListScreen = () => {
  const [contacts, setContacts] = useState([]);
  const [filteredContacts, setFilteredContacts] = useState([]);
  const [searchQuery, setSearchQuery] = useState('');
  const [isLoading, setIsLoading] = useState(true);
  const [isRefreshing, setIsRefreshing] = useState(false);
  const { user } = useAuth();
  const navigation = useNavigation();
  const { startCall } = useCall(); // Add this line

  const loadContacts = useCallback(async () => {
    if (!user || !user.userId) {
      console.log('No user found, skipping contact load');
      setIsLoading(false);
      setIsRefreshing(false);
      return;
    }

    try {
      console.log('Loading contacts for user:', user.userId);

      const contactList = await ContactsService.getContacts(user.userId);
      console.log('Contacts loaded successfully:', contactList);

      setContacts(contactList);
      setFilteredContacts(contactList);
    } catch (error) {
      console.error('Error loading contacts:', error);
      Alert.alert('Error', 'Failed to load contacts');
    } finally {
      setIsLoading(false);
      setIsRefreshing(false);
    }
  }, [user]);

  useEffect(() => {
    // Load on initial mount
    loadContacts();
  }, [loadContacts]);

  useEffect(() => {
    const unsubscribe = navigation.addListener('focus', loadContacts);
    return unsubscribe;
  }, [navigation, loadContacts]);

  useEffect(() => {
    if (searchQuery.trim() === '') {
      setFilteredContacts(contacts);
    } else {
      const filtered = contacts.filter(
        contact =>
          contact.name?.toLowerCase().includes(searchQuery.toLowerCase()) ||
          contact.contact_id?.toLowerCase().includes(searchQuery.toLowerCase()),
      );
      setFilteredContacts(filtered);
    }
  }, [searchQuery, contacts]);

  const handleRefresh = () => {
    setIsRefreshing(true);
    loadContacts();
  };

  const handleContactPress = contact => {
    navigation.navigate('Chat', {
      contactId: contact.contact_id,
      contactName: contact.name,
    });
  };

  const handleAddContact = () => {
    navigation.navigate('AddContact');
  };

  const handleEditContact = contact => {
    navigation.navigate('EditContact', {
      contactId: contact.contact_id,
      contactName: contact.name,
    });
  };

  const handleDeleteContact = contact => {
    Alert.alert(
      'Delete Contact',
      `Are you sure you want to delete ${contact.name}?`,
      [
        { text: 'Cancel', style: 'cancel' },
        {
          text: 'Delete',
          style: 'destructive',
          onPress: async () => {
            try {
              await ContactsService.deleteContact(
                user.userId,
                contact.contact_id,
              );
              loadContacts();
            } catch (error) {
              Alert.alert('Error', 'Failed to delete contact');
              console.error('Delete contact error:', error);
            }
          },
        },
      ],
    );
  };

  // Update the handleCallPress function to implement actual call functionality
  const handleCallPress = async (contact, type) => {
    try {
      console.log(`Starting ${type} call to ${contact.name}`);

      // Check if user is logged in
      if (!user || !user.userId) {
        Alert.alert('Error', 'Please login to make calls');
        return;
      }

      // Start the call
      const callStarted = await startCall(contact, type);

      if (!callStarted) {
        Alert.alert('Error', 'Failed to start call. Please try again.');
      }
    } catch (error) {
      console.error('Call error:', error);
      Alert.alert(
        'Error',
        'Failed to start call. Please check permissions and try again.',
      );
    }
  };

  // Add header right button for adding contacts
  useLayoutEffect(() => {
    navigation.setOptions({
      headerRight: () => (
        <TouchableOpacity
          style={styles.headerButton}
          onPress={handleAddContact}
        >
          <Icon name="person-add" size={24} color="#007AFF" />
        </TouchableOpacity>
      ),
    });
  }, [navigation]);

  const renderContact = ({ item }) => (
    <View style={styles.contactCard}>
      <View style={styles.contactInfo}>
        <View style={styles.avatar}>
          <Text style={styles.avatarText}>
            {item.name?.charAt(0)?.toUpperCase() || '?'}
          </Text>
        </View>
        <View style={styles.contactDetails}>
          <Text style={styles.contactName}>{item.name || 'Unknown'}</Text>
          <Text style={styles.contactId}>{item.contact_id || 'No ID'}</Text>
          {/* {item.last_message && (
            <Text style={styles.lastMessage} numberOfLines={1}>
              {item.last_message}
            </Text>
          )} */}
        </View>
      </View>

      <View style={styles.contactActions}>
        <TouchableOpacity
          style={styles.actionButton}
          onPress={() => handleCallPress(item, 'audio')}
        >
          <Icon name="call" size={24} color="#007AFF" />
          <Text style={styles.actionText}>Audio</Text>
        </TouchableOpacity>

        <TouchableOpacity
          style={styles.actionButton}
          onPress={() => handleCallPress(item, 'video')}
        >
          <Icon name="videocam" size={24} color="#007AFF" />
          <Text style={styles.actionText}>Video</Text>
        </TouchableOpacity>

        <TouchableOpacity
          style={styles.actionButton}
          onPress={() => handleContactPress(item)}
        >
          <Icon name="chat" size={24} color="#007AFF" />
          <Text style={styles.actionText}>Chat</Text>
        </TouchableOpacity>
      </View>

      <View style={styles.editActions}>
        <TouchableOpacity
          style={styles.editButton}
          onPress={() => handleEditContact(item)}
        >
          <Icon name="edit" size={20} color="#6C757D" />
          <Text style={styles.editButtonText}>Edit</Text>
        </TouchableOpacity>

        <TouchableOpacity
          style={styles.deleteButton}
          onPress={() => handleDeleteContact(item)}
        >
          <Icon name="delete" size={20} color="#DC3545" />
          <Text style={styles.deleteButtonText}>Delete</Text>
        </TouchableOpacity>
      </View>
    </View>
  );

  if (isLoading) {
    return (
      <View style={styles.centered}>
        <ActivityIndicator size="large" color="#007AFF" />
        <Text style={styles.loadingText}>Loading contacts...</Text>
      </View>
    );
  }

  return (
    <View style={styles.container}>
      <View style={styles.header}>
        <Text style={styles.headerTitle}>Contacts</Text>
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
          placeholder="Search contacts..."
          value={searchQuery}
          onChangeText={setSearchQuery}
          clearButtonMode="while-editing"
          returnKeyType="search"
        />
      </View>

      <FlatList
        data={filteredContacts}
        renderItem={renderContact}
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
            <Icon name="people" size={64} color="#DEE2E6" />
            <Text style={styles.emptyText}>
              {searchQuery ? 'No contacts found' : 'No contacts yet'}
            </Text>
            <Text style={styles.emptySubText}>
              {searchQuery
                ? 'Try a different search'
                : 'Add your first contact to get started'}
            </Text>
            {!searchQuery && (
              <TouchableOpacity
                style={styles.emptyButton}
                onPress={handleAddContact}
              >
                <Text style={styles.emptyButtonText}>Add Contact</Text>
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
  loadingText: {
    marginTop: 12,
    fontSize: 16,
    color: '#6C757D',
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
  headerButton: {
    marginRight: 16,
    padding: 4,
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
  contactCard: {
    backgroundColor: '#FFFFFF',
    borderRadius: 12,
    padding: 16,
    marginBottom: 12,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.05,
    shadowRadius: 3,
    elevation: 2,
  },
  contactInfo: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 12,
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
  contactDetails: {
    flex: 1,
  },
  contactName: {
    fontSize: 18,
    fontWeight: '600',
    color: '#212529',
    marginBottom: 2,
  },
  contactId: {
    fontSize: 14,
    color: '#6C757D',
    marginBottom: 4,
  },
  lastMessage: {
    fontSize: 14,
    color: '#495057',
    fontStyle: 'italic',
  },
  contactActions: {
    flexDirection: 'row',
    justifyContent: 'space-around',
    borderTopWidth: 1,
    borderTopColor: '#F1F3F5',
    paddingTop: 12,
    marginBottom: 8,
  },
  actionButton: {
    alignItems: 'center',
    padding: 8,
    flex: 1,
  },
  actionText: {
    fontSize: 12,
    color: '#007AFF',
    marginTop: 4,
  },
  editActions: {
    flexDirection: 'row',
    justifyContent: 'flex-end',
    borderTopWidth: 1,
    borderTopColor: '#F1F3F5',
    paddingTop: 8,
  },
  editButton: {
    flexDirection: 'row',
    alignItems: 'center',
    padding: 4,
    marginRight: 16,
  },
  editButtonText: {
    fontSize: 12,
    color: '#6C757D',
    marginLeft: 4,
  },
  deleteButton: {
    flexDirection: 'row',
    alignItems: 'center',
    padding: 4,
  },
  deleteButtonText: {
    fontSize: 12,
    color: '#DC3545',
    marginLeft: 4,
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

export default ContactListScreen;
