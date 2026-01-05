import { open } from 'react-native-nitro-sqlite';

/* ============================================================================
   DATABASE SINGLETON (NITRO SQLITE)
============================================================================ */

class Database {
  db = null;

  open() {
    if (this.db) return this.db;

    this.db = open({ name: 'peerconnect.db' });
    this.createTables();

    console.log('Nitro SQLite DB opened');
    return this.db;
  }

  get() {
    if (!this.db) {
      throw new Error('Database not initialized. Call DB.open() first.');
    }
    return this.db;
  }

  close() {
    if (this.db) {
      this.db.close();
      this.db = null;
    }
  }

  execute(sql, params = []) {
    return this.get().execute(sql, params);
  }

  async executeAsync(sql, params = []) {
    return await this.get().executeAsync(sql, params);
  }

  /* ------------------------------------------------------------------------
     TABLE CREATION
  ------------------------------------------------------------------------ */

  createTables() {
    const queries = [
      `CREATE TABLE IF NOT EXISTS tblContacts (
        firstName TEXT,
        lastName TEXT,
        phoneNumber TEXT PRIMARY KEY,
        image TEXT
      )`,

      `CREATE TABLE IF NOT EXISTS tblRoom (
        roomId TEXT,
        my_Id TEXT,
        friend_id TEXT,
        my_name TEXT,
        friend_name TEXT,
        picture TEXT,
        titra_no TEXT PRIMARY KEY
      )`,

      `CREATE TABLE IF NOT EXISTS tblMessages (
        _id TEXT PRIMARY KEY,
        text TEXT,
        type TEXT,
        msgStatus TEXT,
        senderId TEXT,
        senderName TEXT,
        senderAvatar TEXT,
        receiverId TEXT,
        receiverName TEXT,
        receiverAvatar TEXT,
        receiverFCM TEXT,
        roomId TEXT,
        createdAt TEXT,
        reaction TEXT,
        deletedAt TEXT DEFAULT '',
        isDeleted INTEGER DEFAULT 0,
        isChild INTEGER DEFAULT 0,
        replyMessage TEXT DEFAULT '',
        fileName TEXT DEFAULT '',
        image TEXT DEFAULT '',
        video TEXT DEFAULT '',
        location TEXT DEFAULT '',
        contact TEXT DEFAULT '',
        audio TEXT DEFAULT '',
        file TEXT DEFAULT '',
        total TEXT DEFAULT '',
        progress TEXT DEFAULT ''
      )`,

      `CREATE TABLE IF NOT EXISTS tblCalls (
        _id TEXT PRIMARY KEY,
        callType TEXT,
        date TEXT DEFAULT (datetime('now','localtime')),
        friend_id TEXT,
        sender_name TEXT,
        senderId TEXT,
        senderAvatar TEXT,
        titra_no TEXT,
        type TEXT,
        callDuration TEXT
      )`,
    ];

    queries.forEach(q => this.execute(q));
  }
}
export const insertContact = contact => {
  return DB.execute(
    `INSERT INTO tblContacts (firstName, lastName, phoneNumber, image)
     VALUES (?, ?, ?, ?)`,
    [
      contact.firstName,
      contact.lastName,
      contact.phoneNumber,
      contact.image ??
        'https://cdn-icons-png.flaticon.com/512/6858/6858504.png',
    ],
  );
};

export const getAllContacts = () => {
  const res = DB.execute(`SELECT * FROM tblContacts`);
  return res.rows;
};
export const createRoom = room => {
  return DB.execute(
    `INSERT INTO tblRoom
     (roomId, my_Id, friend_id, my_name, friend_name, picture, titra_no)
     VALUES (?, ?, ?, ?, ?, ?, ?)`,
    [
      room.roomId,
      room.my_Id,
      room.friend_id,
      room.my_name,
      room.friend_name,
      room.picture,
      room.titra_no,
    ],
  );
};

export const getAllRooms = () => {
  return DB.execute(`SELECT * FROM tblRoom`).rows;
};
export const saveMessage = m => {
  return DB.execute(
    `INSERT INTO tblMessages (
      _id, text, type, msgStatus,
      senderId, senderName, senderAvatar,
      receiverId, receiverName, receiverAvatar, receiverFCM,
      roomId, createdAt, reaction,
      isChild, replyMessage,
      fileName, image, video, location,
      contact, audio, file, total, progress
    ) VALUES (?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?)`,
    [
      m._id,
      m.text,
      m.type,
      m.msgStatus,
      m.senderId,
      m.senderName,
      m.senderAvatar,
      m.receiverId,
      m.receiverName,
      m.receiverAvatar,
      m.receiverFCM,
      m.roomId,
      m.createdAt,
      m.reaction,
      m.isChild ? 1 : 0,
      m.replyMessage ?? '',
      m.fileName ?? '',
      m.image ?? '',
      m.video ?? '',
      m.location ?? '',
      m.contact ?? '',
      m.audio ?? '',
      m.file ?? '',
      m.total ?? '',
      m.progress ?? '',
    ],
  );
};

export const readMessages = roomId => {
  const res = roomId
    ? DB.execute(`SELECT * FROM tblMessages WHERE roomId = ?`, [roomId])
    : DB.execute(`SELECT * FROM tblMessages`);

  return res.rows
    .map(r => ({
      ...r,
      isDeleted: r.isDeleted === 1,
      isChild: r.isChild === 1,
    }))
    .sort((a, b) => new Date(b.createdAt) - new Date(a.createdAt));
};
export const insertCall = call => {
  return DB.execute(
    `INSERT OR REPLACE INTO tblCalls
     (_id, callType, friend_id, sender_name, senderId,
      senderAvatar, titra_no, type, callDuration)
     VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)`,
    [
      call._id,
      call.callType,
      call.friend_id,
      call.sender_name,
      call.senderId,
      call.senderAvatar,
      call.titra_no,
      call.type,
      call.callDuration,
    ],
  );
};

export const readCalls = () => {
  return DB.execute(`SELECT * FROM tblCalls`).rows;
};

const DB = new Database();
export default DB;
