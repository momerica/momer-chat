import React, { useState, useEffect } from 'react';
import { Box, Text, useInput } from 'ink';
import { getConversations, refreshDatabase } from '../db.js';
import { getTheme, isCuteMode, isCompactMode } from '../config.js';
import { formatDistanceToNow } from 'date-fns';

const VISIBLE_COUNT = 12;
const POLL_INTERVAL = 3000;
const LIST_HEIGHT = 18;

function truncate(str, len) {
  if (!str) return '';
  const clean = str.replace(/\n/g, ' ').trim();
  return clean.length > len ? clean.slice(0, len - 1) + '…' : clean;
}

function formatTime(date) {
  if (!date) return '';
  return formatDistanceToNow(date, { addSuffix: true });
}

export default function ConversationList({ onSelect, onNew }) {
  const [conversations, setConversations] = useState([]);
  const [selectedIndex, setSelectedIndex] = useState(0);
  const [scrollOffset, setScrollOffset] = useState(0);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);

  const theme = getTheme();
  const cute = isCuteMode();
  const compact = isCompactMode();

  const loadConversations = () => {
    try {
      refreshDatabase(); // Refresh to see Messages app changes
      const convos = getConversations(50);
      setConversations(convos);
      setLoading(false);
      setError(null);
    } catch (err) {
      setError(err.message);
      setLoading(false);
    }
  };

  useEffect(() => {
    loadConversations();
    const interval = setInterval(loadConversations, POLL_INTERVAL);
    return () => clearInterval(interval);
  }, []);

  useInput((input, key) => {
    if (key.upArrow) {
      setSelectedIndex((prev) => {
        const newIndex = Math.max(0, prev - 1);
        if (newIndex < scrollOffset) {
          setScrollOffset(newIndex);
        }
        return newIndex;
      });
    } else if (key.downArrow) {
      setSelectedIndex((prev) => {
        const newIndex = Math.min(conversations.length - 1, prev + 1);
        if (newIndex >= scrollOffset + VISIBLE_COUNT) {
          setScrollOffset(newIndex - VISIBLE_COUNT + 1);
        }
        return newIndex;
      });
    } else if (key.return) {
      if (conversations[selectedIndex]) {
        onSelect(conversations[selectedIndex]);
      }
    } else if (input === 'n') {
      onNew();
    } else if (input === 'r') {
      setLoading(true);
      loadConversations();
    }
  });

  const visibleConversations = conversations.slice(
    scrollOffset,
    scrollOffset + VISIBLE_COUNT
  );

  const termWidth = process.stdout.columns || 60;
  const boxWidth = Math.min(termWidth - 4, 65);

  if (error) {
    return (
      <Box flexDirection="column" borderStyle="round" borderColor="red" paddingX={1}>
        <Text color="red" bold>Error</Text>
        <Text>{error}</Text>
        <Text dimColor>Press r to retry</Text>
      </Box>
    );
  }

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
        <Text bold color={theme.primary}>{theme.title}</Text>
        <Text>{'  '}</Text>
        <Text dimColor>{conversations.length} chats</Text>
      </Box>
      <Text color={theme.headerBorder}>╰{'─'.repeat(termWidth - 2)}╯</Text>

      {/* Conversation List */}
      <Box
        flexDirection="column"
        borderStyle="round"
        borderColor={theme.border}
        paddingX={1}
        flexGrow={0}
        flexShrink={0}
      >
        {loading ? (
          <Text dimColor>Loading...</Text>
        ) : conversations.length === 0 ? (
          <Text dimColor>No conversations</Text>
        ) : compact ? (
          /* Compact view - single line */
          visibleConversations.map((conv, index) => {
            const actualIndex = scrollOffset + index;
            const isSelected = actualIndex === selectedIndex;

            return (
              <Box key={conv.chatId}>
                <Text color={isSelected ? theme.primary : 'white'}>
                  {isSelected ? '>' : ' '}
                </Text>
                {conv.isGroup && <Text>{theme.group}</Text>}
                <Text bold={isSelected} color={isSelected ? theme.primary : 'white'}>
                  {truncate(conv.displayName, 20)}
                </Text>
                <Text dimColor> {conv.isFromMe ? 'You: ' : ''}{truncate(conv.lastMessage || '', 25)}</Text>
                <Box flexGrow={1} />
                <Text dimColor>{formatTime(conv.lastDate)}</Text>
              </Box>
            );
          })
        ) : (
          /* Spaced view - two lines per conversation */
          visibleConversations.map((conv, index) => {
            const actualIndex = scrollOffset + index;
            const isSelected = actualIndex === selectedIndex;

            return (
              <Box
                key={conv.chatId}
                flexDirection="column"
                marginBottom={index < visibleConversations.length - 1 ? 1 : 0}
              >
                <Box>
                  <Text color={isSelected ? theme.primary : 'white'}>
                    {isSelected ? '> ' : '  '}
                  </Text>
                  {conv.isGroup && <Text>{theme.group} </Text>}
                  <Text bold color={isSelected ? theme.primary : 'white'}>
                    {truncate(conv.displayName, conv.isGroup ? 25 : 28)}
                  </Text>
                  <Box flexGrow={1} />
                  <Text dimColor>{formatTime(conv.lastDate)}</Text>
                </Box>
                <Box paddingLeft={3}>
                  <Text dimColor>
                    {conv.isFromMe ? 'You: ' : ''}
                    {truncate(conv.lastMessage || '', boxWidth - 12)}
                  </Text>
                </Box>
              </Box>
            );
          })
        )}

        {/* Scroll indicator */}
        {conversations.length > VISIBLE_COUNT && (
          <Box justifyContent="center">
            <Text dimColor>
              {scrollOffset > 0 && '↑ '}
              {selectedIndex + 1}/{conversations.length}
              {scrollOffset + VISIBLE_COUNT < conversations.length && ' ↓'}
            </Text>
          </Box>
        )}
      </Box>

      {/* Status Bar */}
      <Box borderStyle="round" borderColor="gray" paddingX={1}>
        {cute && <Text color={theme.primary}>{theme.decorBottom} </Text>}
        <Text dimColor>
          <Text color={theme.secondary}>↑↓</Text> navigate
          <Text color={theme.secondary}> ⏎</Text> open
          <Text color={theme.secondary}> n</Text> new
          <Text color={theme.secondary}> r</Text> refresh
          <Text color={theme.secondary}> q</Text> quit
        </Text>
      </Box>
    </Box>
  );
}
