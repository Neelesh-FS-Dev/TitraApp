// src/services/contacts.js
import Database from '../database/db';

class ContactsService {
  async addContact(userId, contactId, name) {
    console.log('addContact called with:', { userId, contactId, name });

    try {
      // REMOVE THE USER EXISTENCE CHECK - this is a P2P app
      // Contacts can be added even if they don't exist locally yet

      // Check if already added (prevent duplicates)
      const existingResults = await Database.executeQuery(
        'SELECT * FROM contacts WHERE user_id = ? AND contact_id = ?',
        [userId, contactId],
      );

      console.log('Existing contacts check:', existingResults.rows.length);

      if (existingResults.rows.length > 0) {
        return { success: false, error: 'Contact already exists' };
      }

      // Don't allow adding yourself
      if (userId === contactId) {
        return {
          success: false,
          error: 'You cannot add yourself as a contact',
        };
      }

      console.log('Inserting new contact...');
      await Database.executeQuery(
        `INSERT INTO contacts (contact_id, name, user_id) 
       VALUES (?, ?, ?)`,
        [contactId, name, userId],
      );

      console.log('Contact inserted successfully');
      return { success: true };
    } catch (error) {
      console.error('Failed to add contact - Full error:', error);
      throw error;
    }
  }
  async getContacts(userId) {
    try {
      const results = await Database.executeQuery(
        `SELECT c.*, 
                (SELECT content FROM messages 
                 WHERE (sender_id = c.contact_id OR receiver_id = c.contact_id) 
                 ORDER BY timestamp DESC LIMIT 1) as last_message,
                (SELECT timestamp FROM messages 
                 WHERE (sender_id = c.contact_id OR receiver_id = c.contact_id) 
                 ORDER BY timestamp DESC LIMIT 1) as last_message_time
         FROM contacts c 
         WHERE c.user_id = ? 
         ORDER BY c.name`,
        [userId],
      );

      const contacts = [];
      for (let i = 0; i < results.rows.length; i++) {
        contacts.push(results.rows.item(i));
      }

      return contacts;
    } catch (error) {
      console.error('Failed to get contacts:', error);
      throw error;
    }
  }

  async searchContacts(userId, query) {
    try {
      const results = await Database.executeQuery(
        `SELECT * FROM contacts 
         WHERE user_id = ? AND (name LIKE ? OR contact_id LIKE ?)
         ORDER BY name`,
        [userId, `%${query}%`, `%${query}%`],
      );

      const contacts = [];
      for (let i = 0; i < results.rows.length; i++) {
        contacts.push(results.rows.item(i));
      }

      return contacts;
    } catch (error) {
      console.error('Failed to search contacts:', error);
      throw error;
    }
  }

  async deleteContact(userId, contactId) {
    try {
      await Database.executeQuery(
        'DELETE FROM contacts WHERE user_id = ? AND contact_id = ?',
        [userId, contactId],
      );

      return { success: true };
    } catch (error) {
      console.error('Failed to delete contact:', error);
      throw error;
    }
  }

  async updateContact(userId, contactId, name) {
    try {
      await Database.executeQuery(
        'UPDATE contacts SET name = ? WHERE user_id = ? AND contact_id = ?',
        [name, userId, contactId],
      );

      return { success: true };
    } catch (error) {
      console.error('Failed to update contact:', error);
      throw error;
    }
  }
}

export default new ContactsService();
