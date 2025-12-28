// src/database/operations.js
import Database from './db';

class DatabaseOperations {
  // User operations
  async createUser(userId, name) {
    return Database.executeQuery(
      'INSERT INTO users (user_id, name) VALUES (?, ?)',
      [userId, name],
    );
  }

  async getUser(userId) {
    const results = await Database.executeQuery(
      'SELECT * FROM users WHERE user_id = ?',
      [userId],
    );
    return results.rows.item(0);
  }

  async updateUser(userId, updates) {
    const setClause = Object.keys(updates)
      .map(key => `${key} = ?`)
      .join(', ');
    const values = [...Object.values(updates), userId];

    return Database.executeQuery(
      `UPDATE users SET ${setClause} WHERE user_id = ?`,
      values,
    );
  }

  // Contact operations
  async createContact(userId, contactId, name) {
    return Database.executeQuery(
      'INSERT INTO contacts (user_id, contact_id, name) VALUES (?, ?, ?)',
      [userId, contactId, name],
    );
  }

  async getContact(userId, contactId) {
    const results = await Database.executeQuery(
      'SELECT * FROM contacts WHERE user_id = ? AND contact_id = ?',
      [userId, contactId],
    );
    return results.rows.item(0);
  }

  async getContactsWithMessages(userId) {
    const results = await Database.executeQuery(
      `SELECT c.*, 
              (SELECT content FROM messages 
               WHERE (sender_id = c.contact_id AND receiver_id = c.user_id) 
               OR (sender_id = c.user_id AND receiver_id = c.contact_id)
               ORDER BY timestamp DESC LIMIT 1) as last_message,
              (SELECT timestamp FROM messages 
               WHERE (sender_id = c.contact_id AND receiver_id = c.user_id) 
               OR (sender_id = c.user_id AND receiver_id = c.contact_id)
               ORDER BY timestamp DESC LIMIT 1) as last_message_time
       FROM contacts c 
       WHERE c.user_id = ? 
       ORDER BY last_message_time DESC, c.name`,
      [userId],
    );

    const contacts = [];
    for (let i = 0; i < results.rows.length; i++) {
      contacts.push(results.rows.item(i));
    }
    return contacts;
  }

  async updateContact(userId, contactId, name) {
    return Database.executeQuery(
      'UPDATE contacts SET name = ? WHERE user_id = ? AND contact_id = ?',
      [name, userId, contactId],
    );
  }

  async deleteContact(userId, contactId) {
    return Database.executeQuery(
      'DELETE FROM contacts WHERE user_id = ? AND contact_id = ?',
      [userId, contactId],
    );
  }

  // Message operations
  async createMessage(message) {
    const {
      local_id,
      message_id,
      sender_id,
      receiver_id,
      content,
      type,
      status,
      timestamp,
    } = message;

    return Database.executeQuery(
      `INSERT INTO messages 
       (local_id, message_id, sender_id, receiver_id, content, type, status, timestamp) 
       VALUES (?, ?, ?, ?, ?, ?, ?, ?)`,
      [
        local_id,
        message_id,
        sender_id,
        receiver_id,
        content,
        type,
        status,
        timestamp,
      ],
    );
  }

  async getConversationMessages(userId, contactId, limit = 50, offset = 0) {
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
    return messages.reverse();
  }

  async getUnreadCount(userId, contactId) {
    const results = await Database.executeQuery(
      `SELECT COUNT(*) as count FROM messages 
       WHERE sender_id = ? AND receiver_id = ? AND read = 0`,
      [contactId, userId],
    );
    return results.rows.item(0).count;
  }

  async markMessagesAsRead(userId, contactId) {
    return Database.executeQuery(
      `UPDATE messages SET read = 1 
       WHERE receiver_id = ? AND sender_id = ? AND read = 0`,
      [userId, contactId],
    );
  }

  async updateMessageStatus(localId, status, messageId = null) {
    if (messageId) {
      return Database.executeQuery(
        `UPDATE messages SET status = ?, message_id = ? 
         WHERE local_id = ?`,
        [status, messageId, localId],
      );
    } else {
      return Database.executeQuery(
        'UPDATE messages SET status = ? WHERE local_id = ?',
        [status, localId],
      );
    }
  }

  async deleteMessage(localId) {
    return Database.executeQuery('DELETE FROM messages WHERE local_id = ?', [
      localId,
    ]);
  }

  // Call operations
  async createCall(call) {
    const { call_id, caller_id, receiver_id, type, status } = call;

    return Database.executeQuery(
      `INSERT INTO calls (call_id, caller_id, receiver_id, type, status, started_at) 
       VALUES (?, ?, ?, ?, ?, CURRENT_TIMESTAMP)`,
      [call_id, caller_id, receiver_id, type, status],
    );
  }

  async updateCallStatus(callId, status, duration = 0) {
    if (status === 'ended') {
      return Database.executeQuery(
        `UPDATE calls SET status = ?, duration = ?, ended_at = CURRENT_TIMESTAMP 
         WHERE call_id = ?`,
        [status, duration, callId],
      );
    } else {
      return Database.executeQuery(
        'UPDATE calls SET status = ? WHERE call_id = ?',
        [status, callId],
      );
    }
  }

  async getCallHistory(userId, limit = 50) {
    const results = await Database.executeQuery(
      `SELECT * FROM calls 
       WHERE caller_id = ? OR receiver_id = ?
       ORDER BY created_at DESC
       LIMIT ?`,
      [userId, userId, limit],
    );

    const calls = [];
    for (let i = 0; i < results.rows.length; i++) {
      calls.push(results.rows.item(i));
    }
    return calls;
  }

  // Session operations
  async createSession(userId, sessionToken) {
    // End any existing sessions
    await Database.executeQuery(
      'UPDATE sessions SET is_logged_in = 0 WHERE user_id = ?',
      [userId],
    );

    // Create new session
    return Database.executeQuery(
      `INSERT INTO sessions (user_id, is_logged_in, session_token) 
       VALUES (?, 1, ?)`,
      [userId, sessionToken],
    );
  }

  async getActiveSession(userId) {
    const results = await Database.executeQuery(
      'SELECT * FROM sessions WHERE user_id = ? AND is_logged_in = 1 ORDER BY last_active DESC LIMIT 1',
      [userId],
    );
    return results.rows.length > 0 ? results.rows.item(0) : null;
  }

  async endSession(userId) {
    return Database.executeQuery(
      'UPDATE sessions SET is_logged_in = 0 WHERE user_id = ?',
      [userId],
    );
  }

  async updateSessionActivity(userId) {
    return Database.executeQuery(
      'UPDATE sessions SET last_active = CURRENT_TIMESTAMP WHERE user_id = ? AND is_logged_in = 1',
      [userId],
    );
  }

  // Cleanup operations
  async cleanupOldMessages(days = 30) {
    return Database.executeQuery(
      `DELETE FROM messages 
       WHERE timestamp < datetime('now', '-${days} days') 
       AND status = 'delivered'`,
      [],
    );
  }

  async cleanupOldCalls(days = 90) {
    return Database.executeQuery(
      `DELETE FROM calls 
       WHERE created_at < datetime('now', '-${days} days')`,
      [],
    );
  }
}

export default new DatabaseOperations();
