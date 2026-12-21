import json
from pathlib import Path

from django.conf import settings
from django.shortcuts import render

ANIMALS_DATA = [
    {
        "slug": "cow",
        "name": "Cow",
        "sound_label": "Moo Moo",
        "emoji": "🐮",
        "color": "#ff8c24",
        "bg": "#fff3e0",
        "reaction": "bounce",
        "fact": "Cows love eating fresh green grass!",
    },
    {
        "slug": "cat",
        "name": "Cat",
        "sound_label": "Meow",
        "emoji": "🐱",
        "color": "#ff5d8f",
        "bg": "#ffe8f0",
        "reaction": "wiggle",
        "fact": "Cats purr softly when they are happy!",
    },
    {
        "slug": "dog",
        "name": "Dog",
        "sound_label": "Woof",
        "emoji": "🐶",
        "color": "#38b6ff",
        "bg": "#e5f6ff",
        "reaction": "bounce",
        "fact": "Dogs wag their tails to say hello!",
    },
    {
        "slug": "lion",
        "name": "Lion",
        "sound_label": "Roar",
        "emoji": "🦁",
        "color": "#f59e0b",
        "bg": "#fff7dc",
        "reaction": "roar",
        "fact": "A lion's roar can be heard far away!",
    },
    {
        "slug": "duck",
        "name": "Duck",
        "sound_label": "Quack",
        "emoji": "🦆",
        "color": "#20bf6b",
        "bg": "#e3fcef",
        "reaction": "waddle",
        "fact": "Ducks love splashing in cool ponds!",
    },
    {
        "slug": "sheep",
        "name": "Sheep",
        "sound_label": "Baa Baa",
        "emoji": "🐑",
        "color": "#8646ff",
        "bg": "#f3ebff",
        "reaction": "bounce",
        "fact": "Sheep have soft, fluffy wool coats!",
    },
    {
        "slug": "elephant",
        "name": "Elephant",
        "sound_label": "Trumpet",
        "emoji": "🐘",
        "color": "#00b8d9",
        "bg": "#e0f7fc",
        "reaction": "stomp",
        "fact": "Elephants use their long trunks to drink!",
    },
    {
        "slug": "monkey",
        "name": "Monkey",
        "sound_label": "Chatter",
        "emoji": "🐵",
        "color": "#c96f28",
        "bg": "#fff0e3",
        "reaction": "swing",
        "fact": "Monkeys love swinging and eating bananas!",
    },
    {
        "slug": "horse",
        "name": "Horse",
        "sound_label": "Neigh",
        "emoji": "🐴",
        "color": "#e05263",
        "bg": "#ffe8ec",
        "reaction": "gallop",
        "fact": "Horses can gallop super fast across fields!",
    },
]

SUPPORTED_AUDIO_EXTS = (".ogg", ".wav", ".mp3", ".m4a")


def _find_audio_url(slug):
    sounds_dir = Path(settings.BASE_DIR) / "static" / "sounds" / "animals"
    for ext in SUPPORTED_AUDIO_EXTS:
        candidate = sounds_dir / f"{slug}{ext}"
        if candidate.exists() and candidate.stat().st_size > 0:
            return f"{settings.STATIC_URL}sounds/animals/{slug}{ext}"
    return None


def get_animals_with_audio():
    enriched = []
    for item in ANIMALS_DATA:
        entry = dict(item)
        entry["audio_url"] = _find_audio_url(item["slug"])
        enriched.append(entry)
    return enriched


def index(request):
    animals = get_animals_with_audio()
    context = {
        "animals": animals,
        "animals_json": json.dumps(animals),
        "audio_available_count": sum(1 for a in animals if a["audio_url"]),
    }
    return render(request, "animals/world.html", context)
