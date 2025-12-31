import React, { useState, useEffect, useRef } from 'react';
import { Box, Text, useInput } from 'ink';
import TextInput from 'ink-text-input';
import { getMessages, getMessagesSince, refreshDatabase } from '../db.js';
import { sendMessage } from '../sender.js';
import { getTheme, isCuteMode, isCompactMode } from '../config.js';
import { isImagePath } from '../imageRenderer.js';
import ImageMessage from './ImageMessage.js';
import { format } from 'date-fns';

const VISIBLE_MESSAGES = 12;
const POLL_INTERVAL = 1500;
const MESSAGE_AREA_HEIGHT = 18;

function formatTime(date) {
  if (!date) return '';
  return format(date, 'h:mm a');
}

export default function ChatView({ contact, onBack }) {
  const [messages, setMessages] = useState([]);
  const [inputValue, setInputValue] = useState('');
  const [sending, setSending] = useState(false);
  const [error, setError] = useState(null);
  const [scrollOffset, setScrollOffset] = useState(0);
  const lastMessageId = useRef(0);
  const pollRef = useRef(null);

  const theme = getTheme();
  const cute = isCuteMode();
  const compact = isCompactMode();

  const termWidth = process.stdout.columns || 60;
  const bubbleMaxWidth = Math.floor((termWidth - 10) * 0.65);
  const imageMaxWidth = Math.floor(bubbleMaxWidth * 0.8);

  // Load all messages from DB
  const loadMessages = () => {
    try {
      const msgs = getMessages(null, 100, contact.chatId);
      // Deduplicate by message ID (attachment joins can create duplicates)
      const seen = new Set();
      const unique = msgs.filter(m => {
        if (seen.has(m.id)) return false;
        seen.add(m.id);
        return true;
      });
      // Filter: keep messages with text OR image attachments
      const filtered = unique.filter(m =>
        (m.text && m.text.trim()) ||
        (m.attachmentPath && isImagePath(m.attachmentPath))
      );
      setMessages(filtered);
      if (filtered.length > 0) {
        lastMessageId.current = Math.max(...filtered.map(m => m.id));
      }
      setScrollOffset(Math.max(0, filtered.length - VISIBLE_MESSAGES));
    } catch (err) {
      setError(err.message);
    }
  };

  // Check for new messages
  const checkNewMessages = () => {
    try {
      refreshDatabase(); // Refresh to see Messages app changes
      const newMsgs = getMessagesSince(lastMessageId.current, null, contact.chatId);
      // Deduplicate by message ID (attachment joins can create duplicates)
      const seen = new Set();
      const unique = newMsgs.filter(m => {
        if (seen.has(m.id)) return false;
        seen.add(m.id);
        return true;
      });
      const filtered = unique.filter(m =>
        (m.text && m.text.trim()) ||
        (m.attachmentPath && isImagePath(m.attachmentPath))
      );

      if (filtered.length > 0) {
        setMessages(prev => {
          const existingIds = new Set(prev.map(m => m.id));
          const uniqueNew = filtered.filter(m => !existingIds.has(m.id));

          if (uniqueNew.length === 0) return prev;

          const updated = [...prev, ...uniqueNew];
          lastMessageId.current = Math.max(...updated.map(m => m.id));
          setScrollOffset(Math.max(0, updated.length - VISIBLE_MESSAGES));
          return updated;
        });
      }
    } catch (err) {
      // Silently ignore
    }
  };

  useEffect(() => {
    loadMessages();
    pollRef.current = setInterval(checkNewMessages, POLL_INTERVAL);
    return () => {
      if (pollRef.current) clearInterval(pollRef.current);
    };
  }, [contact.chatId]);

  useInput((input, key) => {
    if (key.escape) {
      onBack();
    } else if (key.upArrow) {
      setScrollOffset(prev => Math.max(0, prev - 1));
    } else if (key.downArrow) {
      setScrollOffset(prev => Math.min(Math.max(0, messages.length - VISIBLE_MESSAGES), prev + 1));
    }
  });

  const handleSubmit = (value) => {
    if (!value.trim() || sending) return;

    setSending(true);
    setError(null);
    setInputValue('');

    const recipient = contact.contactId || contact.identifier;
    const result = sendMessage(recipient, value.trim(), {
      isGroup: contact.isGroup,
      service: contact.service,
      chatIdentifier: contact.identifier
    });

    if (result.success) {
      // Wait longer for Messages app to write to database, then refresh connection
      setTimeout(() => {
        refreshDatabase();
        loadMessages();
        setSending(false);
      }, 1500);
    } else {
      setError(result.error);
      setSending(false);
    }
  };

  const visibleMessages = messages.slice(
    scrollOffset,
    scrollOffset + VISIBLE_MESSAGES
  );

  const displayName = contact.displayName || contact.contactId || contact.identifier;
  const isGroup = contact.isGroup;

  // Check if message has an image
  const hasImage = (msg) => msg.attachmentPath && isImagePath(msg.attachmentPath);

  return (
    <Box flexDirection="column">
      {/* Decorative top */}
      {cute && theme.decorTop && (
        <Box justifyContent="center">
          <Text color={theme.primary}>{theme.decorTop}</Text>
        </Box>
      )}

      {/* Header */}
      <Text color={theme.headerBorder}>╭{'─'.repeat(termWidth - 2)}╮</Text>
      <Box width={termWidth}>
        <Text color={theme.headerBorder}>│ </Text>
        <Text>
          {isGroup && <Text>{theme.group} </Text>}
          <Text bold color={theme.primary}>{displayName}</Text>
          {cute && <Text> 💕</Text>}
        </Text>
        <Text>{'  '}</Text>
        {isGroup && <Text dimColor>{contact.participantCount} people</Text>}
      </Box>
      <Text color={theme.headerBorder}>╰{'─'.repeat(termWidth - 2)}╯</Text>

      {/* Messages */}
      <Box
        flexDirection="column"
        borderStyle="round"
        borderColor={theme.border}
        paddingX={1}
        flexGrow={0}
        flexShrink={0}
      >
        {visibleMessages.length === 0 ? (
          <Text dimColor>{theme.noMessages}</Text>
        ) : compact ? (
          /* Compact view - single line per message */
          visibleMessages.map((msg) => (
            <Box
              key={msg.id}
              flexDirection="row"
              justifyContent={msg.isFromMe ? 'flex-end' : 'flex-start'}
            >
              {hasImage(msg) && (
                <Text dimColor>[img] </Text>
              )}
              {msg.text && msg.text.trim() && (
                <Text>
                  {!msg.isFromMe && <Text dimColor>{msg.sender}: </Text>}
                  <Text color={msg.isFromMe ? theme.sent : 'white'}>{msg.text.slice(0, 50)}{msg.text.length > 50 ? '…' : ''}</Text>
                  <Text dimColor> {formatTime(msg.date)}</Text>
                </Text>
              )}
            </Box>
          ))
        ) : (
          /* Spaced view - bubbles with more detail */
          visibleMessages.map((msg, index) => (
            <Box
              key={msg.id}
              flexDirection="column"
              alignItems={msg.isFromMe ? 'flex-end' : 'flex-start'}
              marginBottom={index < visibleMessages.length - 1 ? 1 : 0}
            >
              {hasImage(msg) && (
                <Box marginBottom={msg.text ? 0 : 0}>
                  <ImageMessage path={msg.attachmentPath} maxWidth={imageMaxWidth} />
                </Box>
              )}
              {msg.text && msg.text.trim() && (
                <Box
                  borderStyle="round"
                  borderColor={msg.isFromMe ? theme.sent : 'gray'}
                  paddingX={1}
                  maxWidth={bubbleMaxWidth}
                >
                  <Text color={msg.isFromMe ? theme.sent : 'white'} wrap="wrap">
                    {msg.text}
                  </Text>
                </Box>
              )}
              <Text dimColor>
                {!msg.isFromMe && `${msg.sender} · `}
                {formatTime(msg.date)}
              </Text>
            </Box>
          ))
        )}

        {/* Scroll indicator */}
        {messages.length > VISIBLE_MESSAGES && (
          <Box justifyContent="center">
            <Text dimColor>
              {scrollOffset > 0 && '↑ '}
              {Math.min(scrollOffset + VISIBLE_MESSAGES, messages.length)}/{messages.length}
              {scrollOffset + VISIBLE_MESSAGES < messages.length && ' ↓'}
            </Text>
          </Box>
        )}
      </Box>

      {/* Error */}
      {error && (
        <Box paddingX={1}>
          <Text color="red">{cute ? '💔 ' : '✗ '}{error}</Text>
        </Box>
      )}

      {/* Input */}
      <Box borderStyle="round" borderColor={sending ? 'yellow' : theme.secondary} paddingX={1}>
        <Text color={theme.secondary}>{sending ? '...' : '>'} </Text>
        <TextInput
          value={inputValue}
          onChange={setInputValue}
          onSubmit={handleSubmit}
          placeholder={sending ? 'sending...' : 'Type a message...'}
        />
      </Box>

      {/* Status Bar */}
      <Box borderStyle="round" borderColor="gray" paddingX={1}>
        {cute && <Text color={theme.primary}>{theme.decorBottom} </Text>}
        <Text dimColor>
          <Text color={theme.secondary}>esc</Text> back
          <Text color={theme.secondary}> ↑↓</Text> scroll
          <Text color={theme.secondary}> ⏎</Text> send
        </Text>
      </Box>
    </Box>
  );
}
