import { execSync } from 'child_process';

/**
 * Send a message via AppleScript
 * @param {string} recipient - Phone number, email, or chat identifier
 * @param {string} message - Message text
 * @param {object} options - Optional settings
 * @param {boolean} options.isGroup - Whether this is a group chat
 * @param {string} options.service - Preferred service ('iMessage' or 'SMS')
 * @param {string} options.chatIdentifier - The full chat identifier for group chats
 */
export function sendMessage(recipient, message, options = {}) {
  const escapedMessage = escapeForAppleScript(message);
  const { isGroup, service, chatIdentifier } = options;

  // For group chats, we need to send to the chat by its identifier
  if (isGroup && chatIdentifier) {
    return sendToGroupChat(chatIdentifier, escapedMessage);
  }

  // For individual chats, try iMessage first, then fall back
  return sendToIndividual(recipient, escapedMessage, service);
}

function escapeForAppleScript(str) {
  return str
    .replace(/\\/g, '\\\\')
    .replace(/"/g, '\\"')
    .replace(/\n/g, '\\n');
}

function runAppleScript(script) {
  try {
    execSync(`osascript -e '${script.replace(/'/g, "'\\''")}'`, {
      encoding: 'utf-8',
      timeout: 15000
    });
    return { success: true };
  } catch (err) {
    return {
      success: false,
      error: err.stderr?.trim() || err.message || 'Unknown error'
    };
  }
}

// Send to a group chat using chat identifier
function sendToGroupChat(chatIdentifier, message) {
  // Method 1: Send to chat by ID (most reliable for groups)
  const script1 = `
    tell application "Messages"
      set targetChat to chat id "${escapeForAppleScript(chatIdentifier)}"
      send "${message}" to targetChat
    end tell
  `;

  let result = runAppleScript(script1);
  if (result.success) return result;

  // Method 2: Try with a text-based chat reference
  const script2 = `
    tell application "Messages"
      set targetChat to chat "${escapeForAppleScript(chatIdentifier)}"
      send "${message}" to targetChat
    end tell
  `;

  result = runAppleScript(script2);
  if (result.success) return result;

  // Method 3: Find chat in list and send
  const script3 = `
    tell application "Messages"
      repeat with aChat in chats
        if id of aChat contains "${escapeForAppleScript(chatIdentifier)}" then
          send "${message}" to aChat
          return
        end if
      end repeat
      error "Chat not found"
    end tell
  `;

  result = runAppleScript(script3);
  if (result.success) return result;

  return { success: false, error: 'Could not send to group chat. Try opening Messages.app first.' };
}

// Send to an individual contact
function sendToIndividual(recipient, message, preferredService) {
  const escapedRecipient = escapeForAppleScript(recipient);

  // Method 1: Try iMessage service first (works for both phone and email)
  const script1 = `
    tell application "Messages"
      set targetService to 1st account whose service type = iMessage
      set targetBuddy to participant "${escapedRecipient}" of targetService
      send "${message}" to targetBuddy
    end tell
  `;

  let result = runAppleScript(script1);
  if (result.success) return result;

  // Method 2: Try with buddy instead of participant
  const script2 = `
    tell application "Messages"
      set targetService to 1st account whose service type = iMessage
      set targetBuddy to buddy "${escapedRecipient}" of targetService
      send "${message}" to targetBuddy
    end tell
  `;

  result = runAppleScript(script2);
  if (result.success) return result;

  // Method 3: Try sending to a chat with this person
  const script3 = `
    tell application "Messages"
      repeat with aChat in chats
        repeat with aParticipant in participants of aChat
          if handle of aParticipant contains "${escapedRecipient}" then
            send "${message}" to aChat
            return
          end if
        end repeat
      end repeat
      error "Contact not found"
    end tell
  `;

  result = runAppleScript(script3);
  if (result.success) return result;

  // Method 4: Last resort - try SMS service for phone numbers
  const isPhone = /^[\d\+\-\(\)\s]+$/.test(recipient.replace(/\s/g, ''));
  if (isPhone) {
    const script4 = `
      tell application "Messages"
        set targetService to 1st account whose service type = SMS
        set targetBuddy to buddy "${escapedRecipient}" of targetService
        send "${message}" to targetBuddy
      end tell
    `;

    result = runAppleScript(script4);
    if (result.success) return result;
  }

  return {
    success: false,
    error: `Could not send message to ${recipient}. Make sure Messages.app is open and you have a conversation with this contact.`
  };
}

// Check if Messages app is running
export function checkMessagesApp() {
  try {
    const result = execSync(
      'osascript -e \'tell application "System Events" to (name of processes) contains "Messages"\'',
      { encoding: 'utf-8' }
    );
    return result.trim() === 'true';
  } catch {
    return false;
  }
}

// Open Messages app
export function openMessagesApp() {
  try {
    execSync('open -a Messages', { encoding: 'utf-8' });
    return true;
  } catch {
    return false;
  }
}
