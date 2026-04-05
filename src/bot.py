#!/usr/bin/env python3
"""
Sartaroshxona Bot — Main Bot File
Telegram bot for barbershop booking and management
"""

import os
import re
import logging
from datetime import datetime, timedelta
from telegram import Update, InlineKeyboardButton, InlineKeyboardMarkup, ReplyKeyboardMarkup, KeyboardButton, WebAppInfo
from telegram.ext import (
    Application, CommandHandler, MessageHandler, CallbackQueryHandler,
    ConversationHandler, filters, ContextTypes
)

import database as db
import messages as msg

# Logging
logging.basicConfig(
    format='%(asctime)s - %(name)s - %(levelname)s - %(message)s',
    level=logging.INFO
)
logger = logging.getLogger(__name__)

# States for conversation
REGISTER_NAME, REGISTER_PHONE = range(2)
BOOK_DATE, BOOK_TIME = range(2, 4)
CANCEL_ID = range(4, 5)
ADMIN_SCHEDULE_DAY, ADMIN_SCHEDULE_TIME = range(5, 7)


# ===== HELPER FUNCTIONS =====

def get_main_keyboard(is_admin: bool = False):
    """Get main menu keyboard."""
    webapp_url = os.getenv("WEBAPP_URL", "").strip()

    keyboard = []

    if webapp_url:
        keyboard.append([KeyboardButton("🌐 Online band qilish", web_app=WebAppInfo(url=webapp_url))])

    keyboard += [
        [msg.BTN_BOOK, msg.BTN_MY_BOOKINGS],
        [msg.BTN_CASHBACK, msg.BTN_LOCATION],
        [msg.BTN_CONTACT, msg.BTN_HELP]
    ]

    if is_admin:
        keyboard.append(["👨‍💼 Admin panel"])

    return ReplyKeyboardMarkup(keyboard, resize_keyboard=True)


def get_admin_keyboard():
    """Get admin menu keyboard."""
    keyboard = [
        [msg.BTN_ADMIN_TODAY, msg.BTN_ADMIN_EARNINGS],
        [msg.BTN_ADMIN_SCHEDULE, msg.BTN_ADMIN_LOCATION],
        [msg.BTN_ADMIN_CANCEL, msg.BTN_BACK]
    ]
    return ReplyKeyboardMarkup(keyboard, resize_keyboard=True)


def get_date_keyboard(days: int = 7):
    """Get date selection keyboard."""
    buttons = []
    today = datetime.now()
    
    for i in range(days):
        date = today + timedelta(days=i)
        date_str = date.strftime("%Y-%m-%d")
        day_name = msg.DAYS[date.weekday()]
        label = f"{date.strftime('%d.%m')} ({day_name})"
        buttons.append([InlineKeyboardButton(label, callback_data=f"date_{date_str}")])
    
    buttons.append([InlineKeyboardButton(msg.BTN_BACK, callback_data="back")])
    return InlineKeyboardMarkup(buttons)


def get_time_keyboard(date: str):
    """Get time slot keyboard."""
    slots = db.get_available_slots(date)
    
    if not slots:
        return None
    
    # Create rows of 4 buttons
    buttons = []
    row = []
    for slot in slots:
        row.append(InlineKeyboardButton(slot, callback_data=f"time_{slot}"))
        if len(row) == 4:
            buttons.append(row)
            row = []
    if row:
        buttons.append(row)
    
    buttons.append([InlineKeyboardButton(msg.BTN_BACK, callback_data="back_to_date")])
    return InlineKeyboardMarkup(buttons)


# ===== COMMAND HANDLERS =====

async def start(update: Update, context: ContextTypes.DEFAULT_TYPE):
    """Start command - register or show menu."""
    user = update.effective_user
    client = db.get_client(user.id)
    
    if client:
        # Already registered
        is_admin = db.is_admin(user.id)
        await update.message.reply_text(
            msg.MAIN_MENU,
            reply_markup=get_main_keyboard(is_admin),
            parse_mode='Markdown'
        )
    else:
        # Start registration
        await update.message.reply_text(msg.REGISTER_START, parse_mode='Markdown')
        return REGISTER_NAME


async def register_name(update: Update, context: ContextTypes.DEFAULT_TYPE):
    """Handle name input during registration."""
    context.user_data['name'] = update.message.text
    
    # Create keyboard with phone share button
    keyboard = ReplyKeyboardMarkup(
        [[KeyboardButton(msg.BTN_SHARE_PHONE, request_contact=True)]],
        resize_keyboard=True,
        one_time_keyboard=True
    )
    
    await update.message.reply_text(
        msg.REGISTER_PHONE,
        reply_markup=keyboard,
        parse_mode='Markdown'
    )
    return REGISTER_PHONE


async def register_phone(update: Update, context: ContextTypes.DEFAULT_TYPE):
    """Handle phone input during registration."""
    user = update.effective_user
    name = context.user_data.get('name', user.first_name)

    # Get phone from contact or text
    if update.message.contact:
        phone = update.message.contact.phone_number
    elif update.message.text == '/skip':
        phone = None
    else:
        raw = update.message.text.strip()
        if not re.match(r'^\+?[\d\s\-]{7,15}$', raw):
            await update.message.reply_text("❌ Noto'g'ri telefon raqam. Qaytadan kiriting yoki /skip yuboring.")
            return REGISTER_PHONE
        phone = raw
    
    result = db.register_client(user.id, name, phone)
    
    is_admin = db.is_admin(user.id)
    await update.message.reply_text(
        msg.REGISTER_SUCCESS,
        reply_markup=get_main_keyboard(is_admin),
        parse_mode='Markdown'
    )
    return ConversationHandler.END


async def book(update: Update, context: ContextTypes.DEFAULT_TYPE):
    """Start booking process."""
    user = update.effective_user
    client = db.get_client(user.id)
    
    if not client:
        await update.message.reply_text(msg.ERROR_NOT_REGISTERED)
        return
    
    await update.message.reply_text(
        msg.BOOKING_SELECT_DATE,
        reply_markup=get_date_keyboard(),
        parse_mode='Markdown'
    )


async def book_date_callback(update: Update, context: ContextTypes.DEFAULT_TYPE):
    """Handle date selection."""
    query = update.callback_query
    await query.answer()
    
    if query.data == "back":
        await query.edit_message_text(msg.MAIN_MENU, parse_mode='Markdown')
        return
    
    date = query.data.replace("date_", "")
    context.user_data['booking_date'] = date
    
    keyboard = get_time_keyboard(date)
    if keyboard is None:
        await query.edit_message_text(msg.BOOKING_NO_SLOTS, parse_mode='Markdown')
        return
    
    # Format date for display
    dt = datetime.strptime(date, "%Y-%m-%d")
    date_display = f"{dt.strftime('%d.%m.%Y')} ({msg.DAYS[dt.weekday()]})"
    
    await query.edit_message_text(
        msg.BOOKING_SELECT_TIME.format(date=date_display),
        reply_markup=keyboard,
        parse_mode='Markdown'
    )


async def book_time_callback(update: Update, context: ContextTypes.DEFAULT_TYPE):
    """Handle time selection and create booking."""
    query = update.callback_query
    await query.answer()
    
    if query.data == "back_to_date":
        await query.edit_message_text(
            msg.BOOKING_SELECT_DATE,
            reply_markup=get_date_keyboard(),
            parse_mode='Markdown'
        )
        return
    
    time = query.data.replace("time_", "")
    date = context.user_data.get('booking_date')

    if not date:
        await query.edit_message_text(msg.BOOKING_SELECT_DATE, reply_markup=get_date_keyboard(), parse_mode='Markdown')
        return

    user = update.effective_user
    client = db.get_client(user.id)
    
    result = db.create_booking(client['id'], date, time)
    
    if result['success']:
        dt = datetime.strptime(date, "%Y-%m-%d")
        date_display = f"{dt.strftime('%d.%m.%Y')} ({msg.DAYS[dt.weekday()]})"
        
        await query.edit_message_text(
            msg.BOOKING_CONFIRM.format(date=date_display, time=time),
            parse_mode='Markdown'
        )
    else:
        await query.edit_message_text(msg.BOOKING_SLOT_TAKEN, parse_mode='Markdown')


async def my_bookings(update: Update, context: ContextTypes.DEFAULT_TYPE):
    """Show user's bookings."""
    user = update.effective_user
    client = db.get_client(user.id)
    
    if not client:
        await update.message.reply_text(msg.ERROR_NOT_REGISTERED)
        return
    
    bookings = db.get_client_bookings(client['id'])
    
    if not bookings:
        await update.message.reply_text(msg.MY_BOOKINGS_EMPTY, parse_mode='Markdown')
        return
    
    text = msg.MY_BOOKINGS_HEADER
    for i, b in enumerate(bookings, 1):
        dt = datetime.strptime(b['booking_date'], "%Y-%m-%d")
        date_display = f"{dt.strftime('%d.%m.%Y')} ({msg.DAYS[dt.weekday()]})"
        
        text += msg.MY_BOOKINGS_ITEM.format(
            num=i,
            date=date_display,
            time=b['booking_time'],
            service=b['service'],
            id=b['id']
        )
    
    await update.message.reply_text(text, parse_mode='Markdown')


async def cancel(update: Update, context: ContextTypes.DEFAULT_TYPE):
    """Start cancel process."""
    user = update.effective_user
    client = db.get_client(user.id)
    
    if not client:
        await update.message.reply_text(msg.ERROR_NOT_REGISTERED)
        return
    
    bookings = db.get_client_bookings(client['id'])
    
    if not bookings:
        await update.message.reply_text(msg.MY_BOOKINGS_EMPTY, parse_mode='Markdown')
        return
    
    # Show bookings and ask for ID
    text = msg.MY_BOOKINGS_HEADER
    for i, b in enumerate(bookings, 1):
        dt = datetime.strptime(b['booking_date'], "%Y-%m-%d")
        date_display = f"{dt.strftime('%d.%m.%Y')}"
        text += f"{i}. 📅 {date_display} | 🕐 {b['booking_time']} | 🆔 {b['id']}\n"
    
    text += "\n" + msg.CANCEL_SELECT
    await update.message.reply_text(text, parse_mode='Markdown')
    return CANCEL_ID


async def cancel_id(update: Update, context: ContextTypes.DEFAULT_TYPE):
    """Handle cancel ID input."""
    try:
        booking_id = int(update.message.text)
    except ValueError:
        await update.message.reply_text(msg.CANCEL_NOT_FOUND)
        return ConversationHandler.END
    
    user = update.effective_user
    client = db.get_client(user.id)
    
    # Verify booking belongs to user
    bookings = db.get_client_bookings(client['id'])
    if not any(b['id'] == booking_id for b in bookings):
        await update.message.reply_text(msg.CANCEL_NOT_FOUND)
        return ConversationHandler.END
    
    success = db.cancel_booking(booking_id)
    
    if success:
        await update.message.reply_text(
            msg.CANCEL_SUCCESS.format(id=booking_id),
            parse_mode='Markdown'
        )
    else:
        await update.message.reply_text(msg.CANCEL_FAILED)
    
    return ConversationHandler.END


async def help_command(update: Update, context: ContextTypes.DEFAULT_TYPE):
    """Show help."""
    await update.message.reply_text(msg.HELP, parse_mode='Markdown')


async def cashback(update: Update, context: ContextTypes.DEFAULT_TYPE):
    """Show cashback balance."""
    user = update.effective_user
    client = db.get_client(user.id)
    
    if not client:
        await update.message.reply_text(msg.ERROR_NOT_REGISTERED)
        return
    
    stats = db.get_client_stats(client['id'])
    
    await update.message.reply_text(
        msg.CASHBACK_BALANCE.format(
            balance=stats['cashback_balance'],
            total=stats['total_spent'],
            visits=stats['visit_count']
        ),
        parse_mode='Markdown'
    )


async def contact(update: Update, context: ContextTypes.DEFAULT_TYPE):
    """Show barber contact info."""
    # Get barber info from settings or hardcode
    # TODO: Make this configurable via admin panel
    barber_name = os.getenv("BARBER_NAME", "Sartarosh")
    barber_phone = os.getenv("BARBER_PHONE", "+998901234567")
    barber_address = os.getenv("BARBER_ADDRESS", "Manzil ko'rsatilmagan")
    
    await update.message.reply_text(
        msg.BARBER_CONTACT.format(
            name=barber_name,
            phone=barber_phone,
            address=barber_address
        ),
        parse_mode='Markdown'
    )


async def location(update: Update, context: ContextTypes.DEFAULT_TYPE):
    """Send barbershop location."""
    loc = db.get_location()
    
    if not loc:
        barber_address = os.getenv("BARBER_ADDRESS", "Manzil ko'rsatilmagan")
        await update.message.reply_text(
            msg.LOCATION_INFO.format(address=barber_address),
            parse_mode='Markdown'
        )
        return
    
    # Send address text
    address = loc.get('address') or os.getenv("BARBER_ADDRESS", "")
    if address:
        await update.message.reply_text(
            msg.LOCATION_INFO.format(address=address),
            parse_mode='Markdown'
        )
    
    # Send actual location
    await update.message.reply_location(
        latitude=loc['latitude'],
        longitude=loc['longitude']
    )


async def admin_set_location(update: Update, context: ContextTypes.DEFAULT_TYPE):
    """Handle location setting by admin."""
    user = update.effective_user
    
    if not db.is_admin(user.id):
        return
    
    if update.message.location:
        # Save location
        db.set_location(
            latitude=update.message.location.latitude,
            longitude=update.message.location.longitude,
            address=os.getenv("BARBER_ADDRESS", "")
        )
        await update.message.reply_text(msg.ADMIN_LOCATION_SAVED)
    else:
        await update.message.reply_text(msg.ADMIN_SET_LOCATION, parse_mode='Markdown')


# ===== ADMIN HANDLERS =====

async def admin_panel(update: Update, context: ContextTypes.DEFAULT_TYPE):
    """Show admin panel."""
    user = update.effective_user
    
    if not db.is_admin(user.id):
        await update.message.reply_text(msg.ERROR_ADMIN_ONLY)
        return
    
    await update.message.reply_text(
        msg.ADMIN_MENU,
        reply_markup=get_admin_keyboard(),
        parse_mode='Markdown'
    )


async def admin_today(update: Update, context: ContextTypes.DEFAULT_TYPE):
    """Show today's bookings."""
    user = update.effective_user
    
    if not db.is_admin(user.id):
        await update.message.reply_text(msg.ERROR_ADMIN_ONLY)
        return
    
    today = datetime.now().strftime("%Y-%m-%d")
    bookings = db.get_bookings_for_date(today)
    
    date_display = datetime.now().strftime("%d.%m.%Y")
    
    if not bookings:
        await update.message.reply_text(
            msg.ADMIN_TODAY_HEADER.format(date=date_display) + "\n" + msg.ADMIN_TODAY_EMPTY,
            parse_mode='Markdown'
        )
        return
    
    text = msg.ADMIN_TODAY_HEADER.format(date=date_display)
    for i, b in enumerate(bookings, 1):
        text += msg.ADMIN_TODAY_ITEM.format(
            num=i,
            time=b['booking_time'],
            client_name=b['client_name'],
            phone=b['client_phone'] or "—",
            id=b['id']
        )
    
    await update.message.reply_text(text, parse_mode='Markdown')


async def admin_earnings(update: Update, context: ContextTypes.DEFAULT_TYPE):
    """Show earnings report."""
    user = update.effective_user
    
    if not db.is_admin(user.id):
        await update.message.reply_text(msg.ERROR_ADMIN_ONLY)
        return
    
    earnings = db.get_earnings(30)
    avg = earnings['total'] // 30 if earnings['total'] else 0
    
    await update.message.reply_text(
        msg.ADMIN_EARNINGS.format(
            days=earnings['period_days'],
            total=earnings['total'],
            count=earnings['count'],
            avg=avg
        ),
        parse_mode='Markdown'
    )


async def handle_message(update: Update, context: ContextTypes.DEFAULT_TYPE):
    """Handle text messages (button presses)."""
    text = update.message.text
    user = update.effective_user
    
    if text == msg.BTN_BOOK:
        await book(update, context)
    elif text == msg.BTN_MY_BOOKINGS:
        await my_bookings(update, context)
    elif text == msg.BTN_CANCEL:
        return await cancel(update, context)
    elif text == msg.BTN_HELP:
        await help_command(update, context)
    elif text == msg.BTN_CASHBACK:
        await cashback(update, context)
    elif text == msg.BTN_CONTACT:
        await contact(update, context)
    elif text == msg.BTN_LOCATION:
        await location(update, context)
    elif text == "👨‍💼 Admin panel":
        await admin_panel(update, context)
    elif text == msg.BTN_ADMIN_TODAY:
        await admin_today(update, context)
    elif text == msg.BTN_ADMIN_EARNINGS:
        await admin_earnings(update, context)
    elif text == msg.BTN_ADMIN_LOCATION:
        await admin_set_location(update, context)
    elif text == msg.BTN_BACK:
        is_admin = db.is_admin(user.id)
        await update.message.reply_text(
            msg.MAIN_MENU,
            reply_markup=get_main_keyboard(is_admin),
            parse_mode='Markdown'
        )


# ===== REMINDER JOB =====

async def send_reminders(context: ContextTypes.DEFAULT_TYPE):
    """Send reminders for upcoming bookings (1h and 30m before)."""
    
    # 1-hour reminders
    reminders_1h = db.get_pending_reminders_1h()
    for r in reminders_1h:
        try:
            dt = datetime.strptime(r['booking_date'], "%Y-%m-%d")
            date_display = f"{dt.strftime('%d.%m.%Y')} ({msg.DAYS[dt.weekday()]})"
            
            # Choose language
            if r.get('language') == 'ru':
                text = msg.REMINDER_1H_RU.format(date=date_display, time=r['booking_time'])
            else:
                text = msg.REMINDER_1H.format(date=date_display, time=r['booking_time'])
            
            await context.bot.send_message(
                chat_id=r['telegram_id'],
                text=text,
                parse_mode='Markdown'
            )
            
            db.mark_reminder_sent(r['id'], 1)
            logger.info(f"1h reminder sent for booking {r['id']}")
        except Exception as e:
            logger.error(f"Failed to send 1h reminder: {e}")
    
    # 30-minute reminders
    reminders_30m = db.get_pending_reminders_30m()
    for r in reminders_30m:
        try:
            dt = datetime.strptime(r['booking_date'], "%Y-%m-%d")
            date_display = f"{dt.strftime('%d.%m.%Y')} ({msg.DAYS[dt.weekday()]})"
            
            # Choose language
            if r.get('language') == 'ru':
                text = msg.REMINDER_30M_RU.format(date=date_display, time=r['booking_time'])
            else:
                text = msg.REMINDER_30M.format(date=date_display, time=r['booking_time'])
            
            await context.bot.send_message(
                chat_id=r['telegram_id'],
                text=text,
                parse_mode='Markdown'
            )
            
            db.mark_reminder_sent(r['id'], 2)
            logger.info(f"30m reminder sent for booking {r['id']}")
        except Exception as e:
            logger.error(f"Failed to send 30m reminder: {e}")


def build_app():
    """Build and return the configured Application (without starting polling)."""
    token = os.getenv("BARBERSHOP_BOT_TOKEN")

    if not token:
        logger.error("BARBERSHOP_BOT_TOKEN not set!")
        raise RuntimeError("BARBERSHOP_BOT_TOKEN environment variable not set")

    app = Application.builder().token(token).build()

    # Registration conversation
    register_conv = ConversationHandler(
        entry_points=[CommandHandler("start", start)],
        states={
            REGISTER_NAME: [MessageHandler(filters.TEXT & ~filters.COMMAND, register_name)],
            REGISTER_PHONE: [
                MessageHandler(filters.TEXT & ~filters.COMMAND, register_phone),
                CommandHandler("skip", register_phone)
            ],
        },
        fallbacks=[CommandHandler("start", start)]
    )

    # Cancel conversation
    cancel_conv = ConversationHandler(
        entry_points=[CommandHandler("cancel", cancel)],
        states={
            CANCEL_ID: [MessageHandler(filters.TEXT & ~filters.COMMAND, cancel_id)],
        },
        fallbacks=[]
    )

    # Add handlers
    app.add_handler(register_conv)
    app.add_handler(cancel_conv)
    app.add_handler(CommandHandler("book", book))
    app.add_handler(CommandHandler("mybookings", my_bookings))
    app.add_handler(CommandHandler("help", help_command))
    app.add_handler(CallbackQueryHandler(book_date_callback, pattern="^date_|^back$"))
    app.add_handler(CallbackQueryHandler(book_time_callback, pattern="^time_|^back_to_date$"))
    app.add_handler(MessageHandler(filters.TEXT & ~filters.COMMAND, handle_message))
    app.add_handler(MessageHandler(filters.LOCATION, admin_set_location))

    # Reminder job (check every minute)
    app.job_queue.run_repeating(send_reminders, interval=60, first=10)

    return app


def main():
    """Run the bot standalone."""
    logger.info("Bot starting...")
    print("Sartaroshxona Bot ishga tushdi!")
    build_app().run_polling()


if __name__ == "__main__":
    main()
