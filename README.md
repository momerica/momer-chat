# ✨ momer ✨

cute iMessage client for your terminal 💕

```
｡･:*:･ﾟ★,｡･:*:･ﾟ☆
```

## Install

```bash
# Clone and install
git clone <repo-url> momer
cd momer
./install.sh
```

Or manually:
```bash
npm install -g .
```

## Usage

```bash
momer              # Launch interactive UI
momer config       # View settings
```

### Settings

```bash
momer config --theme cute      # Pink & sparkly ✨
momer config --theme minimal   # Clean & simple

momer config --view compact    # Single-line messages
momer config --view spaced     # Bubble-style messages
```

### Keyboard Shortcuts

**Conversation List:**
- `↑↓` Navigate
- `⏎` Open chat
- `n` New message
- `r` Refresh
- `q` Quit

**Chat View:**
- `↑↓` Scroll
- `⏎` Send message
- `esc` Back

## Requirements

- macOS (uses iMessage database)
- Node.js 18+
- Full Disk Access permission for your terminal

### Grant Full Disk Access

1. Open **System Settings**
2. Go to **Privacy & Security** > **Full Disk Access**
3. Add your terminal app (Terminal, iTerm2, etc.)

## Uninstall

```bash
./uninstall.sh
# or
npm uninstall -g momer
```

```
☆ﾟ･:*:･｡ momer ★ﾟ･:*:･｡
```
