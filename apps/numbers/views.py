import json
import random

from django.http import JsonResponse
from django.shortcuts import render
from django.views.decorators.http import require_GET, require_POST

from .data import NUMBER_ITEMS

ENCOURAGEMENTS = [
    "Almost there! Count again and try one more time!",
    "Good try, superstar! You can find it!",
    "Oops, not quite! Let's try again!",
    "Keep counting! You're doing awesome!",
]


def _items_as_dicts():
    return [
        {
            "value": value,
            "word": word,
            "counting_emoji": emoji,
            "color": color,
        }
        for value, word, emoji, color in NUMBER_ITEMS
    ]


def _serialize_question(target, options):
    return {
        "value": target["value"],
        "word": target["word"],
        "prompt": f"Can you find number {target['value']}?",
        "counting_emoji": target["counting_emoji"],
        "color": target["color"],
        "choices": [
            {
                "value": opt["value"],
                "word": opt["word"],
                "color": opt["color"],
            }
            for opt in options
        ],
    }


def _pick_question(request, force_value=None):
    items = _items_as_dicts()
    last_value = request.session.get("numbers_last_value")

    target = None
    if force_value is not None:
        target = next((n for n in items if n["value"] == force_value), None)

    if target is None:
        candidates = [n for n in items if n["value"] != last_value] or items
        target = random.choice(candidates)

    distractors = random.sample([n for n in items if n["value"] != target["value"]], 3)
    options = [target] + distractors
    random.shuffle(options)

    request.session["numbers_current_value"] = target["value"]
    request.session["numbers_last_value"] = target["value"]
    return _serialize_question(target, options)


def index(request):
    items = _items_as_dicts()
    question = _pick_question(request)
    context = {
        "numbers_json": json.dumps(items, ensure_ascii=False),
        "question_json": json.dumps(question, ensure_ascii=False),
        "question": question,
        "counting_range": range(question["value"]),
        "mastered_count": 0,
        "total_numbers": len(items),
        "total_stars": 0,
    }
    return render(request, "numbers/game.html", context)


@require_GET
def next_question(request):
    question = _pick_question(request)
    return JsonResponse({"question": question})


@require_POST
def check_answer(request):
    """Stateless answer checker — progress & stars are persisted in browser localStorage."""
    try:
        payload = json.loads(request.body.decode("utf-8"))
    except (ValueError, UnicodeDecodeError):
        payload = request.POST

    try:
        chosen = int(payload.get("value"))
    except (TypeError, ValueError):
        chosen = None

    target_value = payload.get("target")
    if target_value is None:
        target_value = request.session.get("numbers_current_value")
    try:
        target_value = int(target_value)
    except (TypeError, ValueError):
        return JsonResponse({"error": "No active question."}, status=400)

    target = next((n for n in _items_as_dicts() if n["value"] == target_value), None)
    if not target:
        return JsonResponse({"error": "Question number not found."}, status=404)

    if chosen == target["value"]:
        speech_text = f"Fantastic! This is number {target['word']}!"
        return JsonResponse(
            {
                "correct": True,
                "status": "CORRECT",
                "message": speech_text,
                "value": target["value"],
                "word": target["word"],
                "counting_emoji": target["counting_emoji"],
                "speech_text": speech_text,
            }
        )

    return JsonResponse(
        {
            "correct": False,
            "status": "TRY AGAIN",
            "message": "TRY AGAIN",
            "encouragement": random.choice(ENCOURAGEMENTS),
        }
    )
