#!/bin/bash
# Start the barbershop bot

cd "$(dirname "$0")"

# Load environment
set -a
source .env
set +a

# Run bot
cd src
python3 bot.py
