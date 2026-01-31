#!/bin/bash
# Setup script for Sartaroshxona Bot

echo "💈 Sartaroshxona Bot Setup"
echo "========================="

# Check Python
if ! command -v python3 &> /dev/null; then
    echo "❌ Python 3 not found. Please install Python 3.8+"
    exit 1
fi

# Install dependencies
echo "📦 Installing dependencies..."
pip3 install -r requirements.txt

# Check for .env
if [ ! -f .env ]; then
    echo ""
    echo "⚠️ .env file not found!"
    echo "1. Copy .env.example to .env"
    echo "2. Get a bot token from @BotFather on Telegram"
    echo "3. Add your token to .env"
    echo ""
    cp .env.example .env
    echo "Created .env from template. Please edit it."
    exit 1
fi

echo ""
echo "✅ Setup complete!"
echo "Run: python3 src/bot.py"
