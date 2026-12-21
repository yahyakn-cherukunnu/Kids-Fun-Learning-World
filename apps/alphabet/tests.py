import json
import string
from pathlib import Path

from django.conf import settings
from django.test import TestCase, override_settings
from django.urls import reverse

from .data import ALPHABET_ITEMS
from .models import AlphabetProgress


@override_settings(
    STORAGES={
        "default": {"BACKEND": "django.core.files.storage.FileSystemStorage"},
        "staticfiles": {"BACKEND": "django.contrib.staticfiles.storage.StaticFilesStorage"},
    }
)
class AlphabetGameTests(TestCase):
    def test_all_26_letters_defined_with_examples(self):
        self.assertEqual(len(ALPHABET_ITEMS), 26)
        self.assertEqual([x[0] for x in ALPHABET_ITEMS], list(string.ascii_uppercase))
        examples = {x[0]: x[2] for x in ALPHABET_ITEMS}
        self.assertEqual(examples["A"], "Apple")
        self.assertEqual(examples["B"], "Ball")
        self.assertEqual(examples["C"], "Cat")
        self.assertEqual(examples["D"], "Dog")
        for upper, lower, word, emoji, color in ALPHABET_ITEMS:
            self.assertEqual(lower, upper.lower())
            self.assertTrue(word and emoji and color)

    def test_game_page_loads_kflw_store_and_four_unique_choices(self):
        resp = self.client.get(reverse("alphabet:index"))
        self.assertEqual(resp.status_code, 200)
        self.assertContains(resp, "Can you find the letter ")
        self.assertContains(resp, "kflw_store.js")
        q = resp.context["question"]
        self.assertEqual(len(q["choices"]), 4)
        choice_codes = [c["uppercase"] for c in q["choices"]]
        self.assertEqual(len(set(choice_codes)), 4)
        self.assertIn(q["uppercase"], choice_codes)

    def test_no_immediate_question_repetition(self):
        self.client.get(reverse("alphabet:index"))
        prev = self.client.session["alphabet_current_letter"]
        for _ in range(40):
            r = self.client.get(reverse("alphabet:next_question"))
            self.assertEqual(r.status_code, 200)
            q = r.json()["question"]
            self.assertNotEqual(q["uppercase"], prev)
            self.assertEqual(len(q["choices"]), 4)
            prev = q["uppercase"]

    def test_all_26_letters_stateless_no_db_progress_writes(self):
        for upper, lower, word, emoji, color in ALPHABET_ITEMS:
            wrong_letter = "Z" if upper != "Z" else "A"
            wrong_resp = self.client.post(
                reverse("alphabet:check_answer"),
                data=json.dumps({"letter": wrong_letter, "target": upper}),
                content_type="application/json",
            )
            self.assertEqual(wrong_resp.status_code, 200)
            self.assertFalse(wrong_resp.json()["correct"])
            self.assertEqual(wrong_resp.json()["status"], "TRY AGAIN")

            correct_resp = self.client.post(
                reverse("alphabet:check_answer"),
                data=json.dumps({"letter": upper, "target": upper}),
                content_type="application/json",
            )
            self.assertEqual(correct_resp.status_code, 200)
            data = correct_resp.json()
            self.assertTrue(data["correct"])
            self.assertEqual(data["status"], "CORRECT")
            self.assertEqual(data["example_word"], word)
            self.assertIn(word, data["speech_text"])

        # Runtime gameplay must NOT write any progress rows to SQLite
        self.assertEqual(AlphabetProgress.objects.count(), 0)
        js_text = (Path(settings.BASE_DIR) / "static" / "js" / "alphabet.js").read_text(encoding="utf-8")
        self.assertIn("markAlphabetMastered", js_text)
