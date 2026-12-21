from django.conf import settings
from django.core.validators import MaxValueValidator, MinValueValidator
from django.db import models


class ChildProfile(models.Model):
    LANGUAGE_ENGLISH = "en"
    LANGUAGE_ARABIC = "ar"
    LANGUAGE_CHOICES = [
        (LANGUAGE_ENGLISH, "English"),
        (LANGUAGE_ARABIC, "Arabic (العربية)"),
    ]

    parent = models.OneToOneField(
        settings.AUTH_USER_MODEL,
        on_delete=models.CASCADE,
        related_name="child_profile",
    )
    child_name = models.CharField(
        max_length=50,
        default="Superstar",
        help_text="The child's first name or nickname shown across the website.",
    )
    preferred_language = models.CharField(
        max_length=2,
        choices=LANGUAGE_CHOICES,
        default=LANGUAGE_ENGLISH,
    )
    background_music = models.BooleanField(default=True)
    voice_enabled = models.BooleanField(default=True)
    sound_effects = models.BooleanField(default=True)
    volume = models.PositiveSmallIntegerField(
        default=75,
        validators=[MinValueValidator(0), MaxValueValidator(100)],
    )
    total_stars = models.PositiveIntegerField(default=0)
    progress_reset_at = models.DateTimeField(null=True, blank=True)
    updated_at = models.DateTimeField(auto_now=True)
    created_at = models.DateTimeField(auto_now_add=True)

    class Meta:
        verbose_name = "Child Profile"
        verbose_name_plural = "Child Profiles"

    def __str__(self):
        return f"{self.child_name} ({self.parent.username})"
