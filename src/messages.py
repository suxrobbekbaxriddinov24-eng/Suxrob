"""
Sartaroshxona Bot — Uzbek Messages
All user-facing text in O'zbek tili
"""

# ===== GENERAL =====

WELCOME = """
💈 *Sartaroshxonaga xush kelibsiz!*

Men sizga soch olish vaqtini band qilishda yordam beraman.

Boshlash uchun /start buyrug'ini yuboring.
"""

MAIN_MENU = """
💈 *Asosiy menyu*

Quyidagi tugmalardan birini tanlang:
"""

HELP = """
💈 *Yordam*

*Buyruqlar:*
/start - Boshlash
/book - Vaqt band qilish
/mybookings - Mening bandlarim
/cancel - Bandni bekor qilish
/help - Yordam

*Savol bo'lsa:* Sartaroshga murojaat qiling.
"""

# ===== REGISTRATION =====

REGISTER_START = "📝 *Ro'yxatdan o'tish*\n\nIsmingizni kiriting:"
REGISTER_START_RU = "📝 *Регистрация*\n\nВведите ваше имя:"

REGISTER_PHONE = "📱 Telefon raqamingizni yuboring:\n\nQuyidagi tugmani bosing 👇"
REGISTER_PHONE_RU = "📱 Отправьте ваш номер телефона:\n\nНажмите кнопку ниже 👇"

REGISTER_SUCCESS = "✅ *Ro'yxatdan o'tdingiz!*\n\nEndi siz vaqt band qila olasiz."
REGISTER_SUCCESS_RU = "✅ *Вы зарегистрированы!*\n\nТеперь вы можете записаться."

REGISTER_EXISTS = "ℹ️ Siz allaqachon ro'yxatdan o'tgansiz."
REGISTER_EXISTS_RU = "ℹ️ Вы уже зарегистрированы."

BTN_SHARE_PHONE = "📱 Telefon raqamni yuborish"
BTN_SHARE_PHONE_RU = "📱 Отправить номер телефона"

# ===== BOOKING =====

BOOKING_SELECT_DATE = "📅 *Kunni tanlang:*"

BOOKING_SELECT_TIME = "🕐 *Vaqtni tanlang:*\n\n{date} kuni bo'sh vaqtlar:"

BOOKING_NO_SLOTS = "😔 Bu kunda bo'sh vaqt yo'q.\n\nBoshqa kunni tanlang."

BOOKING_CONFIRM = """
✅ *Band qilindi!*

📅 Sana: {date}
🕐 Vaqt: {time}
💈 Xizmat: Soch olish

Eslatma: 1 soat oldin sizga xabar yuboriladi.
"""

BOOKING_FAILED = "❌ Band qilishda xatolik. Iltimos, qaytadan urinib ko'ring."

BOOKING_SLOT_TAKEN = "❌ Bu vaqt allaqachon band qilingan. Boshqa vaqtni tanlang."

# ===== MY BOOKINGS =====

MY_BOOKINGS_HEADER = "📋 *Mening bandlarim:*\n"

MY_BOOKINGS_EMPTY = "📭 Sizda hozircha band yo'q.\n\nVaqt band qilish: /book"

MY_BOOKINGS_ITEM = """
{num}. 📅 {date} | 🕐 {time}
   💈 {service}
   🆔 Band ID: {id}
"""

# ===== CANCEL =====

CANCEL_SELECT = "❌ *Bekor qilish*\n\nQaysi bandni bekor qilmoqchisiz?\n\nBand ID sini kiriting:"

CANCEL_SUCCESS = "✅ Band #{id} bekor qilindi."

CANCEL_FAILED = "❌ Bandni bekor qilishda xatolik."

CANCEL_NOT_FOUND = "❌ Bu ID bilan band topilmadi."

# ===== REMINDERS =====

REMINDER_1H = """
⏰ *Eslatma!*

Sizning sartaroshxonaga tashrifingiz *1 soatdan* keyin:

📅 Sana: {date}
🕐 Vaqt: {time}

O'z vaqtida keling! 💈
"""

REMINDER_30M = """
⏰ *Eslatma!*

Sizning sartaroshxonaga tashrifingiz *30 daqiqadan* keyin:

📅 Sana: {date}
🕐 Vaqt: {time}

O'z vaqtida keling! 💈
"""

# Russian versions
REMINDER_1H_RU = """
⏰ *Напоминание!*

Ваш визит в барбершоп через *1 час*:

📅 Дата: {date}
🕐 Время: {time}

Приходите вовремя! 💈
"""

REMINDER_30M_RU = """
⏰ *Напоминание!*

Ваш визит в барбершоп через *30 минут*:

📅 Дата: {date}
🕐 Время: {time}

Приходите вовремя! 💈
"""

# ===== ADMIN =====

ADMIN_WELCOME = """
👨‍💼 *Admin panel*

Siz admin sifatida kirdingiz.
"""

ADMIN_MENU = """
👨‍💼 *Admin menyu*

Quyidagi tugmalardan birini tanlang:
"""

ADMIN_TODAY_HEADER = "📊 *Bugungi bandlar ({date}):*\n"

ADMIN_TODAY_EMPTY = "📭 Bugun uchun band yo'q."

ADMIN_TODAY_ITEM = """
{num}. 🕐 {time} — {client_name}
   📱 {phone}
   🆔 ID: {id}
"""

ADMIN_EARNINGS = """
💰 *Moliyaviy hisobot*

📅 Davr: Oxirgi {days} kun
💵 Jami daromad: {total:,} so'm
📝 Bajarilgan xizmatlar: {count} ta
📈 Kunlik o'rtacha: {avg:,} so'm
"""

ADMIN_SCHEDULE_SET = "✅ Jadval saqlandi:\n{day}: {start} - {end}"

ADMIN_SCHEDULE_PROMPT = """
📆 *Ish jadvalini sozlash*

Kunni tanlang:
"""

ADMIN_SET_TIME = """
🕐 {day} uchun ish vaqtini kiriting:

Format: 09:00-18:00
"""

# ===== BUTTONS =====

BTN_BOOK = "📅 Vaqt band qilish"
BTN_MY_BOOKINGS = "📋 Mening bandlarim"
BTN_CANCEL = "❌ Bekor qilish"
BTN_HELP = "❓ Yordam"

BTN_ADMIN_TODAY = "📊 Bugungi bandlar"
BTN_ADMIN_SCHEDULE = "📆 Jadval"
BTN_ADMIN_EARNINGS = "💰 Daromad"
BTN_ADMIN_LOCATION = "📍 Lokatsiya"
BTN_ADMIN_CANCEL = "❌ Band bekor qilish"

BTN_BACK = "⬅️ Orqaga"
BTN_CONFIRM = "✅ Tasdiqlash"
BTN_SKIP = "⏭️ O'tkazish"

# ===== DAYS OF WEEK =====

DAYS = {
    0: "Dushanba",
    1: "Seshanba", 
    2: "Chorshanba",
    3: "Payshanba",
    4: "Juma",
    5: "Shanba",
    6: "Yakshanba"
}

# ===== CASHBACK =====

CASHBACK_BALANCE = """
💰 *Sizning keshbek hisobingiz*

💵 Balans: {balance:,} so'm
📊 Jami xarajat: {total:,} so'm
🔢 Tashriflar soni: {visits} ta

_Har bir tashrifda 10% keshbek olasiz!_
"""

CASHBACK_BALANCE_RU = """
💰 *Ваш кешбэк баланс*

💵 Баланс: {balance:,} сум
📊 Всего потрачено: {total:,} сум
🔢 Количество визитов: {visits}

_Получайте 10% кешбэк с каждого визита!_
"""

CASHBACK_EARNED = """
🎉 *Keshbek olindi!*

💵 +{earned:,} so'm ({percent}%)
💰 Yangi balans: {new_balance:,} so'm
"""

CASHBACK_EARNED_RU = """
🎉 *Кешбэк получен!*

💵 +{earned:,} сум ({percent}%)
💰 Новый баланс: {new_balance:,} сум
"""

CASHBACK_USED = """
✅ *Keshbek ishlatildi!*

💵 Chegirma: -{used:,} so'm
💳 To'lov: {payment:,} so'm
💰 Qolgan balans: {remaining:,} so'm
"""

CASHBACK_USED_RU = """
✅ *Кешбэк использован!*

💵 Скидка: -{used:,} сум
💳 Оплата: {payment:,} сум
💰 Остаток: {remaining:,} сум
"""

# ===== CONTACT =====

BARBER_CONTACT = """
📞 *Sartarosh bilan bog'lanish*

👨‍💼 Ism: {name}
📱 Telefon: {phone}
📍 Manzil: {address}

_Qo'ng'iroq qilishingiz yoki yozishingiz mumkin_
"""

BARBER_CONTACT_RU = """
📞 *Связаться с барбером*

👨‍💼 Имя: {name}
📱 Телефон: {phone}
📍 Адрес: {address}

_Можете позвонить или написать_
"""

BTN_CONTACT = "📞 Bog'lanish"
BTN_CONTACT_RU = "📞 Связаться"
BTN_CASHBACK = "💰 Keshbek"
BTN_CASHBACK_RU = "💰 Кешбэк"
BTN_LOCATION = "📍 Manzil"
BTN_LOCATION_RU = "📍 Локация"

# Location messages
LOCATION_INFO = """
📍 *Sartaroshxona manzili*

{address}

_Quyidagi xaritadan ko'ring 👇_
"""

LOCATION_INFO_RU = """
📍 *Адрес барбершопа*

{address}

_Смотрите на карте ниже 👇_
"""

ADMIN_SET_LOCATION = """
📍 *Lokatsiyani o'rnatish*

Telegram orqali lokatsiyangizni yuboring:
1. 📎 Biriktirish tugmasini bosing
2. 📍 Lokatsiya ni tanlang
3. Xaritadan joyni tanlang va yuboring
"""

ADMIN_LOCATION_SAVED = "✅ Lokatsiya saqlandi!"

# ===== ERRORS =====

ERROR_GENERIC = "❌ Xatolik yuz berdi. Iltimos, qaytadan urinib ko'ring."
ERROR_NOT_REGISTERED = "❌ Avval ro'yxatdan o'ting: /start"
ERROR_ADMIN_ONLY = "❌ Bu buyruq faqat admin uchun."
