from django.urls import path

from . import views

app_name = "vegetables"

urlpatterns = [
    path("", views.index, name="index"),
]
