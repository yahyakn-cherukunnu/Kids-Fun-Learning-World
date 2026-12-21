from pathlib import Path

from django.conf import settings
from django.http import HttpResponse
from django.shortcuts import redirect, render
from django.views.decorators.http import require_GET


def home(request):
    return render(request, "core/home.html")


@require_GET
def offline(request):
    return render(request, "core/offline.html")


@require_GET
def service_worker(request):
    sw_path = Path(settings.BASE_DIR) / "static" / "sw.js"
    content = sw_path.read_text(encoding="utf-8")
    response = HttpResponse(content, content_type="application/javascript; charset=utf-8")
    response["Service-Worker-Allowed"] = "/"
    response["Cache-Control"] = "no-cache"
    return response


@require_GET
def set_language(request, lang_code):
    if lang_code in ("en", "ar"):
        request.session["ui_lang"] = lang_code
    next_url = request.GET.get("next", "")
    if next_url and next_url.startswith("/") and not next_url.startswith("//"):
        return redirect(next_url)
    return redirect("core:home")
