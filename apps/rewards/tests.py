from pathlib import Path

from django.conf import settings
from django.test import TestCase, override_settings
from django.urls import reverse


@override_settings(
    STORAGES={
        "default": {"BACKEND": "django.core.files.storage.FileSystemStorage"},
        "staticfiles": {"BACKEND": "django.contrib.staticfiles.storage.StaticFilesStorage"},
    }
)
class RewardsAndAudioSystemTests(TestCase):
    def test_all_eight_wav_files_exist_and_are_valid_riff_wave(self):
        sfx_dir = Path(settings.BASE_DIR) / "static" / "sounds" / "effects"
        expected = [
            "correct.wav",
            "incorrect.wav",
            "applause.wav",
            "celebration.wav",
            "sparkle.wav",
            "star.wav",
            "trophy.wav",
            "bg_music.wav",
        ]
        for fname in expected:
            path = sfx_dir / fname
            self.assertTrue(path.exists(), f"Missing WAV file: {path}")
            raw = path.read_bytes()
            self.assertGreater(len(raw), 1000, f"WAV file too small: {path}")
            self.assertEqual(raw[:4], b"RIFF", f"Invalid RIFF header in {path}")
            self.assertEqual(raw[8:12], b"WAVE", f"Invalid WAVE header in {path}")

    def test_common_audio_js_contains_indian_en_arabic_and_7_achievements(self):
        js_path = Path(settings.BASE_DIR) / "static" / "js" / "kflw_audio.js"
        content = js_path.read_text(encoding="utf-8")
        self.assertIn("en-in", content)
        self.assertIn("ar-sa", content)
        self.assertIn("speechSynthesis.cancel()", content)
        self.assertIn("localStorage", content)
        for title in (
            "First Star",
            "Alphabet Star",
            "Number Star",
            "Animal Explorer",
            "Vegetable Explorer",
            "Arabic Star",
            "Super Learner",
        ):
            self.assertIn(title, content)
        for phrase in (
            "Excellent! Very good!",
            "Wonderful! You got it right!",
            "Good try! Let's try again!",
            "ممتاز! أحسنت!",
            "رائع! إجابة صحيحة!",
            "محاولة جيدة! حاول مرة أخرى!",
        ):
            self.assertIn(phrase, content)

    def test_rewards_hub_renders_controls_and_progress(self):
        resp = self.client.get(reverse("rewards:index"))
        self.assertEqual(resp.status_code, 200)
        self.assertContains(resp, "Learning Progress")
        self.assertContains(resp, "Achievements (7)")
        self.assertContains(resp, "Voice &amp; Sound Settings")
        self.assertContains(resp, "Test English Voice")
        self.assertContains(resp, "Test Arabic Voice")
        self.assertContains(resp, "Replay Voice")
        self.assertContains(resp, "kflw_audio.js")
        self.assertContains(resp, "rewards.js")
