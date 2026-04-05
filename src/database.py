"""
Sartaroshxona Bot — Database Module
SQLite database for clients, bookings, and schedule
"""

import sqlite3
from datetime import datetime, timedelta
from pathlib import Path
from typing import Optional, List, Dict, Any

DB_PATH = Path(__file__).parent.parent / "data" / "barbershop.db"

_admin_cache: Optional[set] = None


def get_connection():
    """Get database connection."""
    DB_PATH.parent.mkdir(parents=True, exist_ok=True)
    conn = sqlite3.connect(str(DB_PATH))
    conn.row_factory = sqlite3.Row
    return conn


def init_database():
    """Initialize database tables."""
    conn = get_connection()
    cursor = conn.cursor()
    
    # Clients table (Mijozlar)
    cursor.execute("""
        CREATE TABLE IF NOT EXISTS clients (
            id INTEGER PRIMARY KEY AUTOINCREMENT,
            telegram_id INTEGER UNIQUE NOT NULL,
            name TEXT NOT NULL,
            phone TEXT,
            language TEXT DEFAULT 'uz',
            cashback_balance INTEGER DEFAULT 0,
            total_spent INTEGER DEFAULT 0,
            visit_count INTEGER DEFAULT 0,
            created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
            is_blocked INTEGER DEFAULT 0
        )
    """)
    
    # Admin table (Sartarosh)
    cursor.execute("""
        CREATE TABLE IF NOT EXISTS admins (
            id INTEGER PRIMARY KEY AUTOINCREMENT,
            telegram_id INTEGER UNIQUE NOT NULL,
            name TEXT NOT NULL,
            created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
        )
    """)
    
    # Schedule table (Ish jadvali)
    cursor.execute("""
        CREATE TABLE IF NOT EXISTS schedule (
            id INTEGER PRIMARY KEY AUTOINCREMENT,
            day_of_week INTEGER NOT NULL,  -- 0=Monday, 6=Sunday
            start_time TEXT NOT NULL,       -- "09:00"
            end_time TEXT NOT NULL,         -- "18:00"
            slot_duration INTEGER DEFAULT 30,  -- minutes per appointment
            is_active INTEGER DEFAULT 1
        )
    """)
    
    # Bookings table (Bandlar)
    cursor.execute("""
        CREATE TABLE IF NOT EXISTS bookings (
            id INTEGER PRIMARY KEY AUTOINCREMENT,
            client_id INTEGER NOT NULL,
            booking_date DATE NOT NULL,
            booking_time TEXT NOT NULL,
            service TEXT DEFAULT 'Soch olish',
            price INTEGER DEFAULT 0,
            status TEXT DEFAULT 'active',  -- active, completed, cancelled
            created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
            reminder_sent INTEGER DEFAULT 0,
            reminder_1h_sent INTEGER DEFAULT 0,
            reminder_30m_sent INTEGER DEFAULT 0,
            FOREIGN KEY (client_id) REFERENCES clients(id)
        )
    """)
    # Migration: add columns if they don't exist yet (for existing DBs)
    try:
        cursor.execute("ALTER TABLE bookings ADD COLUMN reminder_1h_sent INTEGER DEFAULT 0")
    except sqlite3.OperationalError:
        pass
    try:
        cursor.execute("ALTER TABLE bookings ADD COLUMN reminder_30m_sent INTEGER DEFAULT 0")
    except sqlite3.OperationalError:
        pass
    
    # Financial records (Moliyaviy yozuvlar)
    cursor.execute("""
        CREATE TABLE IF NOT EXISTS finances (
            id INTEGER PRIMARY KEY AUTOINCREMENT,
            booking_id INTEGER,
            amount INTEGER NOT NULL,
            description TEXT,
            date DATE DEFAULT CURRENT_DATE,
            created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
            FOREIGN KEY (booking_id) REFERENCES bookings(id)
        )
    """)
    
    # Settings table
    cursor.execute("""
        CREATE TABLE IF NOT EXISTS settings (
            key TEXT PRIMARY KEY,
            value TEXT
        )
    """)
    
    # Location table
    cursor.execute("""
        CREATE TABLE IF NOT EXISTS location (
            id INTEGER PRIMARY KEY,
            latitude REAL,
            longitude REAL,
            address TEXT,
            updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
        )
    """)
    
    # Unique index prevents double-booking the same slot (fixes race condition)
    cursor.execute("""
        CREATE UNIQUE INDEX IF NOT EXISTS idx_active_booking_slot
        ON bookings(booking_date, booking_time)
        WHERE status = 'active'
    """)

    conn.commit()
    conn.close()


# ===== CLIENT FUNCTIONS =====

def register_client(telegram_id: int, name: str, phone: str = None) -> Dict[str, Any]:
    """Register a new client."""
    conn = get_connection()
    cursor = conn.cursor()
    
    try:
        cursor.execute(
            "INSERT INTO clients (telegram_id, name, phone) VALUES (?, ?, ?)",
            (telegram_id, name, phone)
        )
        conn.commit()
        return {"success": True, "message": "Ro'yxatdan o'tdingiz! ✅"}
    except sqlite3.IntegrityError:
        return {"success": False, "message": "Siz allaqachon ro'yxatdan o'tgansiz"}
    finally:
        conn.close()


def get_client(telegram_id: int) -> Optional[Dict[str, Any]]:
    """Get client by telegram ID."""
    conn = get_connection()
    cursor = conn.cursor()
    
    cursor.execute("SELECT * FROM clients WHERE telegram_id = ?", (telegram_id,))
    row = cursor.fetchone()
    conn.close()
    
    if row:
        return dict(row)
    return None


def get_all_clients() -> List[Dict[str, Any]]:
    """Get all clients."""
    conn = get_connection()
    cursor = conn.cursor()
    
    cursor.execute("SELECT * FROM clients WHERE is_blocked = 0 ORDER BY name")
    rows = cursor.fetchall()
    conn.close()
    
    return [dict(row) for row in rows]


# ===== ADMIN FUNCTIONS =====

def add_admin(telegram_id: int, name: str) -> bool:
    """Add an admin."""
    global _admin_cache
    conn = get_connection()
    cursor = conn.cursor()

    try:
        cursor.execute(
            "INSERT INTO admins (telegram_id, name) VALUES (?, ?)",
            (telegram_id, name)
        )
        conn.commit()
        _admin_cache = None  # invalidate cache
        return True
    except sqlite3.IntegrityError:
        return False
    finally:
        conn.close()


def is_admin(telegram_id: int) -> bool:
    """Check if user is admin (cached)."""
    global _admin_cache
    if _admin_cache is None:
        conn = get_connection()
        cursor = conn.cursor()
        cursor.execute("SELECT telegram_id FROM admins")
        _admin_cache = {row["telegram_id"] for row in cursor.fetchall()}
        conn.close()
    return telegram_id in _admin_cache


# ===== SCHEDULE FUNCTIONS =====

def set_schedule(day_of_week: int, start_time: str, end_time: str, slot_duration: int = 30):
    """Set working hours for a day."""
    conn = get_connection()
    cursor = conn.cursor()
    
    # Delete existing schedule for this day
    cursor.execute("DELETE FROM schedule WHERE day_of_week = ?", (day_of_week,))
    
    # Insert new schedule
    cursor.execute(
        "INSERT INTO schedule (day_of_week, start_time, end_time, slot_duration) VALUES (?, ?, ?, ?)",
        (day_of_week, start_time, end_time, slot_duration)
    )
    
    conn.commit()
    conn.close()


def get_schedule(day_of_week: int = None) -> List[Dict[str, Any]]:
    """Get schedule for a day or all days."""
    conn = get_connection()
    cursor = conn.cursor()
    
    if day_of_week is not None:
        cursor.execute("SELECT * FROM schedule WHERE day_of_week = ? AND is_active = 1", (day_of_week,))
    else:
        cursor.execute("SELECT * FROM schedule WHERE is_active = 1 ORDER BY day_of_week")
    
    rows = cursor.fetchall()
    conn.close()
    
    return [dict(row) for row in rows]


def get_available_slots(date: str) -> List[str]:
    """Get available time slots for a date."""
    from datetime import datetime
    
    # Parse date
    dt = datetime.strptime(date, "%Y-%m-%d")
    day_of_week = dt.weekday()
    
    # Get schedule for this day
    schedule = get_schedule(day_of_week)
    if not schedule:
        return []
    
    sched = schedule[0]
    start = datetime.strptime(sched["start_time"], "%H:%M")
    end = datetime.strptime(sched["end_time"], "%H:%M")
    duration = sched["slot_duration"]
    
    # Generate all slots
    slots = []
    current = start
    while current < end:
        slots.append(current.strftime("%H:%M"))
        current += timedelta(minutes=duration)
    
    # Get booked slots
    conn = get_connection()
    cursor = conn.cursor()
    cursor.execute(
        "SELECT booking_time FROM bookings WHERE booking_date = ? AND status = 'active'",
        (date,)
    )
    booked = [row["booking_time"] for row in cursor.fetchall()]
    conn.close()
    
    # Return available slots
    available = [s for s in slots if s not in booked]
    return available


# ===== BOOKING FUNCTIONS =====

def create_booking(client_id: int, date: str, time: str, service: str = "Soch olish", price: int = 0) -> Dict[str, Any]:
    """Create a new booking."""
    conn = get_connection()
    cursor = conn.cursor()

    try:
        cursor.execute("BEGIN EXCLUSIVE")
        cursor.execute(
            "SELECT id FROM bookings WHERE booking_date = ? AND booking_time = ? AND status = 'active'",
            (date, time)
        )
        if cursor.fetchone():
            conn.rollback()
            return {"success": False, "message": "Bu vaqt band qilingan"}

        cursor.execute(
            """INSERT INTO bookings (client_id, booking_date, booking_time, service, price)
               VALUES (?, ?, ?, ?, ?)""",
            (client_id, date, time, service, price)
        )
        booking_id = cursor.lastrowid
        conn.commit()
        return {"success": True, "booking_id": booking_id, "message": "Band qilindi! ✅"}
    except sqlite3.IntegrityError:
        conn.rollback()
        return {"success": False, "message": "Bu vaqt band qilingan"}
    finally:
        conn.close()


def get_client_bookings(client_id: int, active_only: bool = True) -> List[Dict[str, Any]]:
    """Get bookings for a client."""
    conn = get_connection()
    cursor = conn.cursor()
    
    if active_only:
        cursor.execute(
            """SELECT * FROM bookings 
               WHERE client_id = ? AND status = 'active' AND booking_date >= date('now')
               ORDER BY booking_date, booking_time""",
            (client_id,)
        )
    else:
        cursor.execute(
            "SELECT * FROM bookings WHERE client_id = ? ORDER BY booking_date DESC, booking_time",
            (client_id,)
        )
    
    rows = cursor.fetchall()
    conn.close()
    
    return [dict(row) for row in rows]


def get_bookings_for_date(date: str) -> List[Dict[str, Any]]:
    """Get all bookings for a date."""
    conn = get_connection()
    cursor = conn.cursor()
    
    cursor.execute(
        """SELECT b.*, c.name as client_name, c.phone as client_phone
           FROM bookings b
           JOIN clients c ON b.client_id = c.id
           WHERE b.booking_date = ? AND b.status = 'active'
           ORDER BY b.booking_time""",
        (date,)
    )
    
    rows = cursor.fetchall()
    conn.close()
    
    return [dict(row) for row in rows]


def cancel_booking(booking_id: int) -> bool:
    """Cancel a booking."""
    conn = get_connection()
    cursor = conn.cursor()
    
    cursor.execute(
        "UPDATE bookings SET status = 'cancelled' WHERE id = ?",
        (booking_id,)
    )
    
    success = cursor.rowcount > 0
    conn.commit()
    conn.close()
    
    return success


def complete_booking(booking_id: int, amount: int) -> bool:
    """Mark booking as completed and log payment."""
    conn = get_connection()
    cursor = conn.cursor()
    
    cursor.execute(
        "UPDATE bookings SET status = 'completed', price = ? WHERE id = ?",
        (amount, booking_id)
    )
    
    # Log to finances
    cursor.execute(
        "INSERT INTO finances (booking_id, amount, description) VALUES (?, ?, ?)",
        (booking_id, amount, "Soch olish")
    )
    
    conn.commit()
    conn.close()
    return True


def get_pending_reminders_1h() -> List[Dict[str, Any]]:
    """Get bookings that need 1-hour reminders."""
    conn = get_connection()
    cursor = conn.cursor()
    
    # Get bookings in 55-65 minutes that haven't had 1h reminder
    cursor.execute(
        """SELECT b.*, c.telegram_id, c.name as client_name, c.language
           FROM bookings b
           JOIN clients c ON b.client_id = c.id
           WHERE b.status = 'active'
           AND b.reminder_1h_sent = 0
           AND b.booking_date = date('now')
           AND time(b.booking_time) BETWEEN time('now', '+55 minutes') AND time('now', '+65 minutes')"""
    )
    
    rows = cursor.fetchall()
    conn.close()
    
    return [dict(row) for row in rows]


def get_pending_reminders_30m() -> List[Dict[str, Any]]:
    """Get bookings that need 30-minute reminders."""
    conn = get_connection()
    cursor = conn.cursor()
    
    # Get bookings in 25-35 minutes that haven't had 30m reminder (independent of 1h)
    cursor.execute(
        """SELECT b.*, c.telegram_id, c.name as client_name, c.language
           FROM bookings b
           JOIN clients c ON b.client_id = c.id
           WHERE b.status = 'active'
           AND b.reminder_30m_sent = 0
           AND b.booking_date = date('now')
           AND time(b.booking_time) BETWEEN time('now', '+25 minutes') AND time('now', '+35 minutes')"""
    )
    
    rows = cursor.fetchall()
    conn.close()
    
    return [dict(row) for row in rows]


def mark_reminder_sent(booking_id: int, reminder_type: int = 1):
    """Mark reminder as sent. reminder_type: 1 = 1h, 2 = 30m"""
    conn = get_connection()
    cursor = conn.cursor()

    if reminder_type == 1:
        cursor.execute("UPDATE bookings SET reminder_1h_sent = 1 WHERE id = ?", (booking_id,))
    elif reminder_type == 2:
        cursor.execute("UPDATE bookings SET reminder_30m_sent = 1 WHERE id = ?", (booking_id,))

    conn.commit()
    conn.close()


# ===== CASHBACK FUNCTIONS =====

def get_cashback_balance(client_id: int) -> int:
    """Get client's cashback balance."""
    conn = get_connection()
    cursor = conn.cursor()
    
    cursor.execute("SELECT cashback_balance FROM clients WHERE id = ?", (client_id,))
    row = cursor.fetchone()
    conn.close()
    
    return row["cashback_balance"] if row else 0


def add_cashback(client_id: int, amount: int, cashback_percent: int = 10) -> Dict[str, Any]:
    """Add cashback after payment. Returns cashback earned."""
    cashback_earned = int(amount * cashback_percent / 100)
    
    conn = get_connection()
    cursor = conn.cursor()
    
    cursor.execute(
        """UPDATE clients 
           SET cashback_balance = cashback_balance + ?,
               total_spent = total_spent + ?,
               visit_count = visit_count + 1
           WHERE id = ?""",
        (cashback_earned, amount, client_id)
    )
    
    conn.commit()
    conn.close()
    
    return {
        "cashback_earned": cashback_earned,
        "percent": cashback_percent
    }


def use_cashback(client_id: int, amount: int) -> Dict[str, Any]:
    """Use cashback for payment. Returns amount used."""
    balance = get_cashback_balance(client_id)
    
    # Can't use more than balance or more than payment amount
    use_amount = min(balance, amount)
    
    if use_amount <= 0:
        return {"used": 0, "remaining_balance": balance}
    
    conn = get_connection()
    cursor = conn.cursor()
    
    cursor.execute(
        "UPDATE clients SET cashback_balance = cashback_balance - ? WHERE id = ?",
        (use_amount, client_id)
    )
    
    conn.commit()
    conn.close()
    
    return {
        "used": use_amount,
        "remaining_balance": balance - use_amount,
        "discount_percent": int(use_amount / amount * 100) if amount > 0 else 0
    }


def get_client_stats(client_id: int) -> Dict[str, Any]:
    """Get client statistics."""
    conn = get_connection()
    cursor = conn.cursor()
    
    cursor.execute(
        """SELECT cashback_balance, total_spent, visit_count 
           FROM clients WHERE id = ?""",
        (client_id,)
    )
    row = cursor.fetchone()
    conn.close()
    
    if row:
        return {
            "cashback_balance": row["cashback_balance"],
            "total_spent": row["total_spent"],
            "visit_count": row["visit_count"]
        }
    return {"cashback_balance": 0, "total_spent": 0, "visit_count": 0}


# ===== FINANCIAL FUNCTIONS =====

def get_earnings(days: int = 30) -> Dict[str, Any]:
    """Get earnings for a period."""
    conn = get_connection()
    cursor = conn.cursor()
    
    cursor.execute(
        """SELECT SUM(amount) as total, COUNT(*) as count
           FROM finances
           WHERE date >= date('now', ?)""",
        (f'-{days} days',)
    )
    
    row = cursor.fetchone()
    conn.close()
    
    return {
        "total": row["total"] or 0,
        "count": row["count"] or 0,
        "period_days": days
    }


def get_daily_earnings(date: str = None) -> int:
    """Get earnings for a specific date."""
    if date is None:
        date = datetime.now().strftime("%Y-%m-%d")
    
    conn = get_connection()
    cursor = conn.cursor()
    
    cursor.execute(
        "SELECT SUM(amount) as total FROM finances WHERE date = ?",
        (date,)
    )
    
    row = cursor.fetchone()
    conn.close()
    
    return row["total"] or 0


# ===== LOCATION FUNCTIONS =====

def set_location(latitude: float, longitude: float, address: str = None):
    """Save barbershop location."""
    conn = get_connection()
    cursor = conn.cursor()
    
    # Delete old location
    cursor.execute("DELETE FROM location")
    
    # Insert new location
    cursor.execute(
        "INSERT INTO location (id, latitude, longitude, address) VALUES (1, ?, ?, ?)",
        (latitude, longitude, address)
    )
    
    conn.commit()
    conn.close()


def get_location() -> Optional[Dict[str, Any]]:
    """Get barbershop location."""
    conn = get_connection()
    cursor = conn.cursor()
    
    cursor.execute("SELECT latitude, longitude, address FROM location WHERE id = 1")
    row = cursor.fetchone()
    conn.close()
    
    if row:
        return {
            "latitude": row["latitude"],
            "longitude": row["longitude"],
            "address": row["address"]
        }
    return None


# Initialize on import
init_database()
