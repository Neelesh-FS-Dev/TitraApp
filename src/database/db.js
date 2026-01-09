import { open, enableSimpleNullHandling } from 'react-native-nitro-sqlite';
enableSimpleNullHandling();

// Database instance
let dbInstance = null;

// Table schemas
const TABLE_SCHEMAS = {
  contacts: `
    CREATE TABLE IF NOT EXISTS tblContacts (
      firstName TEXT,
      lastName TEXT,
      phoneNumber TEXT PRIMARY KEY,
      image TEXT
    )
  `,
  room: `
    CREATE TABLE IF NOT EXISTS tblRoom (
      roomId TEXT PRIMARY KEY,
      my_Id TEXT,
      friend_id TEXT,
      my_name TEXT,
      friend_name TEXT,
      picture TEXT,
      titra_no TEXT
    )
  `,
  messages: `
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
      FOREIGN KEY (roomId) REFERENCES tblRoom(roomId) ON DELETE CASCADE
    )
  `,
  calls: `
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
  `,
};

// Indexes
const INDEXES = [
  'CREATE INDEX IF NOT EXISTS idx_messages_roomid ON tblMessages(roomId)',
  'CREATE INDEX IF NOT EXISTS idx_messages_status ON tblMessages(msgStatus)',
  'CREATE INDEX IF NOT EXISTS idx_messages_created ON tblMessages(createdAt)',
  'CREATE INDEX IF NOT EXISTS idx_calls_date ON tblCalls(date)',
];

// Required tables
const REQUIRED_TABLES = ['tblContacts', 'tblRoom', 'tblMessages', 'tblCalls'];

// Message status progression
const MESSAGE_STATUS = ['uploading', 'pending', 'sent', 'delivered', 'seen'];

// ============= DATABASE MANAGEMENT =============

export const getDB = () => {
  if (!dbInstance)
    throw new Error('Database not initialized. Call initDB() first.');
  return dbInstance;
};

export const initDB = async () => {
  if (dbInstance) return dbInstance;

  try {
    dbInstance = await open({ name: 'TitraApp.db', readOnly: false });
    await dbInstance.execute('PRAGMA foreign_keys = ON');

    const tablesExist = await checkIfTablesExist();
    if (!tablesExist) {
      await createTables();
      await createIndexes();
    } else {
      try {
        await createIndexes();
      } catch {
        /* Indexes may exist */
      }
    }

    await fixDatabaseForeignKeys();
    console.log('Database initialized. Tables exist:', tablesExist);
    return dbInstance;
  } catch (error) {
    console.error('Database initialization failed:', error);
    throw error;
  }
};

export const closeDB = async () => {
  if (dbInstance) {
    await dbInstance.close();
    dbInstance = null;
    console.log('Database closed');
  }
};

export const checkIfTablesExist = async () => {
  try {
    const result = await dbInstance.execute(
      `
      SELECT name FROM sqlite_master 
      WHERE type='table' AND name IN (${REQUIRED_TABLES.map(() => '?').join(
        ',',
      )})
    `,
      REQUIRED_TABLES,
    );

    const existingTables = result.rows?._array?.map(row => row.name) || [];
    const allTablesExist = REQUIRED_TABLES.every(table =>
      existingTables.includes(table),
    );

    console.log('Tables check:', { existingTables, allTablesExist });
    return allTablesExist;
  } catch (error) {
    console.error('Table check error:', error);
    return false;
  }
};

export const createTables = async () => {
  try {
    const db = getDB();
    for (const schema of Object.values(TABLE_SCHEMAS)) {
      await db.execute(schema);
    }
    console.log('Tables created/verified');
  } catch (error) {
    console.error('Table creation error:', error);
    throw error;
  }
};

export const createIndexes = async () => {
  try {
    const db = getDB();
    for (const index of INDEXES) {
      await db.execute(index);
    }
    console.log('Indexes created/verified');
  } catch (error) {
    console.log('Index creation error (may exist):', error.message);
  }
};

// ============= DATA OPERATIONS =============

// Contacts
export const insertContact = async contact => {
  const db = getDB();
  await db.execute(
    'INSERT INTO tblContacts (firstName, lastName, phoneNumber, image) VALUES (?, ?, ?, ?)',
    [
      contact.firstName,
      contact.lastName,
      contact.phoneNumber,
      contact.image ||
        'https://cdn-icons-png.flaticon.com/512/6858/6858504.png',
    ],
  );
};

export const updateContactPicture = async (phoneNumber, newPictureUrl) => {
  const db = getDB();
  try {
    await db.execute('UPDATE tblContacts SET image = ? WHERE phoneNumber = ?', [
      newPictureUrl,
      phoneNumber,
    ]);
  } catch (error) {
    console.log('Picture update error:', error);
  }
};

export const getAllContacts = async () => {
  const db = getDB();
  const result = await db.execute('SELECT * FROM tblContacts');
  return result.rows?._array || [];
};

// Rooms
export const createRoom = async room => {
  if (room.__isPreview) return; // 🔑 IMPORTANT

  const db = getDB();
  await db.execute(
    'INSERT INTO tblRoom (roomId, my_Id, friend_id, my_name, friend_name, picture, titra_no) VALUES (?, ?, ?, ?, ?, ?, ?)',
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

export const getAllRooms = async () => {
  const db = getDB();
  const result = await db.execute('SELECT * FROM tblRoom');
  return result.rows?._array || [];
};

// Messages
export const saveMessage = async message => {
  const db = getDB();
  const params = [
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

  await db.execute(
    `
    INSERT INTO tblMessages (
      _id, text, type, msgStatus, senderId, senderName, senderAvatar,
      receiverId, receiverName, receiverAvatar, receiverFCM, roomId,
      createdAt, reaction, isChild, replyMessage, fileName, image,
      video, location, contact, audio, file, total, progress
    ) VALUES (${params.map(() => '?').join(',')})
  `,
    params,
  );
};

export const saveMessages = async messages => {
  if (!messages.length) return;
  const db = getDB();

  await db.transaction(async tx => {
    for (const message of messages) {
      const params = [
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

      await tx.execute(
        `
        INSERT INTO tblMessages (
          _id, text, type, msgStatus, senderId, senderName, senderAvatar,
          receiverId, receiverName, receiverAvatar, receiverFCM, roomId,
          createdAt, reaction, isChild, replyMessage, fileName, image,
          video, location, contact, audio, file, total, progress
        ) VALUES (${params.map(() => '?').join(',')})
      `,
        params,
      );
    }
  });
};

export const readMessages = async (roomId = null) => {
  const db = getDB();
  try {
    const query = roomId
      ? 'SELECT * FROM tblMessages WHERE roomId = ? ORDER BY createdAt DESC'
      : 'SELECT * FROM tblMessages ORDER BY createdAt DESC';

    const result = roomId
      ? await db.execute(query, [roomId])
      : await db.execute(query);

    if (!result || !result.rows) {
      console.warn('No messages found or database error');
      return [];
    }

    const messages = result.rows._array || [];

    return messages.map(row => ({
      ...row,
      isDeleted: row.isDeleted === 1,
      isChild: row.isChild === 1,
    }));
  } catch (error) {
    console.error('Read messages error:', error);

    // Check if database needs to be reinitialized
    if (
      error.message.includes('std::runtime_error') ||
      error.message.includes('NitroSQLite')
    ) {
      console.log('Attempting to reinitialize database...');
      try {
        await initDB(); // Reinitialize database
      } catch (reinitError) {
        console.error('Failed to reinitialize database:', reinitError);
      }
    }

    return [];
  }
};

export const readAllPendingMessages = async () => {
  const db = getDB();
  const result = await db.execute(
    'SELECT * FROM tblMessages WHERE msgStatus = ? ORDER BY createdAt DESC',
    ['pending'],
  );

  const messages = result.rows?._array || [];
  return messages.map(row => ({
    ...row,
    isDeleted: row.isDeleted === 1,
    isChild: row.isChild === 1,
  }));
};

export const updateMessage = async message => {
  const db = getDB();
  const { _id, msgStatus, ...otherUpdates } = message;

  if (msgStatus) {
    const currentStatus = await getMessageStatus(_id);
    const currentIndex = MESSAGE_STATUS.indexOf(currentStatus);
    const newIndex = MESSAGE_STATUS.indexOf(msgStatus);

    if (newIndex <= currentIndex) return; // Don't downgrade status
  }

  const updates = [];
  const params = [];

  if (msgStatus) {
    updates.push('msgStatus = ?');
    params.push(msgStatus);
  }

  ['image', 'video', 'file', 'reaction', 'progress', 'total'].forEach(field => {
    if (otherUpdates[field] !== undefined) {
      updates.push(`${field} = ?`);
      params.push(otherUpdates[field]);
    }
  });

  if (updates.length === 0) return;

  params.push(_id);
  await db.execute(
    `UPDATE tblMessages SET ${updates.join(', ')} WHERE _id = ?`,
    params,
  );
};

export const updateMessageStatus = async (_id, msgStatus) => {
  const currentStatus = await getMessageStatus(_id);
  const currentIndex = MESSAGE_STATUS.indexOf(currentStatus);
  const newIndex = MESSAGE_STATUS.indexOf(msgStatus);

  if (newIndex > currentIndex) {
    const db = getDB();
    await db.execute('UPDATE tblMessages SET msgStatus = ? WHERE _id = ?', [
      msgStatus,
      _id,
    ]);
  }
};

export const updateUploadProgress = async (_id, progress, total) => {
  const db = getDB();
  const updates = [];
  const params = [];

  if (progress !== undefined) {
    updates.push('progress = ?');
    params.push(progress);
  }

  if (total !== undefined) {
    updates.push('total = ?');
    params.push(total);
  }

  if (updates.length === 0) return;

  params.push(_id);
  await db.execute(
    `UPDATE tblMessages SET ${updates.join(', ')} WHERE _id = ?`,
    params,
  );
};

export const updateMessageReaction = async (_id, reaction) => {
  const db = getDB();
  await db.execute('UPDATE tblMessages SET reaction = ? WHERE _id = ?', [
    reaction,
    _id,
  ]);
};

export const updateAllMessagesStatus = async params => {
  const { roomId, receiverId, msgStatus } =
    typeof params === 'object'
      ? params
      : { roomId: params[0], receiverId: params[1], msgStatus: params[2] };

  if (!roomId || !receiverId || !msgStatus) {
    console.error('Invalid parameters for updateAllMessagesStatus');
    return;
  }

  const db = getDB();
  try {
    await db.execute(
      'UPDATE tblMessages SET msgStatus = ? WHERE roomId = ? AND receiverId = ? AND msgStatus != ?',
      [msgStatus, roomId, receiverId, msgStatus],
    );
    console.log(`Messages updated: room=${roomId}, status=${msgStatus}`);
  } catch (error) {
    console.error('Status update error:', error);
  }
};

export const markMessagesAsSeen = async (roomId, receiverId) => {
  return updateAllMessagesStatus({ roomId, receiverId, msgStatus: 'seen' });
};

export const clearRoomChat = async roomId => {
  const db = getDB();
  await db.execute('DELETE FROM tblMessages WHERE roomId = ?', [roomId]);
  console.log(`Cleared chat for room: ${roomId}`);
};

export const deleteMessages = async messageIds => {
  if (!messageIds.length) return;
  const db = getDB();

  await db.transaction(async tx => {
    // Soft delete
    const softDeleteIds = messageIds; // Simplified - you may want to check isDeleted status
    if (softDeleteIds.length) {
      const placeholders = softDeleteIds.map(() => '?').join(', ');
      await tx.execute(
        `UPDATE tblMessages SET isDeleted = 1, deletedAt = ? WHERE _id IN (${placeholders})`,
        [new Date().toISOString(), ...softDeleteIds],
      );
    }
  });
};

// Calls
export const insertCall = async callData => {
  const db = getDB();
  await db.execute(
    `
    INSERT OR REPLACE INTO tblCalls 
    (_id, callType, friend_id, sender_name, senderId, senderAvatar, titra_no, type, callDuration)
    VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)
  `,
    [
      callData._id,
      callData.callType,
      callData.friend_id,
      callData.sender_name,
      callData.senderId,
      callData.senderAvatar,
      callData.titra_no,
      callData.type,
      callData.callDuration,
    ],
  );
};

export const readCalls = async () => {
  const db = getDB();
  const result = await db.execute('SELECT * FROM tblCalls ORDER BY date DESC');
  return result.rows?._array || [];
};

export const clearCallTable = async () => {
  const db = getDB();
  await db.execute('DELETE FROM tblCalls');
  console.log('Calls table cleared');
};

// ============= DATABASE MAINTENANCE =============

export const fixDatabaseForeignKeys = async () => {
  const db = getDB();
  try {
    await db.execute('PRAGMA foreign_keys = OFF');

    // Fix orphaned messages
    const orphanedResult = await db.execute(`
      SELECT DISTINCT m.roomId 
      FROM tblMessages m
      LEFT JOIN tblRoom r ON m.roomId = r.roomId
      WHERE r.roomId IS NULL
    `);

    const missingRooms = orphanedResult.rows?._array || [];
    for (const room of missingRooms) {
      try {
        await db.execute('DELETE FROM tblMessages WHERE roomId = ?', [
          room.roomId,
          'unknown',
          'unknown',
          'Unknown',
          'Unknown',
          '',
          `placeholder_${Date.now()}`,
        ]);
      } catch (error) {
        console.warn('Placeholder room creation failed:', error.message);
      }
    }

    await db.execute('PRAGMA foreign_keys = ON');
    console.log('Foreign keys fixed');
  } catch (error) {
    console.error('Foreign key fix error:', error);
    try {
      await db.execute('PRAGMA foreign_keys = ON');
    } catch {}
  }
};

export const checkDatabaseIntegrity = async () => {
  const db = getDB();
  try {
    await db.execute('PRAGMA foreign_keys = ON');

    const integrity = await db.execute('PRAGMA integrity_check');
    const result = integrity.rows.item(0);

    if (result?.integrity_check !== 'ok') {
      console.warn('Integrity issues:', result);
      return false;
    }

    // Simple checks
    const messages = await db.execute(
      'SELECT COUNT(*) as count FROM tblMessages',
    );
    const rooms = await db.execute('SELECT COUNT(*) as count FROM tblRoom');

    console.log(
      `Integrity OK: ${messages.rows.item(0).count} messages, ${
        rooms.rows.item(0).count
      } rooms`,
    );
    return true;
  } catch (error) {
    console.error('Integrity check error:', error);
    return false;
  }
};
export const createRoomIfNotExists = async (roomId, msg) => {
  const db = getDB();

  const res = await db.execute('SELECT roomId FROM tblRoom WHERE roomId = ?', [
    roomId,
  ]);

  if (res.rows.length === 0) {
    await createRoom({
      roomId,
      my_Id: msg.receiverId,
      friend_id: msg.senderId,
      my_name: 'Unknown',
      friend_name: 'Unknown',
      picture: msg.senderAvatar || '',
      titra_no: `auto_${Date.now()}`,
    });
  }
};

export const flushDatabase = async () => {
  const db = getDB();
  try {
    const result = await db.execute(
      "SELECT name FROM sqlite_master WHERE type='table' AND name NOT LIKE 'sqlite_%'",
    );

    const tables = result.rows?._array?.map(row => row.name) || [];

    await db.transaction(async tx => {
      for (const table of tables) {
        await tx.execute(`DELETE FROM ${table}`);
      }
    });

    console.log(`Flushed ${tables.length} tables`);
  } catch (error) {
    console.error('Flush error:', error);
    throw error;
  }
};

export const executeInTransaction = async operations => {
  const db = getDB();
  await db.transaction(async tx => {
    for (const op of operations) {
      await tx.execute(op.query, op.params || []);
    }
  });
};

// ============= HELPER FUNCTIONS =============

const getMessageStatus = async _id => {
  const db = getDB();
  const result = await db.execute(
    'SELECT msgStatus FROM tblMessages WHERE _id = ?',
    [_id],
  );
  return result.rows.length > 0 ? result.rows.item(0).msgStatus : null;
};

// Legacy compatibility
export const updateAllMessagesStatusOld = async (
  roomId,
  receiverId,
  msgStatus,
) => {
  return updateAllMessagesStatus({ roomId, receiverId, msgStatus });
};
