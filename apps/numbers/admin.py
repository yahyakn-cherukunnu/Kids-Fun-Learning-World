from django.contrib import admin

from .models import NumberItem, NumberProgress


@admin.register(NumberItem)
class NumberItemAdmin(admin.ModelAdmin):
    list_display = ("value", "word", "counting_emoji", "color")
    ordering = ("value",)


@admin.register(NumberProgress)
class NumberProgressAdmin(admin.ModelAdmin):
    list_display = ("number", "profile", "session_key", "mastered", "attempts", "first_correct_at")
    list_filter = ("mastered",)
