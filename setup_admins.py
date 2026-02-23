#!/usr/bin/env python3
"""
Setup script to initialize admins for the barbershop bot.
Run this once after configuring .env
"""

import os
import sys
from pathlib import Path
from dotenv import load_dotenv

# Load environment variables
env_path = Path(__file__).parent / ".env"
load_dotenv(env_path)

# Add src to path
sys.path.insert(0, str(Path(__file__).parent / "src"))

import database as db

def setup_admins():
    """Add admins from environment variables."""
    
    # Primary admin (Abdulhamid)
    admin1_id = os.getenv("ADMIN_TELEGRAM_ID")
    if admin1_id:
        admin1_id = int(admin1_id)
        if db.add_admin(admin1_id, "Abdulhamid"):
            print(f"✅ Admin added: Abdulhamid ({admin1_id})")
        else:
            print(f"ℹ️  Admin already exists: Abdulhamid ({admin1_id})")
    
    # Secondary admin (Bilol - the barber)
    admin2_id = os.getenv("ADMIN_TELEGRAM_ID_2")
    if admin2_id:
        admin2_id = int(admin2_id)
        barber_name = os.getenv("BARBER_NAME", "Bilol")
        if db.add_admin(admin2_id, barber_name):
            print(f"✅ Admin added: {barber_name} ({admin2_id})")
        else:
            print(f"ℹ️  Admin already exists: {barber_name} ({admin2_id})")


def setup_default_schedule():
    """Set up default working hours."""
    # Default: Monday-Saturday 09:00-19:00, closed Sunday
    for day in range(6):  # Mon-Sat
        db.set_schedule(day, "09:00", "19:00", 30)
        print(f"✅ Schedule set for day {day}: 09:00-19:00")
    
    print("ℹ️  Sunday is closed (no schedule)")


if __name__ == "__main__":
    print("🔧 Setting up Barbershop Bot...\n")
    
    print("📋 Adding admins...")
    setup_admins()
    
    print("\n📅 Setting up default schedule...")
    setup_default_schedule()
    
    print("\n✅ Setup complete!")
    print("\nTo start the bot:")
    print("  cd src && python bot.py")
