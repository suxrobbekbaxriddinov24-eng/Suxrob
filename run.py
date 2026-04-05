"""
Sartaroshxona — Concurrent launcher
Runs both the Telegram bot and FastAPI web server together.
"""

import asyncio
import os
import sys
from pathlib import Path

from dotenv import load_dotenv

# Load .env before anything else
load_dotenv(Path(__file__).parent / ".env")

# Ensure src/ is on the path
sys.path.insert(0, str(Path(__file__).parent / "src"))


async def run_bot():
    from bot import build_app
    app = build_app()
    async with app:
        await app.start()
        await app.updater.start_polling()
        print("Bot running...")
        await asyncio.Event().wait()  # run forever until cancelled


async def run_fastapi():
    import uvicorn
    sys.path.insert(0, str(Path(__file__).parent / "src"))
    from webapp import app as fastapi_app
    port = int(os.getenv("WEBAPP_PORT", 8000))
    config = uvicorn.Config(fastapi_app, host="0.0.0.0", port=port, log_level="warning")
    server = uvicorn.Server(config)
    print(f"Mini App running on http://localhost:{port}")
    await server.serve()


async def main():
    print("Sartaroshxona starting...")
    await asyncio.gather(run_bot(), run_fastapi())


if __name__ == "__main__":
    try:
        asyncio.run(main())
    except KeyboardInterrupt:
        print("\n🛑 Stopped.")
