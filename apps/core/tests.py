import json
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
class Stage12PwaFooterAndSmokeTests(TestCase):
    def test_all_public_pages_load_with_required_footer_and_pwa_meta(self):
        routes = [
            reverse("core:home"),
            reverse("core:offline"),
            reverse("parents:login"),
            reverse("parents:signup"),
            reverse("alphabet:index"),
            reverse("numbers:index"),
            reverse("animals:index"),
            reverse("vegetables:index"),
            reverse("arabic:index"),
            reverse("quizzes:index"),
            reverse("rewards:index"),
        ]
        for url in routes:
            resp = self.client.get(url)
            self.assertEqual(resp.status_code, 200, f"Failed route: {url}")
            self.assertContains(resp, "Yahya Cherukunnu", msg_prefix=f"Missing footer name on {url}")
            self.assertContains(
                resp,
                'href="mailto:yahyakntrade@gmail.com"',
                msg_prefix=f"Missing mailto link on {url}",
            )
            if url != reverse("core:offline"):
                self.assertContains(resp, "manifest.json", msg_prefix=f"Missing manifest on {url}")

    def test_service_worker_endpoint_headers(self):
        resp = self.client.get(reverse("core:service_worker"))
        self.assertEqual(resp.status_code, 200)
        self.assertIn("javascript", resp["Content-Type"])
        self.assertEqual(resp["Service-Worker-Allowed"], "/")
        self.assertIn(b"/parents/", resp.content)
        self.assertIn(b"kflw-v1.1.0", resp.content)

    def test_no_postgres_dependency_and_multi_profile_store_present(self):
        root = Path(settings.BASE_DIR)
        reqs = (root / "requirements.txt").read_text(encoding="utf-8").lower()
        self.assertNotIn("psycopg", reqs)
        self.assertNotIn("dj-database-url", reqs)
        settings_py = (root / "kids_fun_learning_world" / "settings.py").read_text(encoding="utf-8").lower()
        self.assertNotIn("dj_database_url", settings_py)
        self.assertNotIn("backends.postgresql", settings_py)
        self.assertIn("backends.sqlite3", settings_py)

        store_js = (root / "static" / "js" / "kflw_store.js").read_text(encoding="utf-8")
        for fn in (
            "createProfile",
            "selectProfile",
            "updateProfile",
            "deleteProfile",
            "resetProfileProgress",
            "markAlphabetMastered",
            "markNumberMastered",
            "migrateLegacyStore",
        ):
            self.assertIn(fn, store_js)

        parents_js = (root / "static" / "js" / "parents.js").read_text(encoding="utf-8")
        self.assertIn("confirm(", parents_js)
        self.assertIn("store.createProfile", parents_js)
        self.assertIn("store.selectProfile", parents_js)
        self.assertIn("store.deleteProfile", parents_js)
        self.assertIn("store.resetProfileProgress", parents_js)

    def test_manifest_and_icons_valid(self):
        manifest_path = Path(settings.BASE_DIR) / "static" / "manifest.json"
        data = json.loads(manifest_path.read_text(encoding="utf-8"))
        self.assertEqual(data["name"], "Kids Fun Learning World")
        self.assertEqual(data["short_name"], "Kids Fun")
        self.assertEqual(data["display"], "standalone")
        for icon in ("icon-192.png", "icon-512.png", "apple-touch-icon.png"):
            p = Path(settings.BASE_DIR) / "static" / "icons" / icon
            self.assertTrue(p.exists(), f"Missing icon: {p}")
            self.assertTrue(p.read_bytes().startswith(b"\x89PNG"), f"Invalid PNG header: {p}")

    def test_github_files_present_and_no_env_committed(self):
        root = Path(settings.BASE_DIR)
        for fname in ("README.md", "requirements.txt", ".gitignore", ".env.example", "LICENSE"):
            self.assertTrue((root / fname).exists(), f"Missing repo file: {fname}")
        self.assertFalse((root / ".env").exists(), ".env should not exist in repo root")
