#!/usr/bin/env node

import React from 'react';
import { render } from 'ink';
import { program } from 'commander';
import chalk from 'chalk';
import App from './app.js';
import { getConversations, getMessages, findChat, closeDatabase } from './db.js';
import { sendMessage } from './sender.js';
import { getConfig, saveConfig, isCuteMode, getTheme } from './config.js';
import { formatDistanceToNow, format } from 'date-fns';

const args = process.argv.slice(2);
const isInteractive = args.length === 0 || (args.length === 1 && args[0] === '--interactive');

// Cute or minimal styling for CLI output
const style = () => {
  const cute = isCuteMode();
  return {
    title: cute ? chalk.magenta.bold('✨ momer ✨') : chalk.blue.bold('momer'),
    success: cute ? chalk.magenta('💕 ') : chalk.green('✓ '),
    error: cute ? chalk.red('💔 ') : chalk.red('✗ '),
    you: cute ? chalk.magenta('💖 You') : chalk.blue('You'),
    bullet: cute ? chalk.magenta('♡') : chalk.cyan('•'),
    dim: chalk.dim
  };
};

if (isInteractive) {
  const { waitUntilExit } = render(React.createElement(App));
  waitUntilExit().then(() => {
    closeDatabase();
    process.exit(0);
  });
} else {
  program
    .name('momer')
    .description(isCuteMode() ? '✨ cute iMessage client for your terminal 💕' : 'iMessage client for terminal')
    .version('1.0.0');

  // Interactive mode
  program
    .command('ui')
    .description('Launch interactive UI')
    .action(() => {
      const { waitUntilExit } = render(React.createElement(App));
      waitUntilExit().then(() => {
        closeDatabase();
        process.exit(0);
      });
    });

  // Config/settings
  program
    .command('config')
    .description('View or change settings')
    .option('--theme <theme>', 'Set theme: cute or minimal')
    .option('--view <mode>', 'Set view mode: compact or spaced')
    .option('--show', 'Show current config')
    .action((opts) => {
      const s = style();

      if (opts.theme) {
        if (!['cute', 'minimal'].includes(opts.theme)) {
          console.error(s.error + 'Theme must be "cute" or "minimal"');
          process.exit(1);
        }
        saveConfig({ theme: opts.theme });
        console.log(s.success + `Theme set to "${opts.theme}"`);
        if (opts.theme === 'cute') {
          console.log(chalk.magenta('  ✨ enjoy the sparkles! 💕'));
        }
      } else if (opts.view) {
        if (!['compact', 'spaced'].includes(opts.view)) {
          console.error(s.error + 'View must be "compact" or "spaced"');
          process.exit(1);
        }
        saveConfig({ viewMode: opts.view });
        console.log(s.success + `View mode set to "${opts.view}"`);
      } else {
        const config = getConfig();
        console.log(s.title + '\n');
        console.log(`  Theme: ${chalk.bold(config.theme)}`);
        console.log(`  View:  ${chalk.bold(config.viewMode || 'compact')}`);
        console.log(`  ${s.dim('Change with: momer config --theme cute|minimal')}`);
        console.log(`  ${s.dim('             momer config --view compact|spaced')}\n`);
      }
    });

  // List conversations
  program
    .command('list')
    .description('List recent conversations')
    .option('-l, --limit <n>', 'Number to show', '10')
    .option('-j, --json', 'Output as JSON')
    .action((opts) => {
      const s = style();
      const cute = isCuteMode();

      try {
        const convos = getConversations(parseInt(opts.limit));

        if (opts.json) {
          console.log(JSON.stringify(convos, null, 2));
        } else {
          console.log('\n  ' + s.title + (cute ? ' 💬\n' : '\n'));
          convos.forEach((c, i) => {
            const name = c.displayName || c.identifier;
            const time = c.lastDate ? formatDistanceToNow(c.lastDate, { addSuffix: true }) : '';
            const preview = c.lastMessage ? c.lastMessage.slice(0, 40).replace(/\n/g, ' ') : '';
            const group = c.isGroup ? (cute ? '👯‍♀️ ' : '👥 ') : '';
            console.log(`  ${s.bullet} ${group}${chalk.bold(name)}`);
            console.log(s.dim(`     ${c.isFromMe ? (cute ? '💖 You: ' : 'You: ') : ''}${preview}`));
            console.log(s.dim(`     ${time}\n`));
          });
        }
      } catch (err) {
        console.error(s.error + err.message);
        process.exit(1);
      } finally {
        closeDatabase();
      }
    });

  // Read messages
  program
    .command('read <contact>')
    .description('Read messages from a contact')
    .option('-l, --limit <n>', 'Number of messages', '20')
    .option('-j, --json', 'Output as JSON')
    .action((contact, opts) => {
      const s = style();
      const cute = isCuteMode();

      try {
        const chat = findChat(contact);
        if (!chat) {
          console.error(s.error + `No conversation found for "${contact}"`);
          process.exit(1);
        }

        const messages = getMessages(contact, parseInt(opts.limit));

        if (opts.json) {
          console.log(JSON.stringify(messages, null, 2));
        } else {
          const name = chat.contactId || chat.identifier;
          console.log('\n  ' + (cute ? `💕 ${chalk.magenta.bold(name)}` : chalk.bold(name)) + '\n');
          messages.forEach(m => {
            const time = m.date ? format(m.date, 'MMM d, h:mm a') : '';
            const sender = m.isFromMe ? s.you : chalk.cyan(m.sender);
            console.log(`  ${s.dim(time)} ${sender}`);
            console.log(`  ${m.text || (cute ? '📎 attachment' : '[attachment]')}\n`);
          });
        }
      } catch (err) {
        console.error(s.error + err.message);
        process.exit(1);
      } finally {
        closeDatabase();
      }
    });

  // Send message
  program
    .command('send <contact> <message>')
    .description('Send a message')
    .action((contact, message) => {
      const s = style();
      const cute = isCuteMode();

      try {
        const result = sendMessage(contact, message);
        if (result.success) {
          console.log(s.success + (cute ? 'sent with love! 💌' : 'Message sent'));
        } else {
          console.error(s.error + result.error);
          process.exit(1);
        }
      } catch (err) {
        console.error(s.error + err.message);
        process.exit(1);
      }
    });

  program.parse();
}
