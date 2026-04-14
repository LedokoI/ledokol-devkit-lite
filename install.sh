#!/usr/bin/env bash

echo ""
echo "  =============================================="
echo "   Ledokol DevKit Lite"
echo "   8 skills, no API calls, small models"
echo "  =============================================="
echo ""

# Check Node.js
if ! command -v node &>/dev/null; then
    echo "  [X] Node.js not found."
    echo "      Install: https://nodejs.org"
    echo "      macOS:   brew install node"
    echo "      Linux:   sudo apt install nodejs npm"
    exit 1
fi
echo "  [OK] Node.js: $(which node) ($(node -v))"

# Install
echo ""
echo "  Installing dependencies..."
cd "$(dirname "$0")"
npm install --silent 2>/dev/null || npm install
if [ $? -ne 0 ]; then
    echo "  [X] npm install failed"
    exit 1
fi
echo "  [OK] Dependencies installed"

# Show config
IDX_PATH="$(cd "$(dirname "$0")" && pwd)/index.js"
NODE_PATH="$(which node)"

echo ""
echo "  =============================================="
echo "   Last step — paste this into LM Studio:"
echo "   Program tab, Edit mcp.json"
echo "  =============================================="
echo ""
echo "  {"
echo "    \"mcpServers\": {"
echo "      \"ledokol-devkit-lite\": {"
echo "        \"command\": \"$NODE_PATH\","
echo "        \"args\": [\"$IDX_PATH\"]"
echo "      }"
echo "    }"
echo "  }"
echo ""
echo "  Then: Ctrl+S (Cmd+S on Mac), Developer tab, Start Server"
echo ""
echo "  System prompts:"
echo "    claude-mode-lite.txt      — everyday (compact)"
echo "    claude-code-mode-lite.txt — programming (compact)"
echo "    Copy contents into LM Studio System Prompt field."
echo ""
echo "  Commands:"
echo "    //lcoder  //lrev  //lsecu  //lplan"
echo "    //lmanager  //lsave  //lrecall  //lcompact"
echo ""
