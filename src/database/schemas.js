// src/database/schemas.js
export const SCHEMA = {
  users: `
    CREATE TABLE IF NOT EXISTS users (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      user_id VARCHAR(15) UNIQUE NOT NULL,
      name VARCHAR(100) NOT NULL,
      device_token TEXT,
      created_at DATETIME DEFAULT CURRENT_TIMESTAMP
    );
  `,

  contacts: `
    CREATE TABLE IF NOT EXISTS contacts (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      contact_id VARCHAR(15) NOT NULL,
      name VARCHAR(100) NOT NULL,
      user_id VARCHAR(15) NOT NULL,
      created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
      FOREIGN KEY (user_id) REFERENCES users(user_id),
      UNIQUE(user_id, contact_id)
    );
  `,

  messages: `
    CREATE TABLE IF NOT EXISTS messages (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      local_id VARCHAR(50) UNIQUE NOT NULL,
      message_id VARCHAR(50),
      sender_id VARCHAR(15) NOT NULL,
      receiver_id VARCHAR(15) NOT NULL,
      content TEXT NOT NULL,
      type VARCHAR(20) DEFAULT 'text',
      status VARCHAR(20) DEFAULT 'sending',
      timestamp DATETIME DEFAULT CURRENT_TIMESTAMP,
      read INTEGER DEFAULT 0,
      delivered INTEGER DEFAULT 0,
      created_at DATETIME DEFAULT CURRENT_TIMESTAMP
    );
  `,

  calls: `
    CREATE TABLE IF NOT EXISTS calls (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      call_id VARCHAR(50) UNIQUE NOT NULL,
      caller_id VARCHAR(15) NOT NULL,
      receiver_id VARCHAR(15) NOT NULL,
      type VARCHAR(10) NOT NULL,
      status VARCHAR(20) NOT NULL,
      duration INTEGER DEFAULT 0,
      started_at DATETIME,
      ended_at DATETIME,
      created_at DATETIME DEFAULT CURRENT_TIMESTAMP
    );
  `,

  sessions: `
    CREATE TABLE IF NOT EXISTS sessions (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      user_id VARCHAR(15) NOT NULL,
      is_logged_in INTEGER DEFAULT 0,
      session_token TEXT,
      last_active DATETIME DEFAULT CURRENT_TIMESTAMP,
      FOREIGN KEY (user_id) REFERENCES users(user_id)
    );
  `,
};
