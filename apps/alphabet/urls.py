from django.urls import path

from . import views

app_name = "alphabet"

urlpatterns = [
    path("", views.index, name="index"),
    path("next/", views.next_question, name="next_question"),
    path("answer/", views.check_answer, name="check_answer"),
]
