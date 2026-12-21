from pathlib import Path

from django.conf import settings
from django.test import TestCase, override_settings
from django.urls import reverse

from .views import _find_audio_url, get_animals_with_audio


@override_settings(
    STORAGES={
        "default": {"BACKEND": "django.core.files.storage.FileSystemStorage"},
        "staticfiles": {"BACKEND": "django.contrib.staticfiles.storage.StaticFilesStorage"},
    }
)
class AnimalLearningWorldTests(TestCase):
    def test_all_nine_animals_defined_with_expected_sounds(self):
        animals = get_animals_with_audio()
        self.assertEqual(len(animals), 9)
        expected = {
            "cow": ("Cow", "Moo Moo"),
            "cat": ("Cat", "Meow"),
            "dog": ("Dog", "Woof"),
            "lion": ("Lion", "Roar"),
            "duck": ("Duck", "Quack"),
            "sheep": ("Sheep", "Baa Baa"),
            "elephant": ("Elephant", "Trumpet"),
            "monkey": ("Monkey", "Chatter"),
            "horse": ("Horse", "Neigh"),
        }
        for animal in animals:
            name, sound = expected[animal["slug"]]
            self.assertEqual(animal["name"], name)
            self.assertEqual(animal["sound_label"], sound)
            self.assertTrue(animal["emoji"])
            self.assertTrue(animal["audio_url"], f"Missing audio_url for {animal['slug']}")

    def test_all_nine_audio_files_exist_and_are_valid_ogg(self):
        sounds_dir = Path(settings.BASE_DIR) / "static" / "sounds" / "animals"
        for slug in ("cow", "cat", "dog", "lion", "duck", "sheep", "elephant", "monkey", "horse"):
            path = sounds_dir / f"{slug}.ogg"
            self.assertTrue(path.exists(), f"Missing file: {path}")
            raw = path.read_bytes()
            self.assertGreater(len(raw), 1000, f"Audio file too small: {path}")
            self.assertTrue(raw.startswith(b"OggS"), f"Invalid Ogg header for {path}")

    def test_missing_audio_file_handled_gracefully(self):
        self.assertIsNone(_find_audio_url("unicorn_does_not_exist"))

    def test_page_renders_all_nine_animals_and_game_controls(self):
        resp = self.client.get(reverse("animals:index"))
        self.assertEqual(resp.status_code, 200)
        for label in ("Cow", "Cat", "Dog", "Lion", "Duck", "Sheep", "Elephant", "Monkey", "Horse"):
            self.assertContains(resp, label)
        for label in ("Moo Moo", "Meow", "Woof", "Roar", "Quack", "Baa Baa", "Trumpet", "Chatter", "Neigh"):
            self.assertContains(resp, label)
        self.assertContains(resp, "Which animal makes this sound?")
        self.assertContains(resp, "Play Sound")
        self.assertContains(resp, "Replay Sound")
        self.assertContains(resp, "Next Question")
        self.assertContains(resp, "localStorage" if False else "animals.js")
        self.assertEqual(resp.context["audio_available_count"], 9)
