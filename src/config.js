import { homedir } from 'os';
import { join } from 'path';
import { existsSync, readFileSync, writeFileSync, mkdirSync } from 'fs';

const CONFIG_DIR = join(homedir(), '.config', 'momer');
const CONFIG_FILE = join(CONFIG_DIR, 'config.json');

const DEFAULT_CONFIG = {
  theme: 'cute',  // 'cute' or 'minimal'
  viewMode: 'compact',  // 'compact' or 'spaced'
  showEmojis: true,
  sparkles: true,
  refreshInterval: 2000
};

let config = null;

export function getConfig() {
  if (config) return config;

  try {
    if (existsSync(CONFIG_FILE)) {
      const data = readFileSync(CONFIG_FILE, 'utf-8');
      config = { ...DEFAULT_CONFIG, ...JSON.parse(data) };
    } else {
      config = { ...DEFAULT_CONFIG };
    }
  } catch {
    config = { ...DEFAULT_CONFIG };
  }

  return config;
}

export function isFirstRun() {
  return !existsSync(CONFIG_FILE);
}

export function completeOnboarding() {
  // Just save the config to mark onboarding as complete
  saveConfig(getConfig());
}

export function saveConfig(newConfig) {
  config = { ...getConfig(), ...newConfig };

  try {
    if (!existsSync(CONFIG_DIR)) {
      mkdirSync(CONFIG_DIR, { recursive: true });
    }
    writeFileSync(CONFIG_FILE, JSON.stringify(config, null, 2));
    return true;
  } catch {
    return false;
  }
}

export function isCuteMode() {
  const cfg = getConfig();
  return cfg.theme === 'cute';
}

export function isCompactMode() {
  const cfg = getConfig();
  return cfg.viewMode === 'compact';
}

// Theme colors and decorations
export const themes = {
  cute: {
    primary: 'magenta',
    secondary: 'cyan',
    accent: '#ff69b4',  // hot pink
    sent: 'magenta',
    received: 'cyan',
    border: 'magenta',
    headerBorder: 'magenta',
    title: '✨ momer ✨',
    subtitle: '💕',
    msgSent: '💗',
    msgReceived: '💬',
    group: '👯‍♀️',
    newMsg: 'n',
    back: 'esc',
    send: '⏎',
    typing: '>',
    refresh: 'r',
    quit: 'q',
    divider: '･ﾟ✧',
    sparkle: '✨',
    heart: '♡',
    star: '☆',
    flower: '✿',
    bullet: '♡',
    arrow: '❥',
    time: '',
    you: '💖 You',
    inputPrefix: '💭',
    welcome: 'hey cutie! 💕',
    noMessages: 'no messages yet... be the first! 💌',
    sending: 'sending with love...',
    sent: 'sent! 💕',
    decorTop: '｡･:*:･ﾟ★,｡･:*:･ﾟ☆',
    decorBottom: '☆ momer ★'
  },
  minimal: {
    primary: 'blue',
    secondary: 'gray',
    accent: 'cyan',
    sent: 'blue',
    received: 'white',
    border: 'gray',
    headerBorder: 'blue',
    title: 'momer',
    subtitle: '',
    msgSent: '',
    msgReceived: '',
    group: '👥',
    newMsg: 'n',
    back: 'esc',
    send: '⏎',
    typing: '>',
    refresh: 'r',
    quit: 'q',
    divider: '─',
    sparkle: '',
    heart: '',
    star: '',
    flower: '',
    bullet: '•',
    arrow: '>',
    time: '',
    you: 'You',
    inputPrefix: '>',
    welcome: '',
    noMessages: 'No messages yet',
    sending: 'Sending...',
    sent: 'Sent',
    decorTop: '',
    decorBottom: ''
  }
};

export function getTheme() {
  const cfg = getConfig();
  return themes[cfg.theme] || themes.cute;
}
