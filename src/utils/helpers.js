import { Alert, Platform, Share } from 'react-native';
import { RNS3 } from 'react-native-aws3';
import { v4 as uuidv4 } from 'uuid';
import {
  getDB,
  updateContactPicture,
  clearRoomChat,
  deleteMessages,
  flushDatabase,
} from '../database/db';
import { API } from '../services/Api';
import { logoutCleanup } from '../constants/logoutCleanup';
import { storage, Token_KEY, User_KEY } from './storage';
import NavigationService from '@src/navigation/NavigationService';
import { aws_options } from '../constants/Config';

// Constants
const COLORS = [
  '#007AFF',
  '#34C759',
  '#FF9500',
  '#FF3B30',
  '#AF52DE',
  '#5856D6',
  '#5AC8FA',
  '#FF2D55',
];

const FILE_SIZES = ['Bytes', 'KB', 'MB', 'GB'];
const TIME_UNITS = [
  { unit: 'y', divisor: 31536000 },
  { unit: 'mo', divisor: 2592000 },
  { unit: 'w', divisor: 604800 },
  { unit: 'd', divisor: 86400 },
  { unit: 'h', divisor: 3600 },
  { unit: 'm', divisor: 60 },
];

class Helper {
  // ============= VALIDATION UTILITIES =============

  isEmptyString = str => !str || str.trim() === '';
  isEmptyArray = arr => !arr || arr.length === 0;

  isValidEmail = email => {
    const re = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
    return re.test(email);
  };

  isValidPhoneNumber = phone => {
    const re = /^\+?[0-9\s\-\(\)]{10,}$/;
    return re.test(phone);
  };

  isValidPassword = password => {
    const re = /^(?=.*[0-9])(?=.*[A-Z])(?=.*[!@#$%^&*]).{8,100}$/;
    return re.test(password);
  };

  validateUserId = userId => /^\+0\d{10}$/.test(userId);

  // ============= STRING MANIPULATION =============

  capitalizeFirstLetter = string =>
    string
      ? string.charAt(0).toUpperCase() + string.slice(1).toLowerCase()
      : '';

  truncateText = (text, maxLength = 50) =>
    text && text.length > maxLength
      ? text.substring(0, maxLength) + '...'
      : text;

  // ============= FORMATTING UTILITIES =============

  formatPhoneNumberSimple = phoneNumber => {
    const cleaned = phoneNumber.replace(/\D/g, '');
    return cleaned.length === 11 && cleaned.startsWith('0')
      ? `+${cleaned}`
      : phoneNumber;
  };

  formatPhoneNumber = input => {
    const digits = input.replace(/\D/g, '');
    const match = digits.match(/^0?(\d{3})(\d{3})(\d{4})$/);
    return match ? `+0 ${match[1]} ${match[2]} ${match[3]}` : input;
  };

  formatFileSize = bytes => {
    if (bytes === 0) return '0 Bytes';
    const i = Math.floor(Math.log(bytes) / Math.log(1024));
    return `${(bytes / Math.pow(1024, i)).toFixed(2)} ${FILE_SIZES[i]}`;
  };

  formatTimeAgo = timestamp => {
    const now = Math.floor(Date.now() / 1000);
    const date = Math.floor(new Date(timestamp).getTime() / 1000);
    const diff = now - date;

    if (diff < 60) return 'Just now';

    for (const { unit, divisor } of TIME_UNITS) {
      const value = Math.floor(diff / divisor);
      if (value >= 1) return `${value}${unit} ago`;
    }

    return 'Just now';
  };

  // ============= ID & COLOR GENERATION =============

  generateId = () => uuidv4();

  generateMessageId = () =>
    `${Date.now().toString(36)}_${Math.random().toString(36).substr(2, 6)}`;

  generateRandomColor = () => COLORS[Math.floor(Math.random() * COLORS.length)];

  // ============= PLATFORM UTILITIES =============

  getPlatform = () => Platform.OS;
  isIOS = () => Platform.OS === 'ios';
  isAndroid = () => Platform.OS === 'android';

  // ============= PERFORMANCE UTILITIES =============

  debounce = (func, wait) => {
    let timeout;
    return (...args) => {
      clearTimeout(timeout);
      timeout = setTimeout(() => func(...args), wait);
    };
  };

  throttle = (func, limit) => {
    let inThrottle;
    return (...args) => {
      if (!inThrottle) {
        func(...args);
        inThrottle = true;
        setTimeout(() => (inThrottle = false), limit);
      }
    };
  };

  sleep = ms => new Promise(resolve => setTimeout(resolve, ms));

  // ============= UI UTILITIES =============

  showAlert = (title, msg) =>
    Alert.alert(title, msg, [{ text: 'Ok', style: 'cancel' }]);

  shareApp = async () => {
    try {
      const result = await Share.share({
        title: 'Tatra',
        message:
          'Titra is an innovative communication platform designed to offer seamless and versatile messaging and calling experiences.',
      });

      if (result.action === Share.sharedAction) {
        console.log(
          'Shared',
          result.activityType ? `with ${result.activityType}` : 'successfully',
        );
      }
    } catch (error) {
      console.error('Share error:', error);
    }
  };

  // ============= CONTACT & ROOM OPERATIONS =============

  findSavedContact = (contacts, phoneNumber) =>
    contacts.find(contact => contact.phoneNumber === phoneNumber) || null;

  groupContacts = async (contacts, savedContacts) => {
    const grouped = {};

    for (const [index, contact] of contacts.entries()) {
      const letter = contact.firstName.charAt(0).toUpperCase();
      const savedContact = this.findSavedContact(
        savedContacts,
        contact.phoneNumber,
      );

      if (!grouped[letter]) grouped[letter] = [];

      grouped[letter].push({
        id: index.toString(),
        isSaved: !!savedContact,
        ...contact,
        image: savedContact?.profileImage || contact.image,
      });
    }

    return Object.entries(grouped)
      .sort(([a], [b]) => a.localeCompare(b))
      .map(([title, data]) => ({ title, data }));
  };
  createRoomObject = (roomId, message, user) => {
    const { senderId, senderName, senderAvatar } = message;

    return {
      roomId,
      my_Id: user?._id || '',
      friend_id: senderId || message.receiverId || '',
      my_name: user?.fullName || '',
      friend_name: senderName || 'Unknown User',
      picture:
        senderAvatar ||
        'https://cdn-icons-png.flaticon.com/512/6858/6858504.png',
      titra_no: this.formatPhoneNumber(
        message.titra_no || message.phoneNumber || '',
      ),
    };
  };

  updateGroupContacts = async (contacts, savedContacts, db) => {
    const grouped = {};

    for (const [index, contact] of contacts.entries()) {
      const letter = contact.firstName.charAt(0).toUpperCase();
      const savedContact = this.findSavedContact(
        savedContacts,
        contact.phoneNumber,
      );

      if (savedContact) {
        await updateContactPicture(
          db,
          contact.phoneNumber,
          savedContact.profileImage,
        );
      }

      if (!grouped[letter]) grouped[letter] = [];

      grouped[letter].push({
        id: index.toString(),
        isSaved: !!savedContact,
        ...contact,
        image: savedContact?.profileImage || contact.image,
      });
    }

    return Object.entries(grouped)
      .sort(([a], [b]) => a.localeCompare(b))
      .map(([title, data]) => ({ title, data }));
  };

  getLastMessageByRoomId = (messages, roomId, userId) => {
    const filtered = messages.filter(
      msg => msg.roomId === roomId && !msg.isDeleted,
    );

    if (filtered.length === 0) return null;

    const unreadCount = filtered.filter(
      msg => msg.msgStatus !== 'seen' && msg.senderId !== userId,
    ).length;

    const lastMessage = filtered.reduce((latest, current) =>
      new Date(current.createdAt) > new Date(latest.createdAt)
        ? current
        : latest,
    );

    return {
      ...lastMessage,
      unreadCount,
      text: lastMessage.text || '',
      createdAt: lastMessage.createdAt || '',
    };
  };

  groupRoomData = (contacts, rooms, messages, userId) => {
    const normalize = str => str.replace(/\D/g, '');

    return rooms
      .map(room => {
        const lastMessage = this.getLastMessageByRoomId(
          messages,
          room.roomId,
          userId,
        );
        const contact = contacts.find(
          c => normalize(c.phoneNumber) === normalize(room.titra_no),
        );

        if (contact) {
          return {
            ...room,
            friend_name: `${contact.firstName} ${contact.lastName}`,
            titra_no: contact.phoneNumber,
            picture: contact.image,
            unreadCount: lastMessage?.unreadCount ?? 0,
            lastMessage: lastMessage?.text || '',
            date: lastMessage?.createdAt || '',
            msgStatus: lastMessage?.msgStatus,
            senderId: lastMessage?.senderId,
            msgType: lastMessage?.type,
            fileName: lastMessage?.fileName || '',
            total: lastMessage?.total || '',
          };
        }

        return {
          ...room,
          unreadCount: lastMessage?.unreadCount ?? 0,
          lastMessage: lastMessage?.text || '',
          date: lastMessage?.createdAt || '',
          picture: 'https://cdn-icons-png.flaticon.com/512/6858/6858504.png',
          msgStatus: lastMessage?.msgStatus,
          msgType: lastMessage?.type,
          senderId: lastMessage?.senderId,
          fileName: lastMessage?.fileName || '',
          total: lastMessage?.total || '',
        };
      })
      .sort((a, b) => new Date(b.date) - new Date(a.date));
  };

  groupCallData = (calls, contacts) => {
    const normalize = str => str.replace(/\D/g, '');

    return calls
      .map(call => {
        const contact = contacts.find(
          c => normalize(c.phoneNumber) === normalize(call.titra_no),
        );

        return contact
          ? {
              ...call,
              sender_name: `${contact.firstName} ${contact.lastName}`,
              senderAvatar: contact.image,
            }
          : call;
      })
      .sort((a, b) => new Date(b.date) - new Date(a.date));
  };

  // ============= MESSAGE OPERATIONS =============

  deleteMessage = messageIds => {
    const db = getDB();
    deleteMessages(db, messageIds);
  };

  clearChat = roomId => {
    const db = getDB();
    clearRoomChat(db, roomId);
  };

  // ============= AUTH OPERATIONS =============

  logout = async () => {
    try {
      await API.logoutUser();
    } catch (error) {
      console.log('Logout API error:', error?.response?.data?.message);
    } finally {
      this.performLogoutCleanup();
    }
  };

  deleteAccount = async () => {
    try {
      await API.deleteMyAccount();
      const db = getDB();
      await flushDatabase(db);
      this.performLogoutCleanup();
    } catch (error) {
      console.log('Delete account error:', error);
      this.performLogoutCleanup();
    }
  };

  performLogoutCleanup = () => {
    logoutCleanup();
    storage.removeItem(Token_KEY);
    storage.removeItem(User_KEY);
    NavigationService.reset();
  };

  // ============= FILE UPLOAD =============

  uploadImageOnRNS3 = async (imageData, onTotal, onProgress) => {
    try {
      const response = await RNS3.put(
        {
          uri: imageData?.uri,
          name: imageData?.name,
          type: imageData?.type,
        },
        aws_options,
      ).progress(progress => {
        onTotal?.(progress.total);
        onProgress?.(Math.round((progress.loaded / progress.total) * 100));
      });

      return {
        url: response?.body?.postResponse?.location,
        status: response.status,
        success: response.status === 201,
      };
    } catch (error) {
      console.error('Upload error:', error);
      return { success: false, error };
    }
  };
}

export default new Helper();
