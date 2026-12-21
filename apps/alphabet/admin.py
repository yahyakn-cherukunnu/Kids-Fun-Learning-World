from django.contrib import admin

from .models import AlphabetLetter, AlphabetProgress


@admin.register(AlphabetLetter)
class AlphabetLetterAdmin(admin.ModelAdmin):
    list_display = ("order", "uppercase", "lowercase", "example_word", "illustration", "color")
    ordering = ("order",)


@admin.register(AlphabetProgress)
class AlphabetProgressAdmin(admin.ModelAdmin):
    list_display = ("letter", "profile", "session_key", "mastered", "attempts", "first_correct_at")
    list_filter = ("mastered",)
