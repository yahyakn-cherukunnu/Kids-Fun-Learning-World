import json

from django.shortcuts import render

ARABIC_LETTERS = [
    {"slug": "alif", "letter": "ا", "quiz_glyph": "أ", "name_ar": "الألف", "translit": "Alif", "example_ar": "أسد", "example_en": "Lion", "emoji": "🦁", "color": "#ff476f"},
    {"slug": "baa", "letter": "ب", "quiz_glyph": "ب", "name_ar": "الباء", "translit": "Baa", "example_ar": "بطة", "example_en": "Duck", "emoji": "🦆", "color": "#1e9cff"},
    {"slug": "taa", "letter": "ت", "quiz_glyph": "ت", "name_ar": "التاء", "translit": "Taa", "example_ar": "تفاحة", "example_en": "Apple", "emoji": "🍎", "color": "#20bf6b"},
    {"slug": "thaa", "letter": "ث", "quiz_glyph": "ث", "name_ar": "الثاء", "translit": "Thaa", "example_ar": "ثعلب", "example_en": "Fox", "emoji": "🦊", "color": "#ff8c24"},
    {"slug": "jeem", "letter": "ج", "quiz_glyph": "ج", "name_ar": "الجيم", "translit": "Jeem", "example_ar": "جمل", "example_en": "Camel", "emoji": "🐪", "color": "#8646ff"},
    {"slug": "haa", "letter": "ح", "quiz_glyph": "ح", "name_ar": "الحاء", "translit": "Haa", "example_ar": "حصان", "example_en": "Horse", "emoji": "🐴", "color": "#00b8d9"},
    {"slug": "khaa", "letter": "خ", "quiz_glyph": "خ", "name_ar": "الخاء", "translit": "Khaa", "example_ar": "خروف", "example_en": "Sheep", "emoji": "🐑", "color": "#ff5d8f"},
    {"slug": "dal", "letter": "د", "quiz_glyph": "د", "name_ar": "الدال", "translit": "Dal", "example_ar": "دب", "example_en": "Bear", "emoji": "🐻", "color": "#b45309"},
    {"slug": "dhal", "letter": "ذ", "quiz_glyph": "ذ", "name_ar": "الذال", "translit": "Dhal", "example_ar": "ذرة", "example_en": "Corn", "emoji": "🌽", "color": "#eab308"},
    {"slug": "raa", "letter": "ر", "quiz_glyph": "ر", "name_ar": "الراء", "translit": "Raa", "example_ar": "رمان", "example_en": "Pomegranate", "emoji": "🍎", "color": "#e11d48"},
    {"slug": "zay", "letter": "ز", "quiz_glyph": "ز", "name_ar": "الزاي", "translit": "Zay", "example_ar": "زرافة", "example_en": "Giraffe", "emoji": "🦒", "color": "#f59e0b"},
    {"slug": "seen", "letter": "س", "quiz_glyph": "س", "name_ar": "السين", "translit": "Seen", "example_ar": "سمكة", "example_en": "Fish", "emoji": "🐟", "color": "#0284c7"},
    {"slug": "sheen", "letter": "ش", "quiz_glyph": "ش", "name_ar": "الشين", "translit": "Sheen", "example_ar": "شمس", "example_en": "Sun", "emoji": "☀️", "color": "#f97316"},
    {"slug": "saad", "letter": "ص", "quiz_glyph": "ص", "name_ar": "الصاد", "translit": "Saad", "example_ar": "صقر", "example_en": "Falcon", "emoji": "🦅", "color": "#4f46e5"},
    {"slug": "daad", "letter": "ض", "quiz_glyph": "ض", "name_ar": "الضاد", "translit": "Daad", "example_ar": "ضفدع", "example_en": "Frog", "emoji": "🐸", "color": "#16a34a"},
    {"slug": "taa_heavy", "letter": "ط", "quiz_glyph": "ط", "name_ar": "الطاء", "translit": "Taa (Heavy)", "example_ar": "طائرة", "example_en": "Airplane", "emoji": "✈️", "color": "#2563eb"},
    {"slug": "dhaa_heavy", "letter": "ظ", "quiz_glyph": "ظ", "name_ar": "الظاء", "translit": "Dhaa (Heavy)", "example_ar": "ظرف", "example_en": "Envelope", "emoji": "✉️", "color": "#7c3aed"},
    {"slug": "ayn", "letter": "ع", "quiz_glyph": "ع", "name_ar": "العين", "translit": "Ayn", "example_ar": "عنب", "example_en": "Grapes", "emoji": "🍇", "color": "#9333ea"},
    {"slug": "ghayn", "letter": "غ", "quiz_glyph": "غ", "name_ar": "الغين", "translit": "Ghayn", "example_ar": "غزال", "example_en": "Gazelle", "emoji": "🦌", "color": "#d97706"},
    {"slug": "faa", "letter": "ف", "quiz_glyph": "ف", "name_ar": "الفاء", "translit": "Faa", "example_ar": "فيل", "example_en": "Elephant", "emoji": "🐘", "color": "#0d9488"},
    {"slug": "qaaf", "letter": "ق", "quiz_glyph": "ق", "name_ar": "القاف", "translit": "Qaaf", "example_ar": "قمر", "example_en": "Moon", "emoji": "🌙", "color": "#6366f1"},
    {"slug": "kaaf", "letter": "ك", "quiz_glyph": "ك", "name_ar": "الكاف", "translit": "Kaaf", "example_ar": "كتاب", "example_en": "Book", "emoji": "📚", "color": "#db2777"},
    {"slug": "laam", "letter": "ل", "quiz_glyph": "ل", "name_ar": "اللام", "translit": "Laam", "example_ar": "ليمون", "example_en": "Lemon", "emoji": "🍋", "color": "#ca8a04"},
    {"slug": "meem", "letter": "م", "quiz_glyph": "م", "name_ar": "الميم", "translit": "Meem", "example_ar": "موز", "example_en": "Banana", "emoji": "🍌", "color": "#facc15"},
    {"slug": "noon", "letter": "ن", "quiz_glyph": "ن", "name_ar": "النون", "translit": "Noon", "example_ar": "نجمة", "example_en": "Star", "emoji": "⭐", "color": "#f59e0b"},
    {"slug": "haa_soft", "letter": "ه", "quiz_glyph": "ه", "name_ar": "الهاء", "translit": "Haa (Soft)", "example_ar": "هلال", "example_en": "Crescent", "emoji": "🌙", "color": "#0ea5e9"},
    {"slug": "waw", "letter": "و", "quiz_glyph": "و", "name_ar": "الواو", "translit": "Waw", "example_ar": "وردة", "example_en": "Flower", "emoji": "🌸", "color": "#ec4899"},
    {"slug": "yaa", "letter": "ي", "quiz_glyph": "ي", "name_ar": "الياء", "translit": "Yaa", "example_ar": "يد", "example_en": "Hand", "emoji": "✋", "color": "#10b981"},
]

ARABIC_NUMBERS = [
    {"value": 1, "arabic_num": "١", "name_ar": "واحد", "word_en": "One", "color": "#ff476f"},
    {"value": 2, "arabic_num": "٢", "name_ar": "اثنان", "word_en": "Two", "color": "#1e9cff"},
    {"value": 3, "arabic_num": "٣", "name_ar": "ثلاثة", "word_en": "Three", "color": "#ff8c24"},
    {"value": 4, "arabic_num": "٤", "name_ar": "أربعة", "word_en": "Four", "color": "#20bf6b"},
    {"value": 5, "arabic_num": "٥", "name_ar": "خمسة", "word_en": "Five", "color": "#8646ff"},
    {"value": 6, "arabic_num": "٦", "name_ar": "ستة", "word_en": "Six", "color": "#00b8d9"},
    {"value": 7, "arabic_num": "٧", "name_ar": "سبعة", "word_en": "Seven", "color": "#7c4dff"},
    {"value": 8, "arabic_num": "٨", "name_ar": "ثمانية", "word_en": "Eight", "color": "#ff5d8f"},
    {"value": 9, "arabic_num": "٩", "name_ar": "تسعة", "word_en": "Nine", "color": "#ff70a6"},
    {"value": 10, "arabic_num": "١٠", "name_ar": "عشرة", "word_en": "Ten", "color": "#ff9f1c"},
    {"value": 11, "arabic_num": "١١", "name_ar": "أحد عشر", "word_en": "Eleven", "color": "#2ec4b6"},
    {"value": 12, "arabic_num": "١٢", "name_ar": "اثنا عشر", "word_en": "Twelve", "color": "#f59e0b"},
    {"value": 13, "arabic_num": "١٣", "name_ar": "ثلاثة عشر", "word_en": "Thirteen", "color": "#ef4444"},
    {"value": 14, "arabic_num": "١٤", "name_ar": "أربعة عشر", "word_en": "Fourteen", "color": "#16a34a"},
    {"value": 15, "arabic_num": "١٥", "name_ar": "خمسة عشر", "word_en": "Fifteen", "color": "#f97316"},
    {"value": 16, "arabic_num": "١٦", "name_ar": "ستة عشر", "word_en": "Sixteen", "color": "#2563eb"},
    {"value": 17, "arabic_num": "١٧", "name_ar": "سبعة عشر", "word_en": "Seventeen", "color": "#eab308"},
    {"value": 18, "arabic_num": "١٨", "name_ar": "ثمانية عشر", "word_en": "Eighteen", "color": "#ec4899"},
    {"value": 19, "arabic_num": "١٩", "name_ar": "تسعة عشر", "word_en": "Nineteen", "color": "#9333ea"},
    {"value": 20, "arabic_num": "٢٠", "name_ar": "عشرون", "word_en": "Twenty", "color": "#0d9488"},
]


def index(request):
    context = {
        "letters": ARABIC_LETTERS,
        "numbers": ARABIC_NUMBERS,
        "letters_json": json.dumps(ARABIC_LETTERS, ensure_ascii=False),
        "numbers_json": json.dumps(ARABIC_NUMBERS, ensure_ascii=False),
    }
    return render(request, "arabic/world.html", context)
