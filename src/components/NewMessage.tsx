import React, { useState } from 'react';
import { Box, Text, useInput } from 'ink';
import TextInput from 'ink-text-input';
import { sendMessage } from '../sender.js';
import { findChat } from '../db.js';
import { getTheme, isCuteMode } from '../config.js';

export default function NewMessage({ onBack, onSent }) {
  const [step, setStep] = useState('contact');
  const [contact, setContact] = useState('');
  const [message, setMessage] = useState('');
  const [sending, setSending] = useState(false);
  const [error, setError] = useState(null);

  const theme = getTheme();
  const cute = isCuteMode();

  useInput((input, key) => {
    if (key.escape) {
      if (step === 'message') {
        setStep('contact');
        setError(null);
      } else {
        onBack();
      }
    }
  });

  const handleContactSubmit = (value) => {
    if (!value.trim()) return;
    setContact(value.trim());
    setStep('message');
    setError(null);
  };

  const handleMessageSubmit = async (value) => {
    if (!value.trim() || sending) return;

    setSending(true);
    setError(null);

    const result = sendMessage(contact, value.trim());

    if (result.success) {
      const existingChat = findChat(contact);
      const contactObj = existingChat || {
        chatId: null,
        identifier: contact,
        displayName: contact,
        contactId: contact
      };
      onSent(contactObj);
    } else {
      setError(result.error);
      setSending(false);
    }
  };

  return (
    <Box flexDirection="column">
      {/* Decorative top */}
      {cute && theme.decorTop && (
        <Box justifyContent="center">
          <Text color={theme.primary}>{theme.decorTop}</Text>
        </Box>
      )}

      {/* Header */}
      <Box borderStyle="round" borderColor={theme.headerBorder} paddingX={1}>
        <Text bold color={theme.primary}>
          {cute ? '💌 new message ✨' : 'New Message'}
        </Text>
      </Box>

      {/* Content */}
      <Box
        flexDirection="column"
        borderStyle="round"
        borderColor={theme.border}
        paddingX={1}
      >
        {step === 'contact' ? (
          <Box flexDirection="column">
            <Text>{cute ? '💭 who do you wanna text?' : 'Enter phone number or email:'}</Text>
            <Box>
              <Text color={theme.secondary}>{cute ? '💕 To: ' : 'To: '}</Text>
              <TextInput
                value={contact}
                onChange={setContact}
                onSubmit={handleContactSubmit}
                placeholder={cute ? '+1234567890 or bestie@email.com' : '+1234567890 or email@example.com'}
              />
            </Box>
            <Text dimColor>
              {cute
                ? '✨ tip: use full phone number with country code!'
                : 'Tip: Use full phone number with country code (e.g., +1 for US)'
              }
            </Text>
          </Box>
        ) : (
          <Box flexDirection="column">
            <Box>
              <Text dimColor>{cute ? '💕 To: ' : 'To: '}</Text>
              <Text bold color={theme.secondary}>{contact}</Text>
            </Box>
            <Box>
              <Text color={theme.secondary}>
                {sending ? (cute ? '💫 ' : '⟳ ') : (cute ? `${theme.inputPrefix} ` : '▸ ')}
              </Text>
              <TextInput
                value={message}
                onChange={setMessage}
                onSubmit={handleMessageSubmit}
                placeholder={sending ? theme.sending : (cute ? 'say something sweet...' : 'Type your message...')}
              />
            </Box>
          </Box>
        )}

        {/* Error display */}
        {error && (
          <Text color="red">{cute ? '💔 ' : '✗ '}{error}</Text>
        )}
      </Box>

      {/* Status Bar */}
      <Box borderStyle="round" borderColor={theme.border} paddingX={1}>
        {cute && <Text color={theme.primary}>{theme.decorBottom} </Text>}
        <Text dimColor>
          <Text color={theme.secondary}>{theme.back}</Text> {step === 'contact' ? 'cancel' : 'back'}
          <Text color={theme.secondary}> {theme.send}</Text> {step === 'contact' ? 'next' : 'send'}
        </Text>
      </Box>
    </Box>
  );
}
