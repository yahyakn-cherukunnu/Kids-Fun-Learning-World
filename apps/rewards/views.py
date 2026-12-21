from django.shortcuts import render


def index(request):
    """Render the rewards hub; all stars, progress, and achievements load from localStorage."""
    context = {
        "server_stars": 0,
        "alpha_mastered": 0,
        "numbers_mastered": 0,
    }
    return render(request, "rewards/hub.html", context)
