"""
Sartaroshxona Mini App — FastAPI Backend
Serves the Telegram Web App UI and provides REST API endpoints.
"""

import hashlib
import hmac
import json
import os
import sys
import time
import urllib.parse
from pathlib import Path
from typing import Optional

from dotenv import load_dotenv
from fastapi import FastAPI, HTTPException, Request
from fastapi.responses import FileResponse, JSONResponse
from fastapi.staticfiles import StaticFiles
from pydantic import BaseModel

# Load env and ensure database.py is importable
load_dotenv(Path(__file__).parent.parent / ".env")
sys.path.insert(0, str(Path(__file__).parent))
import database as db

BOT_TOKEN = os.getenv("BARBERSHOP_BOT_TOKEN", "")
WEBAPP_DIR = Path(__file__).parent.parent / "webapp"

app = FastAPI()


# ===== initData Validation =====

def validate_init_data(init_data_raw: str) -> Optional[dict]:
    """
    Validate Telegram WebApp initData using HMAC-SHA256.
    Returns parsed user dict if valid, None otherwise.
    """
    if not init_data_raw or not BOT_TOKEN:
        return None

    parsed = dict(urllib.parse.parse_qsl(init_data_raw, keep_blank_values=True))
    received_hash = parsed.pop("hash", None)
    if not received_hash:
        return None

    data_check_string = "\n".join(
        f"{k}={v}" for k, v in sorted(parsed.items())
    )

    secret_key = hmac.new(b"WebAppData", BOT_TOKEN.encode(), hashlib.sha256).digest()
    expected_hash = hmac.new(
        secret_key, data_check_string.encode(), hashlib.sha256
    ).hexdigest()

    if not hmac.compare_digest(expected_hash, received_hash):
        return None

    # Reject tokens older than 24 hours
    auth_date = int(parsed.get("auth_date", 0))
    if time.time() - auth_date > 86400:
        return None

    user_json = parsed.get("user", "{}")
    return json.loads(user_json)


def require_user(init_data_raw: str) -> dict:
    """Validate initData and return the Telegram user dict, or raise 403."""
    tg_user = validate_init_data(init_data_raw)
    if not tg_user:
        raise HTTPException(status_code=403, detail="Invalid or expired initData")
    return tg_user


def get_or_create_client(tg_user: dict) -> dict:
    """Get existing client or auto-register from Telegram user info."""
    telegram_id = tg_user["id"]
    client = db.get_client(telegram_id)
    if not client:
        name = tg_user.get("first_name", "")
        last = tg_user.get("last_name", "")
        if last:
            name = f"{name} {last}"
        db.register_client(telegram_id, name or "User", None)
        client = db.get_client(telegram_id)
    return client


# ===== Request Models =====

class AuthRequest(BaseModel):
    initData: str

class BookRequest(BaseModel):
    initData: str
    date: str
    time: str

class CancelRequest(BaseModel):
    initData: str
    booking_id: int


# ===== API Routes =====

@app.post("/api/auth")
async def auth(req: AuthRequest):
    tg_user = require_user(req.initData)
    client = get_or_create_client(tg_user)
    return {"ok": True, "client": client}


@app.get("/api/slots")
async def get_slots(date: str):
    slots = db.get_available_slots(date)
    return slots


@app.post("/api/book")
async def book(req: BookRequest):
    tg_user = require_user(req.initData)
    client = get_or_create_client(tg_user)
    result = db.create_booking(client["id"], req.date, req.time)
    if result["success"]:
        return {"ok": True, "booking_id": result["booking_id"]}
    raise HTTPException(status_code=409, detail=result["message"])


@app.get("/api/bookings")
async def get_bookings(initData: str):
    tg_user = require_user(initData)
    client = get_or_create_client(tg_user)
    bookings = db.get_client_bookings(client["id"])
    return bookings


@app.post("/api/cancel")
async def cancel(req: CancelRequest):
    tg_user = require_user(req.initData)
    client = get_or_create_client(tg_user)

    # Verify the booking belongs to this user
    bookings = db.get_client_bookings(client["id"])
    if not any(b["id"] == req.booking_id for b in bookings):
        raise HTTPException(status_code=403, detail="Not your booking")

    success = db.cancel_booking(req.booking_id)
    if not success:
        raise HTTPException(status_code=404, detail="Booking not found")
    return {"ok": True}


@app.get("/api/stats")
async def get_stats(initData: str):
    tg_user = require_user(initData)
    client = get_or_create_client(tg_user)
    stats = db.get_client_stats(client["id"])
    return stats


@app.get("/api/schedule")
async def get_schedule():
    return db.get_schedule()


@app.get("/api/location")
async def get_location():
    return db.get_location()


# ===== Static Files =====

if WEBAPP_DIR.exists():
    app.mount("/static", StaticFiles(directory=str(WEBAPP_DIR)), name="static")

@app.get("/style.css")
async def serve_css():
    return FileResponse(str(WEBAPP_DIR / "style.css"), media_type="text/css")

@app.get("/app.js")
async def serve_js():
    return FileResponse(str(WEBAPP_DIR / "app.js"), media_type="application/javascript")

@app.get("/")
async def serve_index():
    return FileResponse(str(WEBAPP_DIR / "index.html"), media_type="text/html")
