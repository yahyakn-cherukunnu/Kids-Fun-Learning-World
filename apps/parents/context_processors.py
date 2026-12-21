from .models import ChildProfile


def get_active_child_profile(request):
    """Return the active ChildProfile for the request, or None if none exists yet."""
    user = getattr(request, "user", None)
    if user and user.is_authenticated:
        profile, _ = ChildProfile.objects.get_or_create(parent=user)
        return profile
    # Fallback for kid-facing pages when the parent is signed out.
    return ChildProfile.objects.order_by("-updated_at").first()


def child_profile_context(request):
    """Expose saved child profile settings across every template."""
    profile = get_active_child_profile(request)
    child_name = profile.child_name if profile else "little superstar"
    default_lang = profile.preferred_language if profile else "en"
    ui_lang = request.session.get("ui_lang", default_lang)
    if ui_lang not in ("en", "ar"):
        ui_lang = "en"

    return {
        "child_profile": profile,
        "child_name": child_name,
        "total_stars": profile.total_stars if profile else request.session.get("total_stars", 0),
        "ui_lang": ui_lang,
        "is_rtl": ui_lang == "ar",
        "audio_settings": {
            "background_music": profile.background_music if profile else True,
            "voice_enabled": profile.voice_enabled if profile else True,
            "sound_effects": profile.sound_effects if profile else True,
            "volume": profile.volume if profile else 75,
        },
    }
