from django.urls import path

from . import views

app_name = "parents"

urlpatterns = [
    path("", views.index, name="index"),
    path("login/", views.parent_login, name="login"),
    path("signup/", views.parent_signup, name="signup"),
    path("logout/", views.parent_logout, name="logout"),
    path("reset/", views.reset_progress, name="reset_progress"),
]
