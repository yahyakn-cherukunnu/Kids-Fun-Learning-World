import json
from pathlib import Path

from django.conf import settings
from django.test import TestCase, override_settings
from django.urls import reverse

from .data import NUMBER_ITEMS
from .models import NumberProgress


@override_settings(
    STORAGES={
        "default": {"BACKEND": "django.core.files.storage.FileSystemStorage"},
        "staticfiles": {"BACKEND": "django.contrib.staticfiles.storage.StaticFilesStorage"},
    }
)
class NumbersGameTests(TestCase):
    def test_all_20_numbers_defined(self):
        self.assertEqual(len(NUMBER_ITEMS), 20)
        self.assertEqual([n[0] for n in NUMBER_ITEMS], list(range(1, 21)))
        five = next(n for n in NUMBER_ITEMS if n[0] == 5)
        self.assertEqual(five[1], "five")

    def test_game_page_renders_tracing_and_kflw_store(self):
        resp = self.client.get(reverse("numbers:index"))
        self.assertEqual(resp.status_code, 200)
        self.assertContains(resp, "Can you find number ")
        self.assertContains(resp, "traceCanvas")
        self.assertContains(resp, "kflw_store.js")
        q = resp.context["question"]
        self.assertEqual(len(q["choices"]), 4)
        self.assertIn(q["value"], [c["value"] for c in q["choices"]])

    def test_no_immediate_question_repetition(self):
        self.client.get(reverse("numbers:index"))
        prev = self.client.session["numbers_current_value"]
        for _ in range(30):
            r = self.client.get(reverse("numbers:next_question"))
            self.assertEqual(r.status_code, 200)
            q = r.json()["question"]
            self.assertNotEqual(q["value"], prev)
            self.assertEqual(len(q["choices"]), 4)
            prev = q["value"]

    def test_all_20_numbers_stateless_no_db_progress_writes(self):
        for value, word, emoji, color in NUMBER_ITEMS:
            wrong_val = 20 if value != 20 else 1
            wrong_resp = self.client.post(
                reverse("numbers:check_answer"),
                data=json.dumps({"value": wrong_val, "target": value}),
                content_type="application/json",
            )
            self.assertEqual(wrong_resp.status_code, 200)
            self.assertFalse(wrong_resp.json()["correct"])
            self.assertEqual(wrong_resp.json()["status"], "TRY AGAIN")

            correct_resp = self.client.post(
                reverse("numbers:check_answer"),
                data=json.dumps({"value": value, "target": value}),
                content_type="application/json",
            )
            self.assertEqual(correct_resp.status_code, 200)
            data = correct_resp.json()
            self.assertTrue(data["correct"])
            self.assertEqual(data["speech_text"], f"Fantastic! This is number {word}!")

        # Runtime gameplay must NOT write any progress rows to SQLite
        self.assertEqual(NumberProgress.objects.count(), 0)
        js_text = (Path(settings.BASE_DIR) / "static" / "js" / "numbers.js").read_text(encoding="utf-8")
        self.assertIn("markNumberMastered", js_text)
