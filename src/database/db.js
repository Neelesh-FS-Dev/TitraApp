import { open, enableSimpleNullHandling } from 'react-native-nitro-sqlite';

enableSimpleNullHandling();

let dbInstance = null;

export const getDB = () => {
  if (!dbInstance) {
    throw new Error('Database is not initialized. Call initDB() first.');
  }
  return dbInstance;
};

export const initDB = async () => {
  if (!dbInstance) {
    dbInstance = await open({ name: 'TitraApp.db' });
  }
  return dbInstance;
};

export const closeDB = async () => {
  if (dbInstance) {
    await dbInstance.close();
    dbInstance = null;
    console.log('Database connection closed');
  }
};

export const createTables = async db => {
  try {
    const queryContacts = `CREATE TABLE IF NOT EXISTS tblContacts (
          firstName TEXT,
          lastName TEXT,
          phoneNumber TEXT PRIMARY KEY,
          image TEXT
        )`;
    await db.execute(queryContacts);

    const queryRoom = `CREATE TABLE IF NOT EXISTS tblRoom (
          roomId TEXT,
          my_Id TEXT,
          friend_id TEXT,
          my_name TEXT,
          friend_name TEXT,
          picture TEXT,
          titra_no TEXT PRIMARY KEY
        )`;
    await db.execute(queryRoom);

    const queryMessage = `CREATE TABLE IF NOT EXISTS tblMessages (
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
          progress TEXT DEFAULT '',
          FOREIGN KEY (roomId) REFERENCES tblRoom(roomId)
        )`;
    await db.execute(queryMessage);

    const queryCall = `CREATE TABLE IF NOT EXISTS tblCalls (
        _id TEXT PRIMARY KEY,
        callType TEXT,
        date TEXT DEFAULT (datetime('now', 'localtime')),
        friend_id TEXT,
        sender_name TEXT,
        senderId TEXT,
        senderAvatar TEXT,
        titra_no TEXT,
        type TEXT,
        callDuration TEXT
      )`;
    await db.execute(queryCall);
  } catch (error) {
    console.log('Error while creating tables', error);
  }
};

export const insertContact = async (db, contact) => {
  const query = `INSERT INTO tblContacts (firstName, lastName, phoneNumber, image) VALUES (?, ?, ?, ?)`;
  await db.execute(query, [
    contact.firstName,
    contact.lastName,
    contact.phoneNumber,
    contact.image || 'https://cdn-icons-png.flaticon.com/512/6858/6858504.png',
  ]);
};

export const updateContactPicture = async (db, phoneNumber, newPictureUrl) => {
  try {
    const query = `UPDATE tblContacts SET image = ? WHERE phoneNumber = ?`;
    await db.execute(query, [newPictureUrl, phoneNumber]);
  } catch (error) {
    console.log('Error while Picture updating', error);
  }
};

export const getAllContacts = async db => {
  try {
    const query = 'SELECT * FROM tblContacts';
    const result = await db.execute(query);
    return result.rows?._array || [];
  } catch (error) {
    console.error('Failed to retrieve contacts:', error);
    throw error;
  }
};

export const createRoom = async (db, room) => {
  const query = `INSERT INTO tblRoom (roomId, my_Id, friend_id, my_name, friend_name, picture, titra_no) VALUES (?, ?, ?, ?, ?, ?, ?)`;
  await db.execute(query, [
    room.roomId,
    room.my_Id,
    room.friend_id,
    room.my_name,
    room.friend_name,
    room.picture,
    room.titra_no,
  ]);
};

export const getAllRooms = async db => {
  try {
    const query = 'SELECT * FROM tblRoom';
    const result = await db.execute(query);
    return result.rows?._array || [];
  } catch (error) {
    console.error('Failed to retrieve Rooms:', error);
    throw error;
  }
};

export const saveMessages = async (db, message) => {
  try {
    const query = `INSERT INTO tblMessages (
            _id, text, type, msgStatus, senderId, senderName, senderAvatar, receiverId, receiverName, receiverAvatar, receiverFCM, roomId, createdAt, reaction, isChild, replyMessage, fileName, image, video, location, contact, audio, file, total, progress
        ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`;

    const data = [
      message._id,
      message.text,
      message.type,
      message.msgStatus,
      message.senderId,
      message.senderName,
      message.senderAvatar,
      message.receiverId,
      message.receiverName,
      message.receiverAvatar,
      message.receiverFCM,
      message.roomId,
      message.createdAt,
      message.reaction,
      message.isChild ? 1 : 0,
      message.replyMessage || '',
      message.fileName || '',
      message.image || '',
      message.video || '',
      message.location || '',
      message.contact || '',
      message.audio || '',
      message.file || '',
      message.total || '',
      message.progress || '',
    ];
    await db.execute(query, data);
  } catch (error) {
    console.log('Error while inserting', error);
  }
};

export const readMessages = async (db, roomId) => {
  const query = roomId
    ? `SELECT * FROM tblMessages WHERE roomId = ?`
    : `SELECT * FROM tblMessages`;

  const result = await db.execute(query, roomId ? [roomId] : []);
  const rows = result.rows?._array || [];

  const messages = rows.map(row => ({
    _id: row._id,
    text: row.text,
    type: row.type,
    msgStatus: row.msgStatus,
    createdAt: row.createdAt,
    deletedAt: row.deletedAt,
    senderId: row.senderId,
    senderNumber: row.senderNumber,
    senderName: row.senderName,
    senderAvatar: row.senderAvatar,
    receiverId: row.receiverId,
    receiverName: row.receiverName,
    receiverAvatar: row.receiverAvatar,
    receiverFCM: row.receiverFCM,
    roomId: row.roomId,
    isDeleted: row.isDeleted === 1,
    reaction: row.reaction,
    isChild: row.isChild === 1,
    replyMessage: row.replyMessage,
    fileName: row.fileName,
    image: row.image,
    video: row.video,
    location: row.location,
    contact: row.contact,
    audio: row.audio,
    file: row.file,
    total: row.total,
    progress: row.progress,
  }));

  return messages.sort((a, b) => {
    return new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime();
  });
};

export const readAllPendingMessages = async db => {
  try {
    const query = `SELECT * FROM tblMessages WHERE msgStatus = ?`;
    const result = await db.execute(query, ['pending']);
    const rows = result.rows?._array || [];

    const messages = rows.map(row => ({
      _id: row._id,
      text: row.text,
      type: row.type,
      msgStatus: row.msgStatus,
      createdAt: row.createdAt,
      deletedAt: row.deletedAt,
      senderId: row.senderId,
      senderNumber: row.senderNumber,
      senderName: row.senderName,
      senderAvatar: row.senderAvatar,
      receiverId: row.receiverId,
      receiverName: row.receiverName,
      receiverAvatar: row.receiverAvatar,
      receiverFCM: row.receiverFCM,
      roomId: row.roomId,
      isDeleted: row.isDeleted === 1,
      reaction: row.reaction,
      isChild: row.isChild === 1,
      replyMessage: row.replyMessage,
      fileName: row.fileName,
      image: row.image,
      video: row.video,
      location: row.location,
      contact: row.contact,
      audio: row.audio,
      file: row.file,
      total: row.total,
      progress: row.progress,
    }));

    return messages.sort((a, b) => {
      return new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime();
    });
  } catch (error) {
    console.log('Error while reading all pending messages', error);
    return [];
  }
};

export const updateMessage = async (db, message) => {
  try {
    const statusArr = ['uploading', 'pending', 'sent', 'delivered', 'seen'];
    const selectQuery = `SELECT msgStatus FROM tblMessages WHERE _id = ?`;
    const results = await db.execute(selectQuery, [message._id]);
    const rows = results.rows?._array || [];

    if (rows.length > 0) {
      const existingStatus = rows[0].msgStatus;
      const existingIndex = statusArr.indexOf(existingStatus);
      const newIndex = statusArr.indexOf(message.msgStatus);

      if (newIndex > existingIndex) {
        const updateQuery = `UPDATE tblMessages SET msgStatus = ? WHERE _id = ?`;
        await db.execute(updateQuery, [message.msgStatus, message._id]);
      }
    }
  } catch (error) {
    console.log('Error in updateMessage:', error);
  }
};

export const updateImageMessage = async (db, message) => {
  try {
    const statusArr = ['uploading', 'pending', 'sent', 'delivered', 'seen'];
    const selectQuery = `SELECT msgStatus FROM tblMessages WHERE _id = ?`;
    const results = await db.execute(selectQuery, [message._id]);
    const rows = results.rows?._array || [];

    if (rows.length > 0) {
      const existingStatus = rows[0].msgStatus;
      const existingIndex = statusArr.indexOf(existingStatus);
      const newIndex = statusArr.indexOf(message.msgStatus);

      if (newIndex > existingIndex) {
        const updateQuery = `UPDATE tblMessages SET msgStatus = ?, image = ? WHERE _id = ?`;
        await db.execute(updateQuery, [
          message.msgStatus,
          message.image,
          message._id,
        ]);
      }
    }
  } catch (error) {
    console.log('Error in updateImageMessage:', error);
  }
};

export const updateVideoMessage = async (db, message) => {
  try {
    const statusArr = ['uploading', 'pending', 'sent', 'delivered', 'seen'];
    const selectQuery = `SELECT msgStatus FROM tblMessages WHERE _id = ?`;
    const results = await db.execute(selectQuery, [message._id]);
    const rows = results.rows?._array || [];

    if (rows.length > 0) {
      const existingStatus = rows[0].msgStatus;
      const existingIndex = statusArr.indexOf(existingStatus);
      const newIndex = statusArr.indexOf(message.msgStatus);

      if (newIndex > existingIndex) {
        const updateQuery = `UPDATE tblMessages SET msgStatus = ?, video = ? WHERE _id = ?`;
        await db.execute(updateQuery, [
          message.msgStatus,
          message.video,
          message._id,
        ]);
      }
    }
  } catch (error) {
    console.log('Error in updateVideoMessage:', error);
  }
};

export const updateFileMessage = async (db, message) => {
  try {
    const statusArr = ['uploading', 'pending', 'sent', 'delivered', 'seen'];
    const selectQuery = `SELECT msgStatus FROM tblMessages WHERE _id = ?`;
    const results = await db.execute(selectQuery, [message._id]);
    const rows = results.rows?._array || [];

    if (rows.length > 0) {
      const existingStatus = rows[0].msgStatus;
      const existingIndex = statusArr.indexOf(existingStatus);
      const newIndex = statusArr.indexOf(message.msgStatus);

      if (newIndex > existingIndex) {
        const updateQuery = `UPDATE tblMessages SET msgStatus = ?, file = ? WHERE _id = ?`;
        await db.execute(updateQuery, [
          message.msgStatus,
          message.file,
          message._id,
        ]);
      }
    }
  } catch (error) {
    console.log('Error in updateFileMessage:', error);
  }
};

export const updateMediaUploadingProgress = async (db, message) => {
  try {
    const updateQuery = `UPDATE tblMessages SET progress = ? WHERE _id = ?`;
    await db.execute(updateQuery, [message.progress, message._id]);
  } catch (error) {
    console.log('Error in updateMediaUploadingProgress:', error);
  }
};

export const updateMediaUploadingTotal = async (db, message) => {
  try {
    const updateQuery = `UPDATE tblMessages SET total = ? WHERE _id = ?`;
    await db.execute(updateQuery, [message.total, message._id]);
  } catch (error) {
    console.log('Error in updateMediaUploadingTotal:', error);
  }
};

export const updateMessageReaction = async (db, message) => {
  try {
    const query = `UPDATE tblMessages SET reaction = ? WHERE _id = ?`;
    await db.execute(query, [message.reaction, message._id]);
  } catch (error) {
    console.log('Error in updateMessageReaction:', error);
  }
};

export const updateAllMessagesStatus = async (db, message) => {
  try {
    const query = `UPDATE tblMessages SET msgStatus = ? WHERE roomId = ? AND receiverId = ?`;
    await db.execute(query, [
      message.msgStatus,
      message.roomId,
      message.receiverId,
    ]);
  } catch (error) {
    console.log('Failed to update messages:', error);
  }
};

export const clearRoomChat = async (db, roomId) => {
  try {
    const deleteQuery = `DELETE FROM tblMessages WHERE roomId = ?`;
    await db.execute(deleteQuery, [roomId]);
    console.log(`All messages deleted for roomId: ${roomId}`);
  } catch (error) {
    console.log('Error while deleting messages by roomId:', error);
  }
};

export const deleteMessages = async (db, messageIds) => {
  if (!messageIds.length) return;

  try {
    const placeholders = messageIds.map(() => '?').join(', ');
    const selectQuery = `SELECT _id, isDeleted FROM tblMessages WHERE _id IN (${placeholders})`;
    const results = await db.execute(selectQuery, messageIds);
    const existingStatuses = results.rows?._array || [];

    const toSoftDelete = existingStatuses
      .filter(msg => msg.isDeleted === 0)
      .map(msg => msg._id);

    const toHardDelete = existingStatuses
      .filter(msg => msg.isDeleted === 1)
      .map(msg => msg._id);

    if (toSoftDelete.length) {
      const softPlaceholders = toSoftDelete.map(() => '?').join(', ');
      const softQuery = `UPDATE tblMessages SET isDeleted = 1, deletedAt = ? WHERE _id IN (${softPlaceholders})`;
      await db.execute(softQuery, [String(new Date()), ...toSoftDelete]);
    }

    if (toHardDelete.length) {
      const hardPlaceholders = toHardDelete.map(() => '?').join(', ');
      const hardQuery = `DELETE FROM tblMessages WHERE _id IN (${hardPlaceholders})`;
      await db.execute(hardQuery, toHardDelete);
    }
  } catch (error) {
    console.log('Failed to delete messages:', error);
  }
};

export const flushDatabase = async db => {
  const results = await db.execute(
    `SELECT name FROM sqlite_master WHERE type='table' AND name NOT LIKE 'sqlite_%'`,
  );

  const tableNames = (results.rows?._array || []).map(row => row.name);
  console.log(tableNames, 'table names');

  for (const tableName of tableNames) {
    await db.execute(`DELETE FROM ${tableName}`);
  }

  console.log('All tables have been flushed (data cleared).');
};

export const insertCall = async (db, callData) => {
  const query = `INSERT OR REPLACE INTO tblCalls 
      (_id, callType, friend_id, sender_name, senderId, senderAvatar, titra_no, type, callDuration)
      VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)`;

  const values = [
    callData._id,
    callData.callType,
    callData.friend_id,
    callData.sender_name,
    callData.senderId,
    callData.senderAvatar,
    callData.titra_no,
    callData.type,
    callData.callDuration,
  ];

  try {
    await db.execute(query, values);
    console.log('Call inserted successfully');
  } catch (error) {
    console.error('Failed to insert call:', error);
  }
};

export const readCalls = async db => {
  const query = `SELECT * FROM tblCalls`;
  const result = await db.execute(query);
  return result.rows?._array || [];
};

export const clearCallTable = async db => {
  const query = `DELETE FROM tblCalls`;
  await db.execute(query);
  console.log('Table Cleaned');
};
