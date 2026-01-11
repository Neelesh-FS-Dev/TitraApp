import { Alert, Share } from 'react-native';
import {
  clearRoomChat,
  deleteMessages,
  flushDatabase,
  getDB,
  updateContactPicture,
} from '../database/db';
import { API } from '../services/Api';
import { logoutCleanup } from '../constants/logoutCleanup';
import { storage, Token_KEY, User_KEY } from './storage';
import NavigationService from '@src/navigation/NavigationService';
import { RNS3 } from 'react-native-aws3';
import { aws_options } from '../constants/Config';

class Helper {
  isEmptyString(str) {
    return str == '' || !str;
  }

  isEmptyArray(arr) {
    return !arr || arr.length == 0;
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
    if (found) {
      return found;
    } else {
      return null;
    }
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
        isSaved: savedContact == null ? false : true,
        firstName: contact.firstName,
        lastName: contact.lastName,
        phoneNumber: contact.phoneNumber,
        image:
          savedContact == null ? contact.image : savedContact?.profileImage,
      });
    }

    const grouped = Object.entries(groupedMap)
      .sort(([a], [b]) => a.localeCompare(b))
      .map(([letter, data]) => ({
        title: letter,
        data,
      }));

    return grouped;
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
          savedContact?.profileImage,
        );
      }
      groupedMap[letter].push({
        id: index.toString(),
        isSaved: savedContact == null ? false : true,
        firstName: contact.firstName,
        lastName: contact.lastName,
        phoneNumber: contact.phoneNumber,
        image:
          savedContact == null ? contact.image : savedContact?.profileImage,
      });
    }

    const grouped = Object.entries(groupedMap)
      .sort(([a], [b]) => a.localeCompare(b))
      .map(([letter, data]) => ({
        title: letter,
        data,
      }));

    return grouped;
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
        const { firstName, lastName, phoneNumber, ...restContact } =
          matchedContact;
        const roomObject = {
          ...room,
          ...restContact,
          friend_name: `${firstName} ${lastName}`,
          titra_no: phoneNumber,
          unreadCount: lastMessage?.unreadCount ?? 0,
          lastMessage: lastMessage != null ? lastMessage.text : '',
          date: lastMessage != null ? lastMessage.createdAt : '',
          picture: restContact?.image,
          msgStatus: lastMessage?.msgStatus,
          senderId: lastMessage?.senderId,
          msgType: lastMessage?.type,
          fileName: lastMessage?.fileName || '',
          total: lastMessage?.total || '',
        };
        mergedRooms.push(roomObject);
      } else {
        const roomObject = {
          ...room,
          unreadCount: lastMessage?.unreadCount ?? 0,
          lastMessage: lastMessage != null ? lastMessage.text : '',
          date: lastMessage != null ? lastMessage.createdAt : '',
          picture: 'https://cdn-icons-png.flaticon.com/512/6858/6858504.png',
          msgStatus: lastMessage?.msgStatus,
          msgType: lastMessage?.type,
          senderId: lastMessage?.senderId,
          fileName: lastMessage?.fileName || '',
          total: lastMessage?.total || '',
        };
        mergedRooms.push(roomObject);
      }
    }

    if (mergedRooms?.length > 1) {
      return mergedRooms.sort(
        (a, b) => new Date(b.date).getTime() - new Date(a.date).getTime(),
      );
    } else {
      return mergedRooms;
    }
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
          sender_name:
            matchedContact?.firstName + ' ' + matchedContact?.lastName,
          senderAvatar: matchedContact?.image,
        });
      } else {
        mergedCalls.push(call);
      }
    }

    if (mergedCalls?.length > 1) {
      return mergedCalls.sort(
        (a, b) => new Date(b.date).getTime() - new Date(a.date).getTime(),
      );
    } else {
      return mergedCalls;
    }
  }

  getLastMessageByRoomId = (messages, roomId, id) => {
    const filtered = messages?.filter(
      msg => msg.roomId === roomId && msg.isDeleted == false,
    );

    if (filtered.length === 0) return null;

    const unreadMessages = filtered?.filter(
      item => item.msgStatus !== 'seen' && item.senderId != id,
    );
    return {
      ...filtered.reduce((latest, current) =>
        new Date(current.createdAt) > new Date(latest.createdAt)
          ? current
          : latest,
      ),
      unreadCount: unreadMessages?.length,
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
    console.log('Here is room id', roomId);
    const db = getDB();
    clearRoomChat(db, roomId);
  };

  async logout() {
    console.log('Logout');
    try {
      console.log('try');
      await API.logoutUser();
      console.log('logout');
      logoutCleanup();
      storage.removeItem(Token_KEY);
      storage.removeItem(User_KEY);
      NavigationService.reset();
    } catch (error) {
      logoutCleanup();
      storage.removeItem(Token_KEY);
      storage.removeItem(User_KEY);
      NavigationService.reset();
      console.log('Error in Logout API', error?.response?.data?.message);
    }
  }

  async deleteAccount() {
    try {
      await API.deleteMyAccount();
      const db = getDB();
      flushDatabase(db);
      logoutCleanup();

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
