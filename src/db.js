import Database from 'better-sqlite3';
import { homedir } from 'os';
import { join } from 'path';
import { existsSync } from 'fs';

// Apple's CoreData epoch starts at 2001-01-01 00:00:00 UTC
const APPLE_EPOCH_OFFSET = 978307200;

const DB_PATH = join(homedir(), 'Library', 'Messages', 'chat.db');

let db = null;

// Check if we have access to the Messages database
export function checkDatabaseAccess() {
  // First check if the file exists
  if (!existsSync(DB_PATH)) {
    return {
      success: false,
      error: 'no_messages_db',
      message: 'Messages database not found. Make sure you have used the Messages app at least once.'
    };
  }

  // Try to open the database
  try {
    const testDb = new Database(DB_PATH, { readonly: true });
    testDb.close();
    return { success: true };
  } catch (err) {
    if (err.code === 'SQLITE_CANTOPEN' || err.message.includes('unable to open')) {
      return {
        success: false,
        error: 'no_permission',
        message: 'Full Disk Access required'
      };
    }
    return {
      success: false,
      error: 'unknown',
      message: err.message
    };
  }
}

export function getDatabase() {
  if (!db) {
    try {
      db = new Database(DB_PATH, { readonly: true });
    } catch (err) {
      if (err.code === 'SQLITE_CANTOPEN') {
        throw new Error(
          'Cannot open Messages database. Grant Full Disk Access to your terminal app:\n' +
          'System Settings > Privacy & Security > Full Disk Access'
        );
      }
      throw err;
    }
  }
  return db;
}

// Refresh database to see changes from Messages app
export function refreshDatabase() {
  if (db) {
    db.close();
    db = null;
  }
  return getDatabase();
}

// Convert Apple timestamp to JavaScript Date
export function appleTimestampToDate(timestamp) {
  if (!timestamp) return null;
  // Timestamps can be in nanoseconds (after iOS 11) or seconds
  const seconds = timestamp > 1e12 ? timestamp / 1e9 : timestamp;
  return new Date((seconds + APPLE_EPOCH_OFFSET) * 1000);
}

// Extract text from attributedBody blob (newer macOS stores text here instead of text field)
function extractTextFromAttributedBody(blob) {
  if (!blob) return null;
  try {
    // Use latin1 encoding to preserve byte values
    const str = blob.toString('latin1');

    // Method 1: Find text after NSString marker - it's usually the message content
    const nsStringIndex = str.indexOf('NSString');
    if (nsStringIndex !== -1) {
      const afterMarker = str.slice(nsStringIndex + 8);
      // Look for a substantial text segment (the actual message)
      const matches = afterMarker.match(/[A-Za-z0-9\s.,!?'"@#$%^&*()_+=\-\[\]{}|\\:;<>\/~`]{3,}/g);
      if (matches && matches.length > 0) {
        // Find the longest match that looks like actual content (not metadata)
        const textMatch = matches.find(m =>
          m.length > 2 &&
          !m.includes('NSDictionary') &&
          !m.includes('NSNumber') &&
          !m.includes('NSObject') &&
          !m.includes('AttributeName')
        );
        if (textMatch) {
          // Clean up: remove leading +- or similar artifacts
          return textMatch.replace(/^[+\-*/=]+/, '').trim();
        }
      }
    }

    // Method 2: Fallback - look for quoted strings which often contain the message
    const quotedMatch = str.match(/"([^"]{2,})"/);
    if (quotedMatch && quotedMatch[1]) {
      return quotedMatch[1].trim();
    }

    return null;
  } catch {
    return null;
  }
}

// Get message text, falling back to attributedBody if text is null
function getMessageText(row) {
  if (row.text && row.text.trim()) {
    return row.text;
  }
  return extractTextFromAttributedBody(row.attributedBody);
}

// Get list of recent conversations
export function getConversations(limit = 20) {
  const db = getDatabase();

  const query = `
    SELECT
      c.ROWID as chat_id,
      c.chat_identifier,
      c.display_name,
      c.service_name,
      c.group_id,
      (SELECT COUNT(*) FROM chat_handle_join WHERE chat_id = c.ROWID) as participant_count,
      h.id as contact_id,
      m.text as last_message,
      m.attributedBody,
      m.date as last_date,
      m.is_from_me
    FROM chat c
    LEFT JOIN chat_handle_join chj ON c.ROWID = chj.chat_id
    LEFT JOIN handle h ON chj.handle_id = h.ROWID
    LEFT JOIN message m ON m.ROWID = (
      SELECT MAX(cm.message_id)
      FROM chat_message_join cm
      WHERE cm.chat_id = c.ROWID
    )
    GROUP BY c.ROWID
    ORDER BY m.date DESC
    LIMIT ?
  `;

  const rows = db.prepare(query).all(limit);

  return rows.map(row => {
    const isGroup = row.participant_count > 1 || row.chat_identifier?.startsWith('chat');
    return {
      chatId: row.chat_id,
      identifier: row.chat_identifier,
      displayName: row.display_name || row.contact_id || row.chat_identifier,
      contactId: row.contact_id,
      service: row.service_name,
      isGroup,
      participantCount: row.participant_count,
      lastMessage: getMessageText({ text: row.last_message, attributedBody: row.attributedBody }),
      lastDate: appleTimestampToDate(row.last_date),
      isFromMe: Boolean(row.is_from_me)
    };
  });
}

// Find chat by contact (phone number, email, or chat identifier)
export function findChat(contact) {
  const db = getDatabase();

  // Normalize phone number (remove spaces, dashes, etc.)
  const normalized = contact.replace(/[\s\-\(\)]/g, '');

  const query = `
    SELECT DISTINCT
      c.ROWID as chat_id,
      c.chat_identifier,
      c.display_name,
      c.service_name,
      (SELECT COUNT(*) FROM chat_handle_join WHERE chat_id = c.ROWID) as participant_count,
      h.id as contact_id
    FROM chat c
    LEFT JOIN chat_handle_join chj ON c.ROWID = chj.chat_id
    LEFT JOIN handle h ON chj.handle_id = h.ROWID
    WHERE h.id LIKE ? OR c.chat_identifier LIKE ? OR c.display_name LIKE ?
    LIMIT 1
  `;

  const row = db.prepare(query).get(`%${normalized}%`, `%${normalized}%`, `%${contact}%`);
  if (!row) return null;

  const isGroup = row.participant_count > 1 || row.chat_identifier?.startsWith('chat');
  return {
    chatId: row.chat_id,
    identifier: row.chat_identifier,
    displayName: row.display_name,
    contactId: row.contact_id,
    service: row.service_name,
    isGroup,
    participantCount: row.participant_count
  };
}

// Get messages from a conversation by chat ID (preferred) or contact string
export function getMessages(contactOrChatId, limit = 50, chatIdDirect = null) {
  const db = getDatabase();

  // If chatIdDirect is provided, use it directly (for group chats)
  let chatId = chatIdDirect;
  let fallbackSender = 'Unknown';

  if (!chatId) {
    // Try to find chat by contact string
    const chat = findChat(contactOrChatId);
    if (!chat) {
      return [];
    }
    chatId = chat.chatId;
    fallbackSender = chat.contactId || 'Unknown';
  }

  const query = `
    SELECT
      m.ROWID as id,
      m.text,
      m.attributedBody,
      m.date,
      m.is_from_me,
      m.service,
      h.id as sender,
      (SELECT a.filename FROM message_attachment_join maj
       JOIN attachment a ON maj.attachment_id = a.ROWID
       WHERE maj.message_id = m.ROWID LIMIT 1) as attachment_path,
      (SELECT a.mime_type FROM message_attachment_join maj
       JOIN attachment a ON maj.attachment_id = a.ROWID
       WHERE maj.message_id = m.ROWID LIMIT 1) as attachment_type,
      (SELECT a.transfer_name FROM message_attachment_join maj
       JOIN attachment a ON maj.attachment_id = a.ROWID
       WHERE maj.message_id = m.ROWID LIMIT 1) as attachment_name
    FROM message m
    JOIN chat_message_join cmj ON m.ROWID = cmj.message_id
    LEFT JOIN handle h ON m.handle_id = h.ROWID
    WHERE cmj.chat_id = ?
    ORDER BY m.date DESC
    LIMIT ?
  `;

  const rows = db.prepare(query).all(chatId, limit);

  return rows.map(row => ({
    id: row.id,
    text: getMessageText(row),
    date: appleTimestampToDate(row.date),
    isFromMe: Boolean(row.is_from_me),
    sender: row.is_from_me ? 'Me' : (row.sender || fallbackSender),
    service: row.service,
    attachmentPath: row.attachment_path ? row.attachment_path.replace('~', homedir()) : null,
    attachmentType: row.attachment_type,
    attachmentName: row.attachment_name
  })).reverse(); // Show oldest first
}

// Get the latest message ID (for watching)
export function getLatestMessageId() {
  const db = getDatabase();
  const row = db.prepare('SELECT MAX(ROWID) as max_id FROM message').get();
  return row?.max_id || 0;
}

// Get new messages since a given ID
export function getMessagesSince(sinceId, contactOrChatId = null, chatIdDirect = null) {
  const db = getDatabase();

  let query = `
    SELECT
      m.ROWID as id,
      m.text,
      m.attributedBody,
      m.date,
      m.is_from_me,
      h.id as sender,
      c.chat_identifier,
      (SELECT a.filename FROM message_attachment_join maj
       JOIN attachment a ON maj.attachment_id = a.ROWID
       WHERE maj.message_id = m.ROWID LIMIT 1) as attachment_path,
      (SELECT a.mime_type FROM message_attachment_join maj
       JOIN attachment a ON maj.attachment_id = a.ROWID
       WHERE maj.message_id = m.ROWID LIMIT 1) as attachment_type
    FROM message m
    LEFT JOIN handle h ON m.handle_id = h.ROWID
    LEFT JOIN chat_message_join cmj ON m.ROWID = cmj.message_id
    LEFT JOIN chat c ON cmj.chat_id = c.ROWID
    WHERE m.ROWID > ?
  `;

  const params = [sinceId];

  // Use chatIdDirect if provided, otherwise try to find by contact string
  if (chatIdDirect) {
    query += ' AND cmj.chat_id = ?';
    params.push(chatIdDirect);
  } else if (contactOrChatId) {
    const chat = findChat(contactOrChatId);
    if (chat) {
      query += ' AND cmj.chat_id = ?';
      params.push(chat.chatId);
    }
  }

  query += ' ORDER BY m.date ASC';

  const rows = db.prepare(query).all(...params);

  return rows.map(row => ({
    id: row.id,
    text: getMessageText(row),
    date: appleTimestampToDate(row.date),
    isFromMe: Boolean(row.is_from_me),
    sender: row.is_from_me ? 'Me' : row.sender,
    chatIdentifier: row.chat_identifier,
    attachmentPath: row.attachment_path ? row.attachment_path.replace('~', homedir()) : null,
    attachmentType: row.attachment_type
  }));
}

export function closeDatabase() {
  if (db) {
    db.close();
    db = null;
  }
}
