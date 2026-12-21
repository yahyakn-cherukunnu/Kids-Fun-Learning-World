from pathlib import Path

from django.conf import settings
from django.test import TestCase, override_settings
from django.urls import reverse

from .views import VEGETABLES_DATA


@override_settings(
    STORAGES={
        "default": {"BACKEND": "django.core.files.storage.FileSystemStorage"},
        "staticfiles": {"BACKEND": "django.contrib.staticfiles.storage.StaticFilesStorage"},
    }
)
class VegetableLearningGameTests(TestCase):
    def test_all_12_vegetables_defined(self):
        expected = [
            "Carrot", "Potato", "Tomato", "Cucumber", "Onion", "Broccoli",
            "Cabbage", "Pumpkin", "Eggplant", "Corn", "Pepper", "Lettuce",
        ]
        names = [v["name"] for v in VEGETABLES_DATA]
        self.assertEqual(names, expected)
        articles = {v["slug"]: v["article"] for v in VEGETABLES_DATA}
        self.assertEqual(articles["carrot"], "a")
        self.assertEqual(articles["onion"], "an")
        self.assertEqual(articles["eggplant"], "an")

    def test_all_12_svg_illustrations_and_logic_present_in_js(self):
        js_path = Path(settings.BASE_DIR) / "static" / "js" / "vegetables.js"
        content = js_path.read_text(encoding="utf-8")
        for veg in VEGETABLES_DATA:
            self.assertIn(f'{veg["slug"]}: `<svg', content)
        self.assertIn("fisherYatesShuffle", content)
        self.assertIn("localStorage", content)
        self.assertIn("Good try! Let's try again!", content)
        self.assertIn("Excellent! This is ", content)
        self.assertIn("speechSynthesis.cancel()", content)

    def test_page_renders_controls_and_all_vegetables_json(self):
        resp = self.client.get(reverse("vegetables:index"))
        self.assertEqual(resp.status_code, 200)
        self.assertContains(resp, "Replay Voice")
        self.assertContains(resp, "Next Question")
        self.assertContains(resp, "Voice:")
        self.assertContains(resp, "vegChoicesGrid")
        for veg in VEGETABLES_DATA:
            self.assertContains(resp, veg["name"])
