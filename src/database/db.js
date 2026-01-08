import { open } from 'react-native-nitro-sqlite';

let dbInstance = null;

export const getDB = () => {
  if (!dbInstance) {
    throw new Error('Database is not initialized. Call initDB() first.');
  }
  return dbInstance;
};

export const initDB = async () => {
  if (!dbInstance) {
    dbInstance = await open({
      name: 'TitraApp.db',
      readOnly: false,
    });
    await createTables(dbInstance);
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
    await db.execute(`
      CREATE TABLE IF NOT EXISTS tblContacts (
        firstName TEXT,
        lastName TEXT,
        phoneNumber TEXT PRIMARY KEY,
        image TEXT
      )
    `);

    await db.execute(`
      CREATE TABLE IF NOT EXISTS tblRoom (
        roomId TEXT,
        my_Id TEXT,
        friend_id TEXT,
        my_name TEXT,
        friend_name TEXT,
        picture TEXT,
        titra_no TEXT PRIMARY KEY
      )
    `);

    await db.execute(`
      CREATE TABLE IF NOT EXISTS tblMessages (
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
      )
    `);

    await db.execute(`
      CREATE TABLE IF NOT EXISTS tblCalls (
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
      )
    `);
  } catch (error) {
    console.log('Error while creating tables', error);
    throw error;
  }
};

export const insertContact = async (db, contact) => {
  const query = `
    INSERT INTO tblContacts (firstName, lastName, phoneNumber, image) 
    VALUES (?, ?, ?, ?)
  `;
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
  const query = `
    INSERT INTO tblRoom (roomId, my_Id, friend_id, my_name, friend_name, picture, titra_no) 
    VALUES (?, ?, ?, ?, ?, ?, ?)
  `;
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

export const saveMessage = async (db, message) => {
  try {
    const query = `
      INSERT INTO tblMessages (
        _id, text, type, msgStatus, senderId, senderName, senderAvatar,
        receiverId, receiverName, receiverAvatar, receiverFCM, roomId,
        createdAt, reaction, isChild, replyMessage, fileName, image,
        video, location, contact, audio, file, total, progress
      ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
    `;
    await db.execute(query, [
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
    ]);
  } catch (error) {
    console.log('Error while inserting message', error);
    throw error;
  }
};

// Batch insert for multiple messages
export const saveMessages = async (db, messages) => {
  if (!messages.length) return;

  try {
    await db.transaction(async tx => {
      for (const message of messages) {
        await saveMessage(db, message);
      }
    });
  } catch (error) {
    console.log('Error while batch inserting messages', error);
    throw error;
  }
};

export const readMessages = async (db, roomId) => {
  const query = roomId
    ? `SELECT * FROM tblMessages WHERE roomId = ? ORDER BY createdAt DESC`
    : `SELECT * FROM tblMessages ORDER BY createdAt DESC`;

  const result = await db.execute(query, roomId ? [roomId] : []);
  const messages = result.rows?._array || [];

  return messages.map(row => ({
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
};

export const readAllPendingMessages = async db => {
  try {
    const query = `SELECT * FROM tblMessages WHERE msgStatus = ? ORDER BY createdAt DESC`;
    const result = await db.execute(query, ['pending']);
    const messages = result.rows?._array || [];

    return messages.map(row => ({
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
  } catch (error) {
    console.log('Error while reading all pending messages', error);
    throw error;
  }
};
export const updateMessage = async (db, message) => {
  try {
    const statusArr = ['uploading', 'pending', 'sent', 'delivered', 'seen'];
    const selectQuery = `SELECT msgStatus FROM tblMessages WHERE _id = ?`;
    const results = await db.executeSql(selectQuery, [message._id]);

    if (results[0].rows.length > 0) {
      const existingStatus = results[0].rows.item(0).msgStatus;

      const existingIndex = statusArr.indexOf(existingStatus);
      const newIndex = statusArr.indexOf(message.msgStatus);

      // Only update if the new status has a higher index (i.e., further along in the status flow)
      if (newIndex > existingIndex) {
        const updateQuery = `UPDATE tblMessages SET msgStatus = ? WHERE _id = ?`;
        const data = [message.msgStatus, message._id];
        await db.executeSql(updateQuery, data);
      }
    }
  } catch (error) {
    console.log('Error in updateMessage:', error);
  }
};

export const updateMediaUploadingTotal = async (db, message) => {
  try {
    const updateQuery = `UPDATE tblMessages SET total = ? WHERE _id = ?`;
    await db.executeSql(updateQuery, [message.total, message._id]);
  } catch (error) {
    console.log('Error in updateMediaUploading:', error);
  }
};

export const updateMediaUploadingProgress = async (db, message) => {
  try {
    const updateQuery = `UPDATE tblMessages SET  progress = ? WHERE _id = ?`;
    await db.executeSql(updateQuery, [message.progress, message._id]);
  } catch (error) {
    console.log('Error in updateMediaUploading:', error);
  }
};
export const updateMessageStatus = async (db, message) => {
  try {
    const statusArr = ['uploading', 'pending', 'sent', 'delivered', 'seen'];

    const selectQuery = `SELECT msgStatus FROM tblMessages WHERE _id = ?`;
    const result = await db.execute(selectQuery, [message._id]);

    if (result.rows.length > 0) {
      const existingStatus = result.rows.item(0).msgStatus;
      const existingIndex = statusArr.indexOf(existingStatus);
      const newIndex = statusArr.indexOf(message.msgStatus);

      if (newIndex > existingIndex) {
        const updateQuery = `UPDATE tblMessages SET msgStatus = ? WHERE _id = ?`;
        await db.execute(updateQuery, [message.msgStatus, message._id]);
      }
    }
  } catch (error) {
    console.log('Error in updateMessageStatus:', error);
    throw error;
  }
};

export const updateMediaMessage = async (db, message) => {
  try {
    const { _id, msgStatus, image, video, file } = message;
    const statusArr = ['uploading', 'pending', 'sent', 'delivered', 'seen'];

    const selectQuery = `SELECT msgStatus FROM tblMessages WHERE _id = ?`;
    const result = await db.execute(selectQuery, [_id]);

    if (result.rows.length > 0) {
      const existingStatus = result.rows.item(0).msgStatus;
      const existingIndex = statusArr.indexOf(existingStatus);
      const newIndex = statusArr.indexOf(msgStatus);

      if (newIndex > existingIndex) {
        let updateQuery = `UPDATE tblMessages SET msgStatus = ?`;
        const params = [msgStatus];

        if (image !== undefined) {
          updateQuery += `, image = ?`;
          params.push(image);
        }
        if (video !== undefined) {
          updateQuery += `, video = ?`;
          params.push(video);
        }
        if (file !== undefined) {
          updateQuery += `, file = ?`;
          params.push(file);
        }

        updateQuery += ` WHERE _id = ?`;
        params.push(_id);

        await db.execute(updateQuery, params);
      }
    }
  } catch (error) {
    console.log('Error in updateMediaMessage:', error);
    throw error;
  }
};

export const updateUploadProgress = async (db, _id, progress, total) => {
  try {
    let updateQuery = `UPDATE tblMessages SET`;
    const params = [];

    if (progress !== undefined) {
      updateQuery += ` progress = ?`;
      params.push(progress);
    }

    if (total !== undefined) {
      if (progress !== undefined) updateQuery += `,`;
      updateQuery += ` total = ?`;
      params.push(total);
    }

    updateQuery += ` WHERE _id = ?`;
    params.push(_id);

    await db.execute(updateQuery, params);
  } catch (error) {
    console.log('Error in updateUploadProgress:', error);
    throw error;
  }
};

export const updateMessageReaction = async (db, _id, reaction) => {
  try {
    const query = `UPDATE tblMessages SET reaction = ? WHERE _id = ?`;
    await db.execute(query, [reaction, _id]);
  } catch (error) {
    console.log('Error in updateMessageReaction:', error);
    throw error;
  }
};

export const updateAllMessagesStatus = async (
  db,
  roomId,
  receiverId,
  msgStatus,
) => {
  try {
    const query = `UPDATE tblMessages SET msgStatus = ? WHERE roomId = ? AND receiverId = ?`;
    await db.execute(query, [msgStatus, roomId, receiverId]);
  } catch (error) {
    console.log('Failed to update messages:', error);
    throw error;
  }
};

export const clearRoomChat = async (db, roomId) => {
  try {
    await db.execute(`DELETE FROM tblMessages WHERE roomId = ?`, [roomId]);
    console.log(`All messages deleted for roomId: ${roomId}`);
  } catch (error) {
    console.log('Error while deleting messages by roomId:', error);
    throw error;
  }
};

export const deleteMessages = async (db, messageIds) => {
  if (!messageIds.length) return;

  try {
    await db.transaction(async tx => {
      // Get current statuses
      const placeholders = messageIds.map(() => '?').join(', ');
      const selectQuery = `SELECT _id, isDeleted FROM tblMessages WHERE _id IN (${placeholders})`;
      const result = await db.execute(selectQuery, messageIds);

      const messages = result.rows?._array || [];
      const toSoftDelete = messages
        .filter(msg => msg.isDeleted === 0)
        .map(msg => msg._id);
      const toHardDelete = messages
        .filter(msg => msg.isDeleted === 1)
        .map(msg => msg._id);

      // Soft delete
      if (toSoftDelete.length) {
        const softPlaceholders = toSoftDelete.map(() => '?').join(', ');
        await db.execute(
          `UPDATE tblMessages SET isDeleted = 1, deletedAt = ? WHERE _id IN (${softPlaceholders})`,
          [new Date().toISOString(), ...toSoftDelete],
        );
      }

      // Hard delete
      if (toHardDelete.length) {
        const hardPlaceholders = toHardDelete.map(() => '?').join(', ');
        await db.execute(
          `DELETE FROM tblMessages WHERE _id IN (${hardPlaceholders})`,
          toHardDelete,
        );
      }
    });
  } catch (error) {
    console.log('Failed to delete messages:', error);
    throw error;
  }
};

export const flushDatabase = async db => {
  try {
    const result = await db.execute(
      `SELECT name FROM sqlite_master WHERE type='table' AND name NOT LIKE 'sqlite_%'`,
    );

    const tableNames = (result.rows?._array || []).map(row => row.name);

    await db.transaction(async tx => {
      for (const tableName of tableNames) {
        await db.execute(`DELETE FROM ${tableName}`);
      }
    });

    console.log('All tables have been flushed (data cleared).');
  } catch (error) {
    console.log('Error flushing database:', error);
    throw error;
  }
};

export const insertCall = async (db, callData) => {
  const query = `
    INSERT OR REPLACE INTO tblCalls 
    (_id, callType, friend_id, sender_name, senderId, senderAvatar, titra_no, type, callDuration)
    VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)
  `;

  try {
    await db.execute(query, [
      callData._id,
      callData.callType,
      callData.friend_id,
      callData.sender_name,
      callData.senderId,
      callData.senderAvatar,
      callData.titra_no,
      callData.type,
      callData.callDuration,
    ]);
  } catch (error) {
    console.error('Failed to insert call:', error);
    throw error;
  }
};

export const readCalls = async db => {
  try {
    const query = `SELECT * FROM tblCalls ORDER BY date DESC`;
    const result = await db.execute(query);
    return result.rows?._array || [];
  } catch (error) {
    console.error('Failed to read calls:', error);
    throw error;
  }
};

export const clearCallTable = async db => {
  try {
    await db.execute(`DELETE FROM tblCalls`);
    console.log('Call table cleaned');
  } catch (error) {
    console.log('Error clearing call table:', error);
    throw error;
  }
};

// Helper function for batch operations
export const executeInTransaction = async (db, operations) => {
  await db.transaction(async tx => {
    for (const operation of operations) {
      await db.execute(operation.query, operation.params || []);
    }
  });
};

export const updateImageMessage = async (db, message) => {
  try {
    const statusArr = ['uploading', 'pending', 'sent', 'delivered', 'seen'];
    const selectQuery = `SELECT msgStatus FROM tblMessages WHERE _id = ?`;
    const results = await db.executeSql(selectQuery, [message._id]);

    if (results[0].rows.length > 0) {
      const existingStatus = results[0].rows.item(0).msgStatus;

      const existingIndex = statusArr.indexOf(existingStatus);
      const newIndex = statusArr.indexOf(message.msgStatus);

      // Only update if the new status has a higher index (i.e., further along in the status flow)
      if (newIndex > existingIndex) {
        const updateQuery = `UPDATE tblMessages SET msgStatus = ?, image = ? WHERE _id = ?`;
        await db.executeSql(updateQuery, [
          message.msgStatus,
          message.image,
          message._id,
        ]);
      }
    }
  } catch (error) {
    console.log('Error in updateMessage:', error);
  }
};
export const updateVideoMessage = async (db, message) => {
  try {
    const statusArr = ['uploading', 'pending', 'sent', 'delivered', 'seen'];
    const selectQuery = `SELECT msgStatus FROM tblMessages WHERE _id = ?`;
    const results = await db.executeSql(selectQuery, [message._id]);

    if (results[0].rows.length > 0) {
      const existingStatus = results[0].rows.item(0).msgStatus;

      const existingIndex = statusArr.indexOf(existingStatus);
      const newIndex = statusArr.indexOf(message.msgStatus);

      // Only update if the new status has a higher index (i.e., further along in the status flow)
      if (newIndex > existingIndex) {
        const updateQuery = `UPDATE tblMessages SET msgStatus = ?, video = ? WHERE _id = ?`;
        await db.executeSql(updateQuery, [
          message.msgStatus,
          message.video,
          message._id,
        ]);
      }
    }
  } catch (error) {
    console.log('Error in updateMessage:', error);
  }
};
export const updateFileMessage = async (db, message) => {
  try {
    const statusArr = ['uploading', 'pending', 'sent', 'delivered', 'seen'];
    const selectQuery = `SELECT msgStatus FROM tblMessages WHERE _id = ?`;
    const results = await db.executeSql(selectQuery, [message._id]);

    if (results[0].rows.length > 0) {
      const existingStatus = results[0].rows.item(0).msgStatus;

      const existingIndex = statusArr.indexOf(existingStatus);
      const newIndex = statusArr.indexOf(message.msgStatus);

      // Only update if the new status has a higher index (i.e., further along in the status flow)
      if (newIndex > existingIndex) {
        const updateQuery = `UPDATE tblMessages SET msgStatus = ?, file = ? WHERE _id = ?`;
        await db.executeSql(updateQuery, [
          message.msgStatus,
          message.file,
          message._id,
        ]);
      }
    }
  } catch (error) {
    console.log('Error in updateMessage:', error);
  }
};

// Indexes for better performance
export const createIndexes = async db => {
  try {
    await db.execute(
      'CREATE INDEX IF NOT EXISTS idx_messages_roomid ON tblMessages(roomId)',
    );
    await db.execute(
      'CREATE INDEX IF NOT EXISTS idx_messages_status ON tblMessages(msgStatus)',
    );
    await db.execute(
      'CREATE INDEX IF NOT EXISTS idx_messages_created ON tblMessages(createdAt)',
    );
    await db.execute(
      'CREATE INDEX IF NOT EXISTS idx_calls_date ON tblCalls(date)',
    );
    console.log('Indexes created successfully');
  } catch (error) {
    console.log('Error creating indexes:', error);
  }
};
