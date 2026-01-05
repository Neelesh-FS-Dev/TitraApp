import { Alert, Platform, Share } from 'react-native';
import { storage, Token_KEY, User_KEY } from '@src/utills/storage';
import { API } from '@src/services/Api';

import { aws_options } from '@src/constants/Config';
import { RNS3 } from 'react-native-aws3';
import { logoutCleanup } from '@src/constants/logoutCleanup';
import { v4 as uuidv4 } from 'uuid';
import { NavigationService } from '@src/navigation/NavigationService';
import {
  clearRoomChat,
  flushDatabase,
  updateContactPicture,
} from '../database/db';

class Helper {
  isEmptyString(str) {
    return str === '' || !str;
  }
  generateId() {
    return uuidv4();
  }

  formatPhoneNumberSimple(phoneNumber) {
    const cleaned = phoneNumber.replace(/\D/g, '');
    if (cleaned.length === 11 && cleaned.startsWith('0')) {
      return `+${cleaned}`;
    }
    return phoneNumber;
  }

  validateUserId(userId) {
    const regex = /^\+0\d{10}$/;
    return regex.test(userId);
  }

  debounce(func, wait) {
    let timeout;
    return (...args) => {
      const later = () => {
        clearTimeout(timeout);
        func(...args);
      };
      clearTimeout(timeout);
      timeout = setTimeout(later, wait);
    };
  }

  throttle(func, limit) {
    let inThrottle;
    return (...args) => {
      if (!inThrottle) {
        func(...args);
        inThrottle = true;
        setTimeout(() => {
          inThrottle = false;
        }, limit);
      }
    };
  }

  getPlatform() {
    return Platform.OS;
  }

  isIOS() {
    return Platform.OS === 'ios';
  }

  isAndroid() {
    return Platform.OS === 'android';
  }

  formatFileSize(bytes) {
    if (bytes === 0) return '0 Bytes';
    const k = 1024;
    const sizes = ['Bytes', 'KB', 'MB', 'GB'];
    const i = Math.floor(Math.log(bytes) / Math.log(k));
    return parseFloat((bytes / Math.pow(k, i)).toFixed(2)) + ' ' + sizes[i];
  }

  formatTimeAgo(timestamp) {
    const now = new Date();
    const date = new Date(timestamp);
    const seconds = Math.floor((now - date) / 1000);

    if (seconds < 60) return 'Just now';

    const minutes = Math.floor(seconds / 60);
    if (minutes < 60) return `${minutes}m ago`;

    const hours = Math.floor(minutes / 60);
    if (hours < 24) return `${hours}h ago`;

    const days = Math.floor(hours / 24);
    if (days < 7) return `${days}d ago`;

    const weeks = Math.floor(days / 7);
    if (weeks < 4) return `${weeks}w ago`;

    const months = Math.floor(days / 30);
    if (months < 12) return `${months}mo ago`;

    const years = Math.floor(days / 365);
    return `${years}y ago`;
  }

  generateRandomColor() {
    const colors = [
      '#007AFF',
      '#34C759',
      '#FF9500',
      '#FF3B30',
      '#AF52DE',
      '#5856D6',
      '#5AC8FA',
      '#FF2D55',
    ];
    return colors[Math.floor(Math.random() * colors.length)];
  }

  capitalizeFirstLetter(string) {
    if (!string) return '';
    return string.charAt(0).toUpperCase() + string.slice(1).toLowerCase();
  }

  truncateText(text, maxLength = 50) {
    if (!text || text.length <= maxLength) return text;
    return text.substring(0, maxLength) + '...';
  }

  sleep(ms) {
    return new Promise(resolve => setTimeout(resolve, ms));
  }

  isEmptyArray(arr) {
    return !arr || arr.length === 0;
  }

  isValidEmail(email) {
    const re =
      /^(([^<>()[\]\\.,;:\s@"]+(\.[^<>()[\]\\.,;:\s@"]+)*)|(".+"))@((\[[0-9]{1,3}\.[0-9]{1,3}\.[0-9]{1,3}\.[0-9]{1,3}\])|(([a-zA-Z\-0-9]+\.)+[a-zA-Z]{2,}))$/;
    return re.test(email);
  }

  isValidPhoneNumber(phone) {
    const re = /^[+]?[(]?[0-9]{3}[)]?[-\s\]?[0-9]{3}[-\s\]?[0-9]{4,6}$/im;
    return re.test(phone);
  }

  isValidPassword(password) {
    const re =
      /^(?=.*[0-9])(?=.*[A-Z])(?=.*[!@#$_&-+-()/="':;?,.<>%^&*])[a-zA-Z0-9!@#$_&-+-()/="':;?,.<>%^&*]{8,100}$/;
    return password.match(re);
  }

  showAlert(title, msg) {
    Alert.alert(title, msg, [
      {
        text: 'Ok',
        onPress: () => {},
        style: 'cancel',
      },
    ]);
  }

  onShare = async () => {
    try {
      const result = await Share.share({
        message:
          'Titra is an innovative communication platform designed to offer seamless and versatile messaging and calling experiences. Whether you’re connecting with friends, family, or colleagues, Tatra provides a robust framework for one-to-one communication, enriched with multimedia support and advanced features for enhanced user interaction',
        title: 'Tatra',
      });

      if (result.action === Share.sharedAction) {
        if (result.activityType) {
          console.log('Shared with activity type:', result.activityType);
        } else {
          console.log('Shared successfully');
        }
      } else if (result.action === Share.dismissedAction) {
        console.log('Share dismissed');
      }
    } catch (error) {
      console.error('Error sharing:', error);
    }
  };

  generateMessageId = () => {
    const timestamp = Date.now().toString(36);
    const random = Math.random().toString(36).substr(2, 6);
    return `${timestamp}_${random}`;
  };

  async findSavedContacts(list, phone) {
    const found = list.find(contact => contact.phoneNumber === phone);
    return found || null;
  }

  async groupContacts(contacts, list) {
    const groupedMap = {};

    for (let index = 0; index < contacts.length; index++) {
      const contact = contacts[index];
      const letter = contact.firstName.charAt(0).toUpperCase();

      if (!groupedMap[letter]) {
        groupedMap[letter] = [];
      }

      const savedContact = await this.findSavedContacts(
        list,
        contact.phoneNumber,
      );

      groupedMap[letter].push({
        id: index.toString(),
        isSaved: savedContact != null,
        firstName: contact.firstName,
        lastName: contact.lastName,
        phoneNumber: contact.phoneNumber,
        image: savedContact ? savedContact.profileImage : contact.image,
      });
    }

    return Object.entries(groupedMap)
      .sort(([a], [b]) => a.localeCompare(b))
      .map(([letter, data]) => ({
        title: letter,
        data,
      }));
  }

  async updateGroupContacts(contacts, list, db) {
    const groupedMap = {};

    for (let index = 0; index < contacts.length; index++) {
      const contact = contacts[index];
      const letter = contact.firstName.charAt(0).toUpperCase();

      if (!groupedMap[letter]) {
        groupedMap[letter] = [];
      }

      const savedContact = await this.findSavedContacts(
        list,
        contact.phoneNumber,
      );

      if (savedContact) {
        await updateContactPicture(
          db,
          contact.phoneNumber,
          savedContact.profileImage,
        );
      }

      groupedMap[letter].push({
        id: index.toString(),
        isSaved: savedContact != null,
        firstName: contact.firstName,
        lastName: contact.lastName,
        phoneNumber: contact.phoneNumber,
        image: savedContact ? savedContact.profileImage : contact.image,
      });
    }

    return Object.entries(groupedMap)
      .sort(([a], [b]) => a.localeCompare(b))
      .map(([letter, data]) => ({
        title: letter,
        data,
      }));
  }

  async groupRoomData(contacts, list, messages, id) {
    const normalize = str => str.replace(/\D/g, '');
    const mergedRooms = [];

    for (const room of list) {
      const lastMessage = this.getLastMessageByRoomId(
        messages,
        room?.roomId,
        id,
      );

      const matchedContact = contacts.find(
        contact => normalize(contact.phoneNumber) === normalize(room.titra_no),
      );

      if (matchedContact) {
        const { firstName, lastName, phoneNumber, ...rest } = matchedContact;

        mergedRooms.push({
          ...room,
          ...rest,
          friend_name: `${firstName} ${lastName}`,
          titra_no: phoneNumber,
          unreadCount: lastMessage?.unreadCount ?? 0,
          lastMessage: lastMessage?.text || '',
          date: lastMessage?.createdAt || '',
          picture: rest.image,
          msgStatus: lastMessage?.msgStatus,
          senderId: lastMessage?.senderId,
          msgType: lastMessage?.type,
          fileName: lastMessage?.fileName || '',
          total: lastMessage?.total || '',
        });
      } else {
        mergedRooms.push({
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
        });
      }
    }

    return mergedRooms.length > 1
      ? mergedRooms.sort((a, b) => new Date(b.date) - new Date(a.date))
      : mergedRooms;
  }

  async groupCallData(calls, contacts) {
    const normalize = str => str.replace(/\D/g, '');
    const mergedCalls = [];

    for (const call of calls) {
      const matchedContact = contacts.find(
        contact => normalize(contact.phoneNumber) === normalize(call.titra_no),
      );

      if (matchedContact) {
        mergedCalls.push({
          ...call,
          sender_name: matchedContact.firstName + ' ' + matchedContact.lastName,
          senderAvatar: matchedContact.image,
        });
      } else {
        mergedCalls.push(call);
      }
    }

    return mergedCalls.length > 1
      ? mergedCalls.sort((a, b) => new Date(b.date) - new Date(a.date))
      : mergedCalls;
  }

  getLastMessageByRoomId = (messages, roomId, id) => {
    const filtered = messages.filter(
      msg => msg.roomId === roomId && msg.isDeleted === false,
    );

    if (filtered.length === 0) return null;

    const unreadMessages = filtered.filter(
      item => item.msgStatus !== 'seen' && item.senderId !== id,
    );

    const latest = filtered.reduce((a, b) =>
      new Date(b.createdAt) > new Date(a.createdAt) ? b : a,
    );

    return {
      ...latest,
      unreadCount: unreadMessages.length,
    };
  };

  formatPhoneNumber(input) {
    const digits = input.replace(/\D/g, '');
    const match = digits.match(/^0?(\d{3})(\d{3})(\d{4})$/);
    if (!match) return input;
    return `+0 ${match[1]} ${match[2]} ${match[3]}`;
  }

  deleteMessage = messageIds => {
    const db = getDB();
    deleteMessages(db, messageIds);
  };

  clearChat = roomId => {
    const db = getDB();
    clearRoomChat(db, roomId);
  };

  // async logout() {
  //   try {
  //     await API.logoutUser();
  //     logoutCleanup();
  //     storage.removeItem(Token_KEY);
  //     storage.removeItem(User_KEY);
  //     NavigationService.reset();
  //   } catch (error) {
  //     logoutCleanup();
  //     storage.removeItem(Token_KEY);
  //     storage.removeItem(User_KEY);
  //     NavigationService.reset();
  //     console.log('Error in Logout API', error?.response?.data?.message);
  //   }
  // }

  async deleteAccount() {
    try {
      await API.deleteMyAccount();
      const db = getDB();
      flushDatabase(db);
      // logoutCleanup();
      storage.removeItem(Token_KEY);
      storage.removeItem(User_KEY);
      NavigationService.reset();
    } catch (error) {
      console.log(error);
    }
  }

  async uploadImageOnRNS3(imageData, onTotal, onProgress) {
    try {
      const response = await RNS3.put(
        {
          uri: imageData?.uri,
          name: imageData?.name,
          type: imageData?.type,
        },
        aws_options,
      ).progress(progress => {
        onTotal(progress.total);
        onProgress(Math.round((progress.loaded / progress.total) * 100));
      });

      return {
        result: response?.body?.postResponse?.location,
        status: response.status,
      };
    } catch (error) {
      return error;
    }
  }
}

const helper = new Helper();
export default helper;
