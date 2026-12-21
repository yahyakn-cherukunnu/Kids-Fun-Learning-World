from django.urls import path

from . import views

app_name = "arabic"

urlpatterns = [
    path("", views.index, name="index"),
]
