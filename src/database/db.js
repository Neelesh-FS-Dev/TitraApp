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
    try {
      dbInstance = await open({
        name: 'TitraApp.db',
        readOnly: false,
      });

      // Check if tables exist before creating
      const tablesExist = await checkIfTablesExist(dbInstance);

      if (!tablesExist) {
        // Only create tables if they don't exist
        await createTables(dbInstance);
        await createIndexes(dbInstance);
      } else {
        // Tables already exist, just create indexes if needed
        try {
          await createIndexes(dbInstance);
        } catch (indexError) {
          console.log('Indexes may already exist, continuing...');
        }
      }

      // Check and fix any foreign key issues without dropping data
      await fixDatabaseForeignKeys(dbInstance);

      console.log(
        'Database initialized successfully. Tables exist:',
        tablesExist,
      );
    } catch (error) {
      console.error('Failed to initialize database:', error);
      throw error;
    }
  }
  return dbInstance;
};

// Helper function to check if tables exist
export const checkIfTablesExist = async db => {
  try {
    const result = await db.execute(`
      SELECT name FROM sqlite_master 
      WHERE type='table' AND name IN ('tblContacts', 'tblRoom', 'tblMessages', 'tblCalls')
    `);

    const existingTables = result.rows?._array?.map(row => row.name) || [];
    const requiredTables = [
      'tblContacts',
      'tblRoom',
      'tblMessages',
      'tblCalls',
    ];

    // Check if all required tables exist
    const allTablesExist = requiredTables.every(table =>
      existingTables.includes(table),
    );

    console.log('Existing tables:', existingTables);
    console.log('All tables exist:', allTablesExist);

    return allTablesExist;
  } catch (error) {
    console.error('Error checking tables:', error);
    return false;
  }
};

// Update createTables to NOT drop tables if they exist
export const createTables = async db => {
  try {
    // Enable foreign keys
    await db.execute('PRAGMA foreign_keys = ON');

    // Use CREATE TABLE IF NOT EXISTS (don't drop existing tables)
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
        roomId TEXT PRIMARY KEY,
        my_Id TEXT,
        friend_id TEXT,
        my_name TEXT,
        friend_name TEXT,
        picture TEXT,
        titra_no TEXT UNIQUE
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
        FOREIGN KEY (roomId) REFERENCES tblRoom(roomId) ON DELETE CASCADE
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

    console.log('Tables checked/created successfully');
  } catch (error) {
    console.log('Error while creating tables', error);
    throw error;
  }
};

export const closeDB = async () => {
  if (dbInstance) {
    await dbInstance.close();
    dbInstance = null;
    console.log('Database connection closed');
  }
};

// export const createTables = async db => {
//   try {
//     // Drop and recreate tables to fix foreign key issues
//     await db.execute('DROP TABLE IF EXISTS tblMessages');
//     await db.execute('DROP TABLE IF EXISTS tblRoom');
//     await db.execute('DROP TABLE IF EXISTS tblContacts');
//     await db.execute('DROP TABLE IF EXISTS tblCalls');

//     await db.execute(`
//       CREATE TABLE IF NOT EXISTS tblContacts (
//         firstName TEXT,
//         lastName TEXT,
//         phoneNumber TEXT PRIMARY KEY,
//         image TEXT
//       )
//     `);

//     await db.execute(`
//       CREATE TABLE IF NOT EXISTS tblRoom (
//         roomId TEXT PRIMARY KEY,  -- Added PRIMARY KEY
//         my_Id TEXT,
//         friend_id TEXT,
//         my_name TEXT,
//         friend_name TEXT,
//         picture TEXT,
//         titra_no TEXT UNIQUE  -- Changed from PRIMARY KEY to UNIQUE
//       )
//     `);

//     await db.execute(`
//       CREATE TABLE IF NOT EXISTS tblMessages (
//         _id TEXT PRIMARY KEY,
//         text TEXT,
//         type TEXT,
//         msgStatus TEXT,
//         senderId TEXT,
//         senderName TEXT,
//         senderAvatar TEXT,
//         receiverId TEXT,
//         receiverName TEXT,
//         receiverAvatar TEXT,
//         receiverFCM TEXT,
//         roomId TEXT,
//         createdAt TEXT,
//         reaction TEXT,
//         deletedAt TEXT DEFAULT '',
//         isDeleted INTEGER DEFAULT 0,
//         isChild INTEGER DEFAULT 0,
//         replyMessage TEXT DEFAULT '',
//         fileName TEXT DEFAULT '',
//         image TEXT DEFAULT '',
//         video TEXT DEFAULT '',
//         location TEXT DEFAULT '',
//         contact TEXT DEFAULT '',
//         audio TEXT DEFAULT '',
//         file TEXT DEFAULT '',
//         total TEXT DEFAULT '',
//         progress TEXT DEFAULT '',
//         FOREIGN KEY (roomId) REFERENCES tblRoom(roomId) ON DELETE CASCADE
//       )
//     `);

//     await db.execute(`
//       CREATE TABLE IF NOT EXISTS tblCalls (
//         _id TEXT PRIMARY KEY,
//         callType TEXT,
//         date TEXT DEFAULT (datetime('now', 'localtime')),
//         friend_id TEXT,
//         sender_name TEXT,
//         senderId TEXT,
//         senderAvatar TEXT,
//         titra_no TEXT,
//         type TEXT,
//         callDuration TEXT
//       )
//     `);

//     console.log('Tables created successfully with proper foreign keys');
//   } catch (error) {
//     console.log('Error while creating tables', error);
//     throw error;
//   }
// };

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
        const query = `
          INSERT INTO tblMessages (
            _id, text, type, msgStatus, senderId, senderName, senderAvatar,
            receiverId, receiverName, receiverAvatar, receiverFCM, roomId,
            createdAt, reaction, isChild, replyMessage, fileName, image,
            video, location, contact, audio, file, total, progress
          ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
        `;
        await tx.execute(query, [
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
      }
    });
  } catch (error) {
    console.log('Error while batch inserting messages', error);
    throw error;
  }
};

// export const readMessages = async (db, roomId) => {
//   const query = roomId
//     ? `SELECT * FROM tblMessages WHERE roomId = ? ORDER BY createdAt DESC`
//     : `SELECT * FROM tblMessages ORDER BY createdAt DESC`;

//   const result = await db.execute(query, roomId ? [roomId] : []);
//   const messages = result.rows?._array || [];

//   return messages.map(row => ({
//     _id: row._id,
//     text: row.text,
//     type: row.type,
//     msgStatus: row.msgStatus,
//     createdAt: row.createdAt,
//     deletedAt: row.deletedAt,
//     senderId: row.senderId,
//     senderNumber: row.senderNumber,
//     senderName: row.senderName,
//     senderAvatar: row.senderAvatar,
//     receiverId: row.receiverId,
//     receiverName: row.receiverName,
//     receiverAvatar: row.receiverAvatar,
//     receiverFCM: row.receiverFCM,
//     roomId: row.roomId,
//     isDeleted: row.isDeleted === 1,
//     reaction: row.reaction,
//     isChild: row.isChild === 1,
//     replyMessage: row.replyMessage,
//     fileName: row.fileName,
//     image: row.image,
//     video: row.video,
//     location: row.location,
//     contact: row.contact,
//     audio: row.audio,
//     file: row.file,
//     total: row.total,
//     progress: row.progress,
//   }));
// };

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

// Unified message update function with status progression check
export const updateMessage = async (db, message) => {
  try {
    const { _id, msgStatus, ...otherUpdates } = message;
    const statusArr = ['uploading', 'pending', 'sent', 'delivered', 'seen'];

    // Check current status if we're updating msgStatus
    let shouldUpdateStatus = true;
    if (msgStatus) {
      const selectResult = await db.execute(
        'SELECT msgStatus FROM tblMessages WHERE _id = ?',
        [_id],
      );

      if (selectResult.rows.length > 0) {
        const currentStatus = selectResult.rows.item(0).msgStatus;
        const currentIndex = statusArr.indexOf(currentStatus);
        const newIndex = statusArr.indexOf(msgStatus);

        // Only update if status is progressing forward
        shouldUpdateStatus = newIndex > currentIndex;
      }
    }

    // Build dynamic update query
    let updateQuery = 'UPDATE tblMessages SET ';
    const params = [];
    const setClauses = [];

    // Add status update if allowed
    if (msgStatus && shouldUpdateStatus) {
      setClauses.push('msgStatus = ?');
      params.push(msgStatus);
    }

    // Add other fields
    const fields = ['image', 'video', 'file', 'reaction', 'progress', 'total'];
    fields.forEach(field => {
      if (otherUpdates[field] !== undefined) {
        setClauses.push(`${field} = ?`);
        params.push(otherUpdates[field]);
      }
    });

    // If nothing to update, return early
    if (setClauses.length === 0) {
      return;
    }

    updateQuery += setClauses.join(', ') + ' WHERE _id = ?';
    params.push(_id);

    await db.execute(updateQuery, params);
  } catch (error) {
    console.log('Error in updateMessage:', error);
    throw error;
  }
};

// Helper function for simple status updates
export const updateMessageStatus = async (db, _id, msgStatus) => {
  try {
    const statusArr = ['uploading', 'pending', 'sent', 'delivered', 'seen'];

    // Check current status
    const selectResult = await db.execute(
      'SELECT msgStatus FROM tblMessages WHERE _id = ?',
      [_id],
    );

    if (selectResult.rows.length > 0) {
      const currentStatus = selectResult.rows.item(0).msgStatus;
      const currentIndex = statusArr.indexOf(currentStatus);
      const newIndex = statusArr.indexOf(msgStatus);

      // Only update if status is progressing forward
      if (newIndex > currentIndex) {
        await db.execute('UPDATE tblMessages SET msgStatus = ? WHERE _id = ?', [
          msgStatus,
          _id,
        ]);
      }
    }
  } catch (error) {
    console.log('Error in updateMessageStatus:', error);
    throw error;
  }
};

// Simple progress update without status progression check
export const updateUploadProgress = async (db, _id, progress, total) => {
  try {
    let updateQuery = 'UPDATE tblMessages SET';
    const params = [];

    if (progress !== undefined) {
      updateQuery += ' progress = ?';
      params.push(progress);
    }

    if (total !== undefined) {
      if (progress !== undefined) updateQuery += ',';
      updateQuery += ' total = ?';
      params.push(total);
    }

    updateQuery += ' WHERE _id = ?';
    params.push(_id);

    await db.execute(updateQuery, params);
  } catch (error) {
    console.log('Error in updateUploadProgress:', error);
    throw error;
  }
};

export const updateMessageReaction = async (db, _id, reaction) => {
  try {
    await db.execute('UPDATE tblMessages SET reaction = ? WHERE _id = ?', [
      reaction,
      _id,
    ]);
  } catch (error) {
    console.log('Error in updateMessageReaction:', error);
    throw error;
  }
};
export const fixDatabaseForeignKeys = async db => {
  try {
    console.log('Fixing database foreign key issues...');

    // Temporarily disable foreign keys
    await db.execute('PRAGMA foreign_keys = OFF');

    // Add missing rooms for orphaned messages
    const orphanedRooms = await db.execute(`
      SELECT DISTINCT m.roomId 
      FROM tblMessages m
      LEFT JOIN tblRoom r ON m.roomId = r.roomId
      WHERE r.roomId IS NULL
    `);

    const missingRooms = orphanedRooms.rows?._array || [];

    if (missingRooms.length > 0) {
      console.log(
        `Found ${missingRooms.length} missing rooms, creating placeholder entries...`,
      );

      for (const room of missingRooms) {
        try {
          await db.execute(
            `
            INSERT OR IGNORE INTO tblRoom 
            (roomId, my_Id, friend_id, my_name, friend_name, picture, titra_no)
            VALUES (?, ?, ?, ?, ?, ?, ?)
          `,
            [
              room.roomId,
              'unknown',
              'unknown',
              'Unknown User',
              'Unknown Friend',
              '',
              `placeholder_${Date.now()}`,
            ],
          );
          console.log(`Created placeholder room: ${room.roomId}`);
        } catch (insertError) {
          console.warn(
            `Failed to create placeholder room ${room.roomId}:`,
            insertError.message,
          );
        }
      }
    }

    // Re-enable foreign keys
    await db.execute('PRAGMA foreign_keys = ON');

    console.log('Database foreign keys fixed');
    return true;
  } catch (error) {
    console.error('Error fixing foreign keys:', error);
    // Always re-enable foreign keys on error
    try {
      await db.execute('PRAGMA foreign_keys = ON');
    } catch {}
    return false;
  }
};
export const updateAllMessagesStatus = async (db, ...params) => {
  try {
    // Handle both parameter styles
    let roomId, receiverId, msgStatus;

    if (params.length === 1 && typeof params[0] === 'object') {
      // Object parameter style: { roomId, receiverId, msgStatus }
      roomId = params[0].roomId;
      receiverId = params[0].receiverId;
      msgStatus = params[0].msgStatus;
    } else if (params.length >= 3) {
      // Separate parameter style
      roomId = params[0];
      receiverId = params[1];
      msgStatus = params[2];
    } else {
      console.error('Invalid parameters for updateAllMessagesStatus:', params);
      return;
    }

    // Validate parameters
    if (!roomId || typeof roomId !== 'string') {
      console.error('Invalid roomId:', roomId);
      return;
    }

    if (!receiverId || typeof receiverId !== 'string') {
      console.error('Invalid receiverId:', receiverId);
      return;
    }

    if (!msgStatus || typeof msgStatus !== 'string') {
      console.error('Invalid msgStatus:', msgStatus);
      return;
    }

    console.log(
      `Updating messages status: roomId=${roomId}, receiverId=${receiverId}, status=${msgStatus}`,
    );

    // Use transaction for atomic operation
    await db.transaction(async tx => {
      // First check if the room exists
      const roomCheck = await tx.execute(
        'SELECT roomId FROM tblRoom WHERE roomId = ?',
        [roomId],
      );

      if (roomCheck.rows.length === 0) {
        console.warn(`Room ${roomId} does not exist, skipping status update`);
        return;
      }

      // Get messages that need updating (exclude already in target status)
      const messagesToUpdate = await tx.execute(
        `SELECT _id FROM tblMessages 
         WHERE roomId = ? AND receiverId = ? AND msgStatus != ?`,
        [roomId, receiverId, msgStatus],
      );

      const messageIds = messagesToUpdate.rows?._array?.map(m => m._id) || [];

      if (messageIds.length === 0) {
        console.log('No messages need updating');
        return;
      }

      console.log(`Found ${messageIds.length} messages to update`);

      // Update each message individually in a loop (safer for constraints)
      for (const messageId of messageIds) {
        try {
          await tx.execute(
            'UPDATE tblMessages SET msgStatus = ? WHERE _id = ?',
            [msgStatus, messageId],
          );
        } catch (messageError) {
          console.warn(
            `Failed to update message ${messageId}:`,
            messageError.message,
          );
          // Continue with other messages
        }
      }

      console.log(
        `Processed ${messageIds.length} messages to status: ${msgStatus}`,
      );
    });
  } catch (error) {
    console.error('Failed to update messages:', error);
    // Don't throw - just log the error
    if (
      error.message.includes('constraint') ||
      error.message.includes('foreign key')
    ) {
      console.warn(
        'Foreign key constraint error. Some messages may reference non-existent rooms.',
      );
    }
  }
};
// Keep backward compatibility
export const updateAllMessagesStatusOld = async (
  db,
  roomId,
  receiverId,
  msgStatus,
) => {
  return updateAllMessagesStatus(db, { roomId, receiverId, msgStatus });
};

// Helper function for marking as seen
export const markMessagesAsSeen = async (db, roomId, receiverId) => {
  return updateAllMessagesStatus(db, {
    roomId,
    receiverId,
    msgStatus: 'seen',
  });
};

// Also fix the readMessages function to handle missing rooms gracefully
// In your database file, update readMessages function:

export const readMessages = async (db, roomId) => {
  try {
    console.log('readMessages called with roomId:', roomId);

    const query = roomId
      ? `SELECT * FROM tblMessages WHERE roomId = ? ORDER BY createdAt DESC`
      : `SELECT * FROM tblMessages ORDER BY createdAt DESC`;

    console.log('Executing query:', query);

    const result = await db.execute(query, roomId ? [roomId] : []);
    const messages = result.rows?._array || [];

    console.log(`Found ${messages.length} messages in database`);

    if (messages.length > 0) {
      console.log('First message:', {
        _id: messages[0]._id,
        text: messages[0].text,
        roomId: messages[0].roomId,
        createdAt: messages[0].createdAt,
      });
    }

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
    console.error('Error reading messages:', error);
    console.error('Error details:', {
      message: error.message,
      stack: error.stack,
      roomId: roomId,
    });
    return [];
  }
};

// Add a function to check and fix database integrity
export const checkDatabaseIntegrity = async db => {
  try {
    // First, enable foreign key constraints
    await db.execute('PRAGMA foreign_keys = ON');

    // Check if foreign keys are enabled
    const fkCheck = await db.execute('PRAGMA foreign_keys');
    console.log(
      'Foreign keys enabled:',
      fkCheck.rows.item(0).foreign_keys === 1,
    );

    // Check integrity in a safer way
    const integrityCheck = await db.execute('PRAGMA integrity_check');
    const integrityResult = integrityCheck.rows.item(0);

    if (integrityResult && integrityResult.integrity_check !== 'ok') {
      console.warn('Database integrity issues:', integrityResult);
      return false;
    }

    // Check for orphaned messages (alternative method)
    const orphanedMessages = await db.execute(`
      SELECT m._id, m.roomId, m.text 
      FROM tblMessages m 
      LEFT JOIN tblRoom r ON m.roomId = r.roomId 
      WHERE r.roomId IS NULL
    `);

    const orphans = orphanedMessages.rows?._array || [];
    if (orphans.length > 0) {
      console.warn(`Found ${orphans.length} orphaned messages`);

      // Create a temporary table to handle deletion safely
      await db.execute(`
        CREATE TEMPORARY TABLE IF NOT EXISTS temp_orphaned_messages AS
        SELECT _id FROM tblMessages m
        LEFT JOIN tblRoom r ON m.roomId = r.roomId
        WHERE r.roomId IS NULL
      `);

      const deleteOrphans = await db.execute(`
        DELETE FROM tblMessages 
        WHERE _id IN (SELECT _id FROM temp_orphaned_messages)
      `);

      console.log(`Deleted ${deleteOrphans.rowsAffected} orphaned messages`);

      await db.execute('DROP TABLE IF EXISTS temp_orphaned_messages');
    }

    console.log('Database integrity check passed');
    return true;
  } catch (error) {
    console.error('Error checking database integrity:', error);

    // Try a simpler approach if the complex one fails
    try {
      // Just count messages and rooms to verify basic structure
      const messagesCount = await db.execute(
        'SELECT COUNT(*) as count FROM tblMessages',
      );
      const roomsCount = await db.execute(
        'SELECT COUNT(*) as count FROM tblRoom',
      );

      console.log(
        `Database has ${messagesCount.rows.item(0).count} messages and ${
          roomsCount.rows.item(0).count
        } rooms`,
      );
      return true;
    } catch (simpleError) {
      console.error('Simple check also failed:', simpleError);
      return false;
    }
  }
};

// Update initDB to check integrity

export const clearRoomChat = async (db, roomId) => {
  try {
    await db.execute('DELETE FROM tblMessages WHERE roomId = ?', [roomId]);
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
        await tx.execute(
          `UPDATE tblMessages SET isDeleted = 1, deletedAt = ? WHERE _id IN (${softPlaceholders})`,
          [new Date().toISOString(), ...toSoftDelete],
        );
      }

      // Hard delete
      if (toHardDelete.length) {
        const hardPlaceholders = toHardDelete.map(() => '?').join(', ');
        await tx.execute(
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
        await tx.execute(`DELETE FROM ${tableName}`);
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

// Helper function for batch operations (if needed)
export const executeInTransaction = async (db, operations) => {
  await db.transaction(async tx => {
    for (const operation of operations) {
      await tx.execute(operation.query, operation.params || []);
    }
  });
};
