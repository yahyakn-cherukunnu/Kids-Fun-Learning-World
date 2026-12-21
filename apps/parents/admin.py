from django.contrib import admin

from .models import ChildProfile


@admin.register(ChildProfile)
class ChildProfileAdmin(admin.ModelAdmin):
    list_display = (
        "child_name",
        "parent",
        "preferred_language",
        "background_music",
        "voice_enabled",
        "sound_effects",
        "volume",
        "total_stars",
        "updated_at",
    )
    list_filter = ("preferred_language", "background_music", "voice_enabled", "sound_effects")
    search_fields = ("child_name", "parent__username")
