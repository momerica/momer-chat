import { getLatestMessageId, getMessagesSince } from './db.js';

const DEFAULT_POLL_INTERVAL = 2000; // 2 seconds

export class MessageWatcher {
  constructor(options = {}) {
    this.pollInterval = options.pollInterval || DEFAULT_POLL_INTERVAL;
    this.contact = options.contact || null;
    this.onMessage = options.onMessage || (() => {});
    this.onError = options.onError || console.error;

    this.lastMessageId = 0;
    this.intervalId = null;
    this.isRunning = false;
  }

  start() {
    if (this.isRunning) return;

    this.isRunning = true;
    this.lastMessageId = getLatestMessageId();

    this.intervalId = setInterval(() => {
      this.poll();
    }, this.pollInterval);

    // Initial poll
    this.poll();
  }

  stop() {
    if (this.intervalId) {
      clearInterval(this.intervalId);
      this.intervalId = null;
    }
    this.isRunning = false;
  }

  poll() {
    try {
      const newMessages = getMessagesSince(this.lastMessageId, this.contact);

      for (const message of newMessages) {
        if (message.id > this.lastMessageId) {
          this.lastMessageId = message.id;
        }

        // Only emit if there's actual text content
        if (message.text) {
          this.onMessage(message);
        }
      }
    } catch (err) {
      this.onError(err);
    }
  }
}

// Create a watcher and return it
export function createWatcher(options) {
  return new MessageWatcher(options);
}
