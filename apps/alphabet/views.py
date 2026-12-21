import json
import random

from django.http import JsonResponse
from django.shortcuts import render
from django.views.decorators.http import require_GET, require_POST

from .data import ALPHABET_ITEMS

ENCOURAGEMENTS = [
    "Almost there! Give it another try!",
    "Good try, superstar! You can do it!",
    "Oops, not quite! Look closely and try again!",
    "Keep going! You're doing awesome!",
]


def _items_as_dicts():
    return [
        {
            "uppercase": upper,
            "lowercase": lower,
            "example_word": word,
            "illustration": emoji,
            "color": color,
        }
        for upper, lower, word, emoji, color in ALPHABET_ITEMS
    ]


def _serialize_question(target, options):
    return {
        "uppercase": target["uppercase"],
        "lowercase": target["lowercase"],
        "prompt": f"Can you find the letter {target['uppercase']}?",
        "example_word": target["example_word"],
        "illustration": target["illustration"],
        "color": target["color"],
        "choices": [
            {
                "uppercase": opt["uppercase"],
                "lowercase": opt["lowercase"],
                "color": opt["color"],
            }
            for opt in options
        ],
    }


def _pick_question(request, force_letter=None):
    letters = _items_as_dicts()
    last_letter = request.session.get("alphabet_last_letter")

    target = None
    if force_letter:
        target = next((l for l in letters if l["uppercase"] == force_letter.upper()), None)

    if target is None:
        candidates = [l for l in letters if l["uppercase"] != last_letter] or letters
        target = random.choice(candidates)

    distractors = random.sample([l for l in letters if l["uppercase"] != target["uppercase"]], 3)
    options = [target] + distractors
    random.shuffle(options)

    request.session["alphabet_current_letter"] = target["uppercase"]
    request.session["alphabet_last_letter"] = target["uppercase"]
    return _serialize_question(target, options)


def index(request):
    letters = _items_as_dicts()
    question = _pick_question(request)
    context = {
        "letters_json": json.dumps(letters, ensure_ascii=False),
        "question_json": json.dumps(question, ensure_ascii=False),
        "question": question,
        "mastered_count": 0,
        "total_letters": len(letters),
        "total_stars": 0,
    }
    return render(request, "alphabet/game.html", context)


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

    chosen = (payload.get("letter") or "").strip().upper()
    target_code = (payload.get("target") or request.session.get("alphabet_current_letter") or "").strip().upper()
    if not target_code:
        return JsonResponse({"error": "No active question."}, status=400)

    target = next((l for l in _items_as_dicts() if l["uppercase"] == target_code), None)
    if not target:
        return JsonResponse({"error": "Question letter not found."}, status=404)

    if chosen == target["uppercase"]:
        return JsonResponse(
            {
                "correct": True,
                "status": "CORRECT",
                "message": "CORRECT! ⭐",
                "uppercase": target["uppercase"],
                "lowercase": target["lowercase"],
                "example_word": target["example_word"],
                "illustration": target["illustration"],
                "speech_text": f"{target['uppercase']}! {target['uppercase']} is for {target['example_word']}!",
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
