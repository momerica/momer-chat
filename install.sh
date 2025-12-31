#!/bin/bash

# momer installer
# cute iMessage client for your terminal ✨

set -e

echo ""
echo "  ｡･:*:･ﾟ★ momer installer ☆ﾟ･:*:･｡"
echo ""

# Check if running on macOS
if [[ "$OSTYPE" != "darwin"* ]]; then
    echo "  ✗ momer only works on macOS"
    exit 1
fi

# Check for Node.js
if ! command -v node &> /dev/null; then
    echo "  ✗ Node.js is required but not installed"
    echo "  Install it from: https://nodejs.org"
    exit 1
fi

# Check Node version
NODE_VERSION=$(node -v | cut -d'v' -f2 | cut -d'.' -f1)
if [ "$NODE_VERSION" -lt 18 ]; then
    echo "  ✗ Node.js 18+ is required (you have $(node -v))"
    exit 1
fi

echo "  ✓ Node.js $(node -v) detected"

# Install globally from current directory
echo "  → Installing momer..."
npm install -g .

echo ""
echo "  ✨ momer installed successfully! ✨"
echo ""
echo "  Run 'momer' to start"
echo ""
echo "  Note: Grant Full Disk Access to your terminal app:"
echo "  System Settings > Privacy & Security > Full Disk Access"
echo ""
echo "  ☆ﾟ･:*:･｡ momer ★ﾟ･:*:･｡"
echo ""
