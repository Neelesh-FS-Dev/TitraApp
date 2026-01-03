// src/services/messaging.js

import Database from '../database/db';
import { v4 as uuidv4 } from 'uuid';

class MessagingService {
  /* --------------------------------------------------
     SEND MESSAGE (OUTGOING)
  -------------------------------------------------- */

  async sendMessage(senderId, receiverId, content) {
    try {
      const localId = uuidv4();
      const timestamp = Date.now();

      console.log('Sending message:', {
        localId,
        senderId,
        receiverId,
        content,
      });

      await Database.executeQuery(
        `INSERT INTO messages 
         (local_id, sender_id, receiver_id, content, status, timestamp, delivered, read)
         VALUES (?, ?, ?, ?, ?, ?, ?, ?)`,
        [localId, senderId, receiverId, content, 'sending', timestamp, 0, 0],
      );

      return {
        success: true,
        local_id: localId,
        sender_id: senderId,
        receiver_id: receiverId,
        content,
        status: 'sending',
        timestamp,
      };
    } catch (error) {
      console.error('Failed to send message:', error);
      throw error;
    }
  }

  /* --------------------------------------------------
     SAVE INCOMING MESSAGE (WEBSOCKET)
  -------------------------------------------------- */

  async saveMessage(signal) {
    try {
      const { messageId, localId, sender, receiver, content, timestamp } = {
        messageId: signal.messageId || signal.id,
        localId: signal.localId || signal.messageId || signal.id,
        sender: signal.sender,
        receiver: signal.receiver,
        content: signal.content || signal.data?.content,
        timestamp: signal.timestamp || Date.now(),
      };

      console.log('Saving received message:', {
        messageId,
        sender,
        receiver,
        content,
      });

      await Database.executeQuery(
        `INSERT OR REPLACE INTO messages
         (local_id, message_id, sender_id, receiver_id, content, status, timestamp, delivered, read)
         VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)`,
        [
          localId,
          messageId,
          sender,
          receiver,
          content,
          'delivered',
          timestamp,
          1,
          0,
        ],
      );

      return { success: true, local_id: localId };
    } catch (error) {
      console.error('Failed to save incoming message:', error);
      throw error;
    }
  }

  /* --------------------------------------------------
     GET MESSAGES (PAGINATION SAFE)
  -------------------------------------------------- */

  async getMessages(userId, contactId, limit = 20, offset = 0) {
    try {
      const results = await Database.executeQuery(
        `SELECT * FROM messages
         WHERE (sender_id = ? AND receiver_id = ?)
            OR (sender_id = ? AND receiver_id = ?)
         ORDER BY timestamp DESC
         LIMIT ? OFFSET ?`,
        [userId, contactId, contactId, userId, limit, offset],
      );

      const messages = [];
      for (let i = 0; i < results.rows.length; i++) {
        messages.push(results.rows.item(i));
      }

      // 🔥 DO NOT reverse — UI controls ordering
      return messages;
    } catch (error) {
      console.error('Failed to get messages:', error);
      throw error;
    }
  }

  /* --------------------------------------------------
     READ RECEIPTS
  -------------------------------------------------- */

  async markAsRead(userId, contactId) {
    try {
      await Database.executeQuery(
        `UPDATE messages
         SET read = 1
         WHERE receiver_id = ? AND sender_id = ? AND read = 0`,
        [userId, contactId],
      );

      return { success: true };
    } catch (error) {
      console.error('Failed to mark messages as read:', error);
      throw error;
    }
  }

  /* --------------------------------------------------
     STATUS UPDATE (ACK / DELIVERED)
  -------------------------------------------------- */

  async updateMessageStatus(localId, status, messageId = null) {
    try {
      if (messageId) {
        await Database.executeQuery(
          `UPDATE messages
           SET status = ?, message_id = ?
           WHERE local_id = ?`,
          [status, messageId, localId],
        );
      } else {
        await Database.executeQuery(
          `UPDATE messages SET status = ? WHERE local_id = ?`,
          [status, localId],
        );
      }

      return { success: true };
    } catch (error) {
      console.error('Failed to update message status:', error);
      throw error;
    }
  }

  /* --------------------------------------------------
     UNSENT MESSAGES (OFFLINE SUPPORT)
  -------------------------------------------------- */

  async getUnsentMessages(userId) {
    try {
      const results = await Database.executeQuery(
        `SELECT * FROM messages
         WHERE sender_id = ? AND status = 'sending'
         ORDER BY timestamp ASC`,
        [userId],
      );

      const messages = [];
      for (let i = 0; i < results.rows.length; i++) {
        messages.push(results.rows.item(i));
      }

      return messages;
    } catch (error) {
      console.error('Failed to get unsent messages:', error);
      throw error;
    }
  }
}

export default new MessagingService();
