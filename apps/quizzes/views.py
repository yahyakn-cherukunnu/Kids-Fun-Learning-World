import json

from django.shortcuts import render

from apps.alphabet.data import ALPHABET_ITEMS
from apps.animals.views import get_animals_with_audio
from apps.arabic.views import ARABIC_LETTERS, ARABIC_NUMBERS
from apps.numbers.data import NUMBER_ITEMS
from apps.parents.context_processors import get_active_child_profile
from apps.vegetables.views import VEGETABLES_DATA


def _build_question_bank():
    bank = []

    # 1. English Alphabet (A–Z)
    for upper, lower, word, emoji, color in ALPHABET_ITEMS:
        bank.append(
            {
                "id": f"alpha:{upper}",
                "category": "alphabet",
                "category_label": "🔤 English Alphabet",
                "prompt": f"Can you find the letter {upper}?",
                "speech_text": f"Can you find the letter {upper}?",
                "speech_lang": "en",
                "display": f"{upper} {lower}",
                "label": upper,
                "hint": f"{upper} for {word}",
                "emoji": emoji,
                "color": color,
                "audio_url": None,
            }
        )

    # 2. English Numbers (1–20)
    for value, word, emoji, color in NUMBER_ITEMS:
        bank.append(
            {
                "id": f"num:{value}",
                "category": "numbers",
                "category_label": "🔢 English Numbers",
                "prompt": f"Can you find number {value}?",
                "speech_text": f"Can you find number {value}?",
                "speech_lang": "en",
                "display": str(value),
                "label": word.capitalize(),
                "hint": word,
                "emoji": emoji,
                "color": color,
                "audio_url": None,
            }
        )

    # 3. Animal Sounds (9 animals with real licensed .ogg audio)
    for animal in get_animals_with_audio():
        bank.append(
            {
                "id": f"animal:{animal['slug']}",
                "category": "animals",
                "category_label": "🐾 Animal Sounds",
                "prompt": "Which animal makes this sound?",
                "speech_text": "Which animal makes this sound?",
                "speech_lang": "en",
                "display": animal["emoji"],
                "label": animal["name"],
                "hint": animal["sound_label"],
                "emoji": animal["emoji"],
                "color": animal["color"],
                "audio_url": animal["audio_url"],
            }
        )

    # 4. Vegetable Learning (12 vegetables)
    for veg in VEGETABLES_DATA:
        bank.append(
            {
                "id": f"veg:{veg['slug']}",
                "category": "vegetables",
                "category_label": "🥕 Vegetables",
                "prompt": f"Can you find the {veg['name'].lower()}?",
                "speech_text": f"Can you find the {veg['name'].lower()}?",
                "speech_lang": "en",
                "display": veg["name"],
                "label": veg["name"],
                "hint": veg["name"],
                "emoji": _veg_emoji(veg["slug"]),
                "color": veg["color"],
                "audio_url": None,
            }
        )

    # 5. Arabic Letters (28 letters)
    for item in ARABIC_LETTERS:
        bank.append(
            {
                "id": f"ar_letter:{item['slug']}",
                "category": "arabic_letters",
                "category_label": "🌙 Arabic Letters",
                "prompt": f"أين حرف {item['quiz_glyph']}؟",
                "speech_text": f"أين حرف {item['quiz_glyph']}؟",
                "speech_lang": "ar",
                "display": item["letter"],
                "label": item["translit"],
                "hint": f"{item['name_ar']} ({item['translit']})",
                "emoji": item["emoji"],
                "color": item["color"],
                "audio_url": None,
            }
        )

    # 6. Arabic Numbers (1–20)
    for num in ARABIC_NUMBERS:
        bank.append(
            {
                "id": f"ar_num:{num['value']}",
                "category": "arabic_numbers",
                "category_label": "🌙 Arabic Numbers",
                "prompt": f"أين الرقم {num['arabic_num']}؟",
                "speech_text": f"أين الرقم {num['arabic_num']}؟",
                "speech_lang": "ar",
                "display": num["arabic_num"],
                "label": f"{num['value']} · {num['word_en']}",
                "hint": f"{num['name_ar']} ({num['word_en']})",
                "emoji": "⭐",
                "color": num["color"],
                "audio_url": None,
            }
        )

    return bank


def _veg_emoji(slug):
    return {
        "carrot": "🥕",
        "potato": "🥔",
        "tomato": "🍅",
        "cucumber": "🥒",
        "onion": "🧅",
        "broccoli": "🥦",
        "cabbage": "🥬",
        "pumpkin": "🎃",
        "eggplant": "🍆",
        "corn": "🌽",
        "pepper": "🫑",
        "lettuce": "🥗",
    }.get(slug, "🥦")


def index(request):
    profile = get_active_child_profile(request)
    # Use empty string when no real custom profile exists so JS falls back cleanly
    # to localStorage or a general congratulation message.
    saved_name = profile.child_name if profile else ""
    server_stars = profile.total_stars if profile else request.session.get("total_stars", 0)
    bank = _build_question_bank()

    context = {
        "question_bank_json": json.dumps(bank, ensure_ascii=False),
        "saved_child_name": saved_name,
        "server_stars": server_stars,
        "category_counts": {
            "alphabet": 26,
            "numbers": 20,
            "animals": 9,
            "vegetables": 12,
            "arabic_letters": 28,
            "arabic_numbers": 20,
        },
        "total_bank_count": len(bank),
    }
    return render(request, "quizzes/challenge.html", context)
