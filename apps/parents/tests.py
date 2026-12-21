from django.contrib.auth.models import User
from django.test import TestCase, override_settings
from django.urls import reverse

from .models import ChildProfile


@override_settings(
    STORAGES={
        "default": {"BACKEND": "django.core.files.storage.FileSystemStorage"},
        "staticfiles": {"BACKEND": "django.contrib.staticfiles.storage.StaticFilesStorage"},
    }
)
class ParentSettingsTests(TestCase):
    def setUp(self):
        self.password = "StrongParentPass123!"
        self.parent = User.objects.create_user(username="parent1", password=self.password)
        self.profile = ChildProfile.objects.create(
            parent=self.parent,
            child_name="Maya",
            preferred_language="en",
            background_music=True,
            voice_enabled=True,
            sound_effects=True,
            volume=70,
            total_stars=15,
        )

    def test_settings_and_reset_require_login(self):
        r1 = self.client.get(reverse("parents:index"))
        self.assertRedirects(r1, f"{reverse('parents:login')}?next={reverse('parents:index')}")
        r2 = self.client.get(reverse("parents:reset_progress"))
        self.assertRedirects(r2, f"{reverse('parents:login')}?next={reverse('parents:reset_progress')}")

    def test_save_update_and_retrieve_child_name_persists(self):
        self.client.login(username="parent1", password=self.password)

        response = self.client.post(
            reverse("parents:index"),
            {
                "child_name": "Omar",
                "preferred_language": "ar",
                "background_music": "",
                "voice_enabled": "on",
                "sound_effects": "",
                "volume": 45,
            },
            follow=True,
        )
        self.assertEqual(response.status_code, 200)
        self.assertContains(response, "Settings saved for Omar!")

        self.profile.refresh_from_db()
        self.assertEqual(self.profile.child_name, "Omar")
        self.assertEqual(self.profile.preferred_language, "ar")
        self.assertFalse(self.profile.background_music)
        self.assertTrue(self.profile.voice_enabled)
        self.assertFalse(self.profile.sound_effects)
        self.assertEqual(self.profile.volume, 45)

        # Refresh settings page and verify values remain
        refreshed = self.client.get(reverse("parents:index"))
        self.assertContains(refreshed, 'value="Omar"')
        self.assertContains(refreshed, "45%")

        # Verify child's name appears automatically across the website
        home = self.client.get(reverse("core:home"))
        self.assertContains(home, "Omar")
        alphabet = self.client.get(reverse("alphabet:index"))
        self.assertContains(alphabet, "Omar")

        # Verify saved name still shows after parent signs out
        self.client.post(reverse("parents:logout"))
        home_after_logout = self.client.get(reverse("core:home"))
        self.assertContains(home_after_logout, "Omar")

    def test_form_validation_rejects_bad_inputs(self):
        self.client.login(username="parent1", password=self.password)
        response = self.client.post(
            reverse("parents:index"),
            {
                "child_name": "A",
                "preferred_language": "en",
                "volume": 150,
            },
        )
        self.assertEqual(response.status_code, 200)
        self.assertContains(response, "Name must be at least 2 characters long.")
        self.assertContains(response, "Volume must be between 0 and 100.")
        self.profile.refresh_from_db()
        self.assertEqual(self.profile.child_name, "Maya")

    def test_reset_progress_requires_confirmation_and_password(self):
        self.client.login(username="parent1", password=self.password)

        # Wrong password & unchecked box
        bad = self.client.post(
            reverse("parents:reset_progress"),
            {"parent_password": "wrong", "confirm_reset": ""},
        )
        self.assertEqual(bad.status_code, 200)
        self.profile.refresh_from_db()
        self.assertEqual(self.profile.total_stars, 15)

        # Valid confirmation
        good = self.client.post(
            reverse("parents:reset_progress"),
            {"parent_password": self.password, "confirm_reset": "on"},
            follow=True,
        )
        self.assertEqual(good.status_code, 200)
        self.profile.refresh_from_db()
        self.assertEqual(self.profile.total_stars, 0)
        self.assertIsNotNone(self.profile.progress_reset_at)
