import React, { useState, useEffect } from 'react';
import { Box, Text, useInput } from 'ink';
import { saveConfig, completeOnboarding } from '../config.js';
import { checkDatabaseAccess } from '../db.js';

export default function Onboarding({ onComplete }) {
  const [step, setStep] = useState('checking'); // 'checking', 'no_access', 0, 1, 2, 3
  const [theme, setTheme] = useState('cute');
  const [viewMode, setViewMode] = useState('compact');
  const [accessError, setAccessError] = useState(null);

  useEffect(() => {
    const result = checkDatabaseAccess();
    if (result.success) {
      setStep(0);
    } else {
      setAccessError(result);
      setStep('no_access');
    }
  }, []);

  useInput((input, key) => {
    if (step === 'no_access') {
      // Retry check on enter
      if (key.return) {
        setStep('checking');
        const result = checkDatabaseAccess();
        if (result.success) {
          setStep(0);
        } else {
          setAccessError(result);
          setStep('no_access');
        }
      }
    } else if (step === 0) {
      // Welcome screen
      if (key.return) {
        setStep(1);
      }
    } else if (step === 1) {
      // Theme selection
      if (key.leftArrow || input === '1') {
        setTheme('cute');
      } else if (key.rightArrow || input === '2') {
        setTheme('minimal');
      } else if (key.return) {
        setStep(2);
      }
    } else if (step === 2) {
      // View mode selection
      if (key.leftArrow || input === '1') {
        setViewMode('compact');
      } else if (key.rightArrow || input === '2') {
        setViewMode('spaced');
      } else if (key.return) {
        setStep(3);
      }
    } else if (step === 3) {
      // Final screen
      if (key.return) {
        saveConfig({ theme, viewMode });
        completeOnboarding();
        onComplete();
      }
    }
  });

  return (
    <Box flexDirection="column" alignItems="center" justifyContent="center">
      <Box marginBottom={1}>
        <Text color="magenta">｡･:*:･ﾟ★,｡･:*:･ﾟ☆</Text>
      </Box>

      {step === 'checking' && (
        <Box flexDirection="column" alignItems="center">
          <Text color="magenta">checking permissions...</Text>
        </Box>
      )}

      {step === 'no_access' && (
        <Box flexDirection="column" alignItems="center">
          <Text bold color="red">💔 can't access messages</Text>
          <Text> </Text>
          {accessError?.error === 'no_permission' ? (
            <>
              <Text>momer needs Full Disk Access to read your messages</Text>
              <Text> </Text>
              <Text bold color="cyan">how to fix:</Text>
              <Text> </Text>
              <Text>1. Open <Text bold>System Settings</Text></Text>
              <Text>2. Go to <Text bold>Privacy & Security</Text></Text>
              <Text>3. Click <Text bold>Full Disk Access</Text></Text>
              <Text>4. Enable your terminal app:</Text>
              <Text dimColor>   (Terminal, iTerm2, Warp, etc.)</Text>
              <Text>5. Restart your terminal</Text>
            </>
          ) : (
            <>
              <Text>{accessError?.message}</Text>
            </>
          )}
          <Text> </Text>
          <Text dimColor>press enter to retry</Text>
        </Box>
      )}

      {step === 0 && (
        <Box flexDirection="column" alignItems="center">
          <Text bold color="magenta">✨ welcome to momer ✨</Text>
          <Text> </Text>
          <Text>your cute iMessage terminal client</Text>
          <Text> </Text>
          <Text dimColor>press enter to set up</Text>
        </Box>
      )}

      {step === 1 && (
        <Box flexDirection="column" alignItems="center">
          <Text bold color="magenta">pick your vibe</Text>
          <Text> </Text>
          <Box>
            <Box
              borderStyle={theme === 'cute' ? 'double' : 'single'}
              borderColor={theme === 'cute' ? 'magenta' : 'gray'}
              paddingX={2}
              marginRight={2}
            >
              <Text color={theme === 'cute' ? 'magenta' : 'white'}>✨ cute ✨</Text>
            </Box>
            <Box
              borderStyle={theme === 'minimal' ? 'double' : 'single'}
              borderColor={theme === 'minimal' ? 'blue' : 'gray'}
              paddingX={2}
            >
              <Text color={theme === 'minimal' ? 'blue' : 'white'}>minimal</Text>
            </Box>
          </Box>
          <Text> </Text>
          <Text dimColor>← → to choose, enter to continue</Text>
        </Box>
      )}

      {step === 2 && (
        <Box flexDirection="column" alignItems="center">
          <Text bold color="magenta">message style</Text>
          <Text> </Text>
          <Box>
            <Box
              borderStyle={viewMode === 'compact' ? 'double' : 'single'}
              borderColor={viewMode === 'compact' ? 'magenta' : 'gray'}
              paddingX={2}
              marginRight={2}
            >
              <Text color={viewMode === 'compact' ? 'magenta' : 'white'}>compact</Text>
            </Box>
            <Box
              borderStyle={viewMode === 'spaced' ? 'double' : 'single'}
              borderColor={viewMode === 'spaced' ? 'magenta' : 'gray'}
              paddingX={2}
            >
              <Text color={viewMode === 'spaced' ? 'magenta' : 'white'}>spaced</Text>
            </Box>
          </Box>
          <Text> </Text>
          <Text dimColor>← → to choose, enter to continue</Text>
        </Box>
      )}

      {step === 3 && (
        <Box flexDirection="column" alignItems="center">
          <Text bold color="magenta">you're all set! 💕</Text>
          <Text> </Text>
          <Text>theme: <Text color="cyan">{theme}</Text></Text>
          <Text>view: <Text color="cyan">{viewMode}</Text></Text>
          <Text> </Text>
          <Text dimColor>press enter to start</Text>
        </Box>
      )}

      <Box marginTop={1}>
        <Text color="magenta">☆ﾟ･:*:･｡ momer ★ﾟ･:*:･｡</Text>
      </Box>
    </Box>
  );
}
