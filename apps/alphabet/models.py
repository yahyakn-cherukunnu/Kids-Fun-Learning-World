from django.db import models

from apps.parents.models import ChildProfile


class AlphabetLetter(models.Model):
    uppercase = models.CharField(max_length=1, unique=True)
    lowercase = models.CharField(max_length=1)
    example_word = models.CharField(max_length=40)
    illustration = models.CharField(max_length=16)
    color = models.CharField(max_length=16, default="#ff476f")
    order = models.PositiveSmallIntegerField(default=0)

    class Meta:
        ordering = ["order", "uppercase"]
        verbose_name = "Alphabet Letter"
        verbose_name_plural = "Alphabet Letters"

    def __str__(self):
        return f"{self.uppercase}{self.lowercase} - {self.example_word}"


class AlphabetProgress(models.Model):
    profile = models.ForeignKey(
        ChildProfile,
        on_delete=models.CASCADE,
        related_name="alphabet_progress",
        null=True,
        blank=True,
    )
    session_key = models.CharField(max_length=64, blank=True, db_index=True)
    letter = models.ForeignKey(
        AlphabetLetter,
        on_delete=models.CASCADE,
        related_name="progress_entries",
    )
    mastered = models.BooleanField(default=False)
    attempts = models.PositiveIntegerField(default=0)
    first_correct_at = models.DateTimeField(null=True, blank=True)
    updated_at = models.DateTimeField(auto_now=True)

    class Meta:
        verbose_name = "Alphabet Progress"
        verbose_name_plural = "Alphabet Progress"
        constraints = [
            models.UniqueConstraint(
                fields=["profile", "letter"],
                condition=models.Q(profile__isnull=False),
                name="uniq_profile_alphabet_letter",
            ),
            models.UniqueConstraint(
                fields=["session_key", "letter"],
                condition=models.Q(profile__isnull=True),
                name="uniq_session_alphabet_letter",
            ),
        ]

    def __str__(self):
        owner = self.profile.child_name if self.profile else f"guest:{self.session_key[:8]}"
        status = "mastered" if self.mastered else "learning"
        return f"{owner} - {self.letter.uppercase} ({status})"
