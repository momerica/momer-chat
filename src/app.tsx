import React, { useState, useEffect } from 'react';
import { Box, useApp, useInput } from 'ink';
import ConversationList from './components/ConversationList.js';
import ChatView from './components/ChatView.js';
import NewMessage from './components/NewMessage.js';
import Onboarding from './components/Onboarding.js';
import { closeDatabase } from './db.js';
import { isFirstRun } from './config.js';

export default function App() {
  const { exit } = useApp();
  const [screen, setScreen] = useState(isFirstRun() ? 'onboarding' : 'list');
  const [selectedContact, setSelectedContact] = useState(null);

  // Cleanup on unmount
  useEffect(() => {
    return () => {
      closeDatabase();
    };
  }, []);

  // Handle opening a chat
  const openChat = (conversation) => {
    setSelectedContact(conversation);
    setScreen('chat');
  };

  // Handle going back to list
  const goBack = () => {
    setSelectedContact(null);
    setScreen('list');
  };

  // Handle new message screen
  const openNewMessage = () => {
    setScreen('new');
  };

  // Global quit handler
  useInput((input, key) => {
    if (input === 'q' && screen === 'list') {
      closeDatabase();
      exit();
    }
  });

  return (
    <Box flexDirection="column" height="100%">
      {screen === 'onboarding' && (
        <Onboarding onComplete={() => setScreen('list')} />
      )}
      {screen === 'list' && (
        <ConversationList
          onSelect={openChat}
          onNew={openNewMessage}
        />
      )}
      {screen === 'chat' && selectedContact && (
        <ChatView
          contact={selectedContact}
          onBack={goBack}
        />
      )}
      {screen === 'new' && (
        <NewMessage
          onBack={goBack}
          onSent={(contact) => {
            setSelectedContact(contact);
            setScreen('chat');
          }}
        />
      )}
    </Box>
  );
}
