from collections import Counter
from pathlib import Path

from django.conf import settings
from django.test import TestCase, override_settings
from django.urls import reverse

from .views import _build_question_bank


@override_settings(
    STORAGES={
        "default": {"BACKEND": "django.core.files.storage.FileSystemStorage"},
        "staticfiles": {"BACKEND": "django.contrib.staticfiles.storage.StaticFilesStorage"},
    }
)
class SuperKidsChallengeTests(TestCase):
    def test_question_bank_combines_all_six_categories_uniquely(self):
        bank = _build_question_bank()
        self.assertEqual(len(bank), 115)
        counts = Counter(item["category"] for item in bank)
        self.assertEqual(counts["alphabet"], 26)
        self.assertEqual(counts["numbers"], 20)
        self.assertEqual(counts["animals"], 9)
        self.assertEqual(counts["vegetables"], 12)
        self.assertEqual(counts["arabic_letters"], 28)
        self.assertEqual(counts["arabic_numbers"], 20)
        ids = [item["id"] for item in bank]
        self.assertEqual(len(ids), len(set(ids)), "Duplicate question IDs found!")
        for animal_q in [q for q in bank if q["category"] == "animals"]:
            self.assertTrue(animal_q["audio_url"], f"Missing audio_url for {animal_q['id']}")

    def test_js_includes_celebration_message_shuffle_and_kflw_audio(self):
        js_path = Path(settings.BASE_DIR) / "static" / "js" / "quizzes.js"
        content = js_path.read_text(encoding="utf-8")
        self.assertIn("fisherYatesShuffle", content)
        self.assertIn("usedIds", content)
        self.assertIn("rewardedQuestionIds", content)
        self.assertIn("KFLWAudio", content)
        self.assertIn("localStorage", content)
        self.assertIn(
            "You learned your ABC letters, numbers, vegetables and animal sounds. You are a superstar! Keep smiling and keep learning. See you again!",
            content,
        )

    def test_page_renders_all_controls_and_lengths(self):
        resp = self.client.get(reverse("quizzes:index"))
        self.assertEqual(resp.status_code, 200)
        self.assertContains(resp, "Super Kids Challenge")
        self.assertContains(resp, "Quick Challenge")
        self.assertContains(resp, "Fun Challenge")
        self.assertContains(resp, "Super Challenge")
        self.assertContains(resp, "Play Again")
        self.assertContains(resp, "Replay Celebration")
        self.assertContains(resp, "Return Home")
        self.assertContains(resp, "kflw_audio.js")
        self.assertContains(resp, "quizzes.js")
