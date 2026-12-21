from django.db import models

from apps.parents.models import ChildProfile


class NumberItem(models.Model):
    value = models.PositiveSmallIntegerField(unique=True)
    word = models.CharField(max_length=24)
    counting_emoji = models.CharField(max_length=16, default="⭐")
    color = models.CharField(max_length=16, default="#1e9cff")

    class Meta:
        ordering = ["value"]
        verbose_name = "Number Item"
        verbose_name_plural = "Number Items"

    def __str__(self):
        return f"{self.value} ({self.word})"


class NumberProgress(models.Model):
    profile = models.ForeignKey(
        ChildProfile,
        on_delete=models.CASCADE,
        related_name="number_progress",
        null=True,
        blank=True,
    )
    session_key = models.CharField(max_length=64, blank=True, db_index=True)
    number = models.ForeignKey(
        NumberItem,
        on_delete=models.CASCADE,
        related_name="progress_entries",
    )
    mastered = models.BooleanField(default=False)
    attempts = models.PositiveIntegerField(default=0)
    first_correct_at = models.DateTimeField(null=True, blank=True)
    updated_at = models.DateTimeField(auto_now=True)

    class Meta:
        verbose_name = "Number Progress"
        verbose_name_plural = "Number Progress"
        constraints = [
            models.UniqueConstraint(
                fields=["profile", "number"],
                condition=models.Q(profile__isnull=False),
                name="uniq_profile_number_item",
            ),
            models.UniqueConstraint(
                fields=["session_key", "number"],
                condition=models.Q(profile__isnull=True),
                name="uniq_session_number_item",
            ),
        ]

    def __str__(self):
        owner = self.profile.child_name if self.profile else f"guest:{self.session_key[:8]}"
        status = "mastered" if self.mastered else "learning"
        return f"{owner} - {self.number.value} ({status})"
