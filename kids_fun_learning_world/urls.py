"""URL configuration for kids_fun_learning_world project."""

from django.conf import settings
from django.conf.urls.static import static
from django.contrib import admin
from django.urls import include, path

urlpatterns = [
    path("admin/", admin.site.urls),
    path("", include("apps.core.urls")),
    path("parents/", include("apps.parents.urls")),
    path("alphabet/", include("apps.alphabet.urls")),
    path("numbers/", include("apps.numbers.urls")),
    path("animals/", include("apps.animals.urls")),
    path("vegetables/", include("apps.vegetables.urls")),
    path("arabic/", include("apps.arabic.urls")),
    path("quizzes/", include("apps.quizzes.urls")),
    path("rewards/", include("apps.rewards.urls")),
]

if settings.DEBUG:
    urlpatterns += static(settings.MEDIA_URL, document_root=settings.MEDIA_ROOT)
