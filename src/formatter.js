import chalk from 'chalk';
import { format, formatDistanceToNow, isToday, isYesterday } from 'date-fns';

// Format a date for display
export function formatDate(date) {
  if (!date) return '';

  if (isToday(date)) {
    return format(date, 'h:mm a');
  } else if (isYesterday(date)) {
    return 'Yesterday ' + format(date, 'h:mm a');
  } else {
    return format(date, 'MMM d, h:mm a');
  }
}

// Format relative time (e.g., "5 minutes ago")
export function formatRelativeTime(date) {
  if (!date) return '';
  return formatDistanceToNow(date, { addSuffix: true });
}

// Format a conversation for the list view
export function formatConversation(conv, index) {
  const num = chalk.gray(`${(index + 1).toString().padStart(2)}.`);
  const name = chalk.bold(truncate(conv.displayName, 25));
  const time = chalk.gray(formatRelativeTime(conv.lastDate));

  let preview = '';
  if (conv.lastMessage) {
    const prefix = conv.isFromMe ? chalk.blue('You: ') : '';
    preview = prefix + chalk.dim(truncate(conv.lastMessage, 40));
  }

  return `${num} ${name}\n    ${preview}\n    ${time}`;
}

// Format a message for display
export function formatMessage(msg) {
  const time = chalk.gray(formatDate(msg.date));
  const sender = msg.isFromMe
    ? chalk.blue.bold('You')
    : chalk.green.bold(msg.sender || 'Unknown');

  const text = msg.text || chalk.dim('[attachment]');

  return `${time} ${sender}\n${text}`;
}

// Format a message for watch mode (compact)
export function formatWatchMessage(msg) {
  const time = chalk.gray(format(msg.date || new Date(), 'h:mm:ss a'));
  const contact = chalk.cyan(msg.chatIdentifier || 'Unknown');

  const sender = msg.isFromMe
    ? chalk.blue('You')
    : chalk.green(msg.sender || contact);

  const text = msg.text || '[attachment]';

  return `${time} ${contact} ${chalk.gray('|')} ${sender}: ${text}`;
}

// Truncate text to max length
export function truncate(text, maxLength) {
  if (!text) return '';
  const cleaned = text.replace(/\n/g, ' ').trim();
  if (cleaned.length <= maxLength) return cleaned;
  return cleaned.slice(0, maxLength - 1) + '…';
}

// Print a divider line
export function divider(char = '─', length = 50) {
  return chalk.gray(char.repeat(length));
}

// Format success message
export function success(text) {
  return chalk.green('✓ ') + text;
}

// Format error message
export function error(text) {
  return chalk.red('✗ ') + text;
}

// Format info message
export function info(text) {
  return chalk.blue('ℹ ') + text;
}

// Format warning message
export function warning(text) {
  return chalk.yellow('⚠ ') + text;
}
