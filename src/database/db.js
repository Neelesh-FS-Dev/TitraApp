// src/database/db.js
import SQLite from 'react-native-sqlite-storage';
import { SCHEMA } from './schemas';

SQLite.enablePromise(true);

class Database {
  constructor() {
    this.db = null;
  }

  async open() {
    try {
      this.db = await SQLite.openDatabase({
        name: 'peerconnect.db',
        location: 'default',
        createFromLocation: 1,
      });

      await this.initTables();
      console.log('Database opened successfully');
    } catch (error) {
      console.error('Failed to open database:', error);
      throw error;
    }
  }

  async initTables() {
    try {
      for (const [table, schema] of Object.entries(SCHEMA)) {
        await this.db.executeSql(schema);
      }
    } catch (error) {
      console.error('Failed to initialize tables:', error);
      throw error;
    }
  }

  async executeQuery(sql, params = []) {
    try {
      const [results] = await this.db.executeSql(sql, params);
      return results;
    } catch (error) {
      console.error('Query error:', error);
      throw error;
    }
  }

  async close() {
    if (this.db) {
      await this.db.close();
      this.db = null;
    }
  }
}

export default new Database();
