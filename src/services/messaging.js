// src/services/messaging.js
import Database from '../database/db';
import { v4 as uuidv4 } from 'uuid';

class MessagingService {
  async sendMessage(senderId, receiverId, content) {
    try {
      const localId = uuidv4();
      const timestamp = Date.now();

      // Save message locally first
      await Database.executeQuery(
        `INSERT INTO messages 
         (local_id, sender_id, receiver_id, content, status, timestamp) 
         VALUES (?, ?, ?, ?, ?, ?)`,
        [localId, senderId, receiverId, content, 'sending', timestamp],
      );

      return {
        success: true,
        message: {
          localId,
          senderId,
          receiverId,
          content,
          status: 'sending',
          timestamp,
        },
      };
    } catch (error) {
      console.error('Failed to send message:', error);
      throw error;
    }
  }

  async saveMessage(message) {
    try {
      const { messageId, senderId, receiverId, content, timestamp } = message;

      await Database.executeQuery(
        `INSERT OR REPLACE INTO messages 
         (message_id, sender_id, receiver_id, content, status, timestamp, delivered, read) 
         VALUES (?, ?, ?, ?, ?, ?, ?, ?)`,
        [
          messageId,
          senderId,
          receiverId,
          content,
          'delivered',
          timestamp,
          1,
          0,
        ],
      );

      return { success: true };
    } catch (error) {
      console.error('Failed to save message:', error);
      throw error;
    }
  }

  async getMessages(userId, contactId, limit = 50, offset = 0) {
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

      return messages.reverse(); // Return in chronological order
    } catch (error) {
      console.error('Failed to get messages:', error);
      throw error;
    }
  }

  async markAsRead(userId, contactId) {
    try {
      await Database.executeQuery(
        `UPDATE messages SET read = 1 
         WHERE receiver_id = ? AND sender_id = ? AND read = 0`,
        [userId, contactId],
      );

      return { success: true };
    } catch (error) {
      console.error('Failed to mark messages as read:', error);
      throw error;
    }
  }

  async updateMessageStatus(localId, status, messageId = null) {
    try {
      if (messageId) {
        await Database.executeQuery(
          `UPDATE messages SET status = ?, message_id = ? 
           WHERE local_id = ?`,
          [status, messageId, localId],
        );
      } else {
        await Database.executeQuery(
          'UPDATE messages SET status = ? WHERE local_id = ?',
          [status, localId],
        );
      }

      return { success: true };
    } catch (error) {
      console.error('Failed to update message status:', error);
      throw error;
    }
  }

  async getUnsentMessages(userId) {
    try {
      const results = await Database.executeQuery(
        'SELECT * FROM messages WHERE sender_id = ? AND status = ?',
        [userId, 'sending'],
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
