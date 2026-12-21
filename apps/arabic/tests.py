from pathlib import Path

from django.conf import settings
from django.test import TestCase, override_settings
from django.urls import reverse

from .views import ARABIC_LETTERS, ARABIC_NUMBERS


@override_settings(
    STORAGES={
        "default": {"BACKEND": "django.core.files.storage.FileSystemStorage"},
        "staticfiles": {"BACKEND": "django.contrib.staticfiles.storage.StaticFilesStorage"},
    }
)
class ArabicLearningWorldTests(TestCase):
    def test_all_28_arabic_letters_defined(self):
        expected_letters = [
            "ا", "ب", "ت", "ث", "ج", "ح", "خ", "د", "ذ", "ر", "ز", "س", "ش", "ص",
            "ض", "ط", "ظ", "ع", "غ", "ف", "ق", "ك", "ل", "م", "ن", "ه", "و", "ي",
        ]
        self.assertEqual(len(ARABIC_LETTERS), 28)
        self.assertEqual([item["letter"] for item in ARABIC_LETTERS], expected_letters)
        for item in ARABIC_LETTERS:
            self.assertTrue(item["name_ar"])
            self.assertTrue(item["translit"])
            self.assertTrue(item["example_ar"])
            self.assertTrue(item["example_en"])

    def test_all_20_arabic_numbers_defined(self):
        expected_numerals = [
            "١", "٢", "٣", "٤", "٥", "٦", "٧", "٨", "٩", "١٠",
            "١١", "١٢", "١٣", "١٤", "١٥", "١٦", "١٧", "١٨", "١٩", "٢٠",
        ]
        self.assertEqual(len(ARABIC_NUMBERS), 20)
        self.assertEqual([n["value"] for n in ARABIC_NUMBERS], list(range(1, 21)))
        self.assertEqual([n["arabic_num"] for n in ARABIC_NUMBERS], expected_numerals)
        five = next(n for n in ARABIC_NUMBERS if n["value"] == 5)
        self.assertEqual(five["name_ar"], "خمسة")

    def test_js_includes_required_phrases_shuffle_and_voice_fallback(self):
        js_path = Path(settings.BASE_DIR) / "static" / "js" / "arabic.js"
        content = js_path.read_text(encoding="utf-8")
        self.assertIn("fisherYatesShuffle", content)
        self.assertIn("localStorage", content)
        self.assertIn("speechSynthesis.cancel()", content)
        self.assertIn("pickArabicVoice", content)
        self.assertIn("أين حرف ", content)
        self.assertIn("ممتاز! هذا حرف ", content)
        self.assertIn("أين الرقم ", content)
        self.assertIn("أحسنت! هذا الرقم ", content)
        self.assertIn("محاولة جيدة! حاول مرة أخرى!", content)

    def test_page_renders_rtl_all_letters_and_numbers(self):
        resp = self.client.get(reverse("arabic:index"))
        self.assertEqual(resp.status_code, 200)
        self.assertContains(resp, 'dir="rtl"')
        self.assertContains(resp, 'lang="ar"')
        self.assertContains(resp, "الحروف العربية")
        self.assertContains(resp, "الأرقام العربية")
        for item in ARABIC_LETTERS:
            self.assertContains(resp, item["name_ar"])
            self.assertContains(resp, item["translit"])
        for num in ARABIC_NUMBERS:
            self.assertContains(resp, num["arabic_num"])
            self.assertContains(resp, num["name_ar"])
            self.assertContains(resp, num["word_en"])
