from django.contrib import messages
from django.contrib.auth import login, logout
from django.contrib.auth.decorators import login_required
from django.shortcuts import redirect, render
from django.utils import timezone
from django.views.decorators.http import require_POST

from .forms import ChildProfileForm, ParentLoginForm, ParentSignupForm, ResetProgressForm
from .models import ChildProfile


def parent_login(request):
    if request.user.is_authenticated:
        return redirect("parents:index")

    form = ParentLoginForm(request, data=request.POST or None)
    if request.method == "POST" and form.is_valid():
        user = form.get_user()
        login(request, user)
        profile, _ = ChildProfile.objects.get_or_create(parent=user)
        request.session["ui_lang"] = profile.preferred_language
        messages.success(request, f"Welcome back! You can manage {profile.child_name}'s settings.")
        return redirect("parents:index")

    return render(request, "parents/login.html", {"form": form})


def parent_signup(request):
    if request.user.is_authenticated:
        return redirect("parents:index")

    form = ParentSignupForm(request.POST or None)
    if request.method == "POST" and form.is_valid():
        user = form.save()
        child_name = form.cleaned_data["child_name"]
        ChildProfile.objects.create(parent=user, child_name=child_name)
        login(request, user)
        messages.success(request, f"Parent account created for {child_name}!")
        return redirect("parents:index")

    return render(request, "parents/signup.html", {"form": form})


@require_POST
def parent_logout(request):
    logout(request)
    messages.info(request, "You have been signed out of Parent Settings.")
    return redirect("core:home")


@login_required(login_url="parents:login")
def index(request):
    profile, _ = ChildProfile.objects.get_or_create(parent=request.user)
    if request.method == "POST":
        form = ChildProfileForm(request.POST, instance=profile)
        if form.is_valid():
            saved_profile = form.save()
            request.session["ui_lang"] = saved_profile.preferred_language
            messages.success(
                request,
                f"Settings saved for {saved_profile.child_name}!",
            )
            return redirect("parents:index")
        messages.error(request, "Please fix the errors highlighted below.")
    else:
        form = ChildProfileForm(instance=profile)

    return render(
        request,
        "parents/settings.html",
        {
            "form": form,
            "profile": profile,
        },
    )


@login_required(login_url="parents:login")
def reset_progress(request):
    profile, _ = ChildProfile.objects.get_or_create(parent=request.user)
    if request.method == "POST":
        form = ResetProgressForm(request.user, request.POST)
        if form.is_valid():
            profile.total_stars = 0
            profile.progress_reset_at = timezone.now()
            profile.save(update_fields=["total_stars", "progress_reset_at", "updated_at"])
            request.session["total_stars"] = 0
            messages.success(
                request,
                f"Learning progress and stars for {profile.child_name} have been reset to 0.",
            )
            return redirect("parents:index")
        messages.error(request, "Could not reset progress. Please check the form errors.")
    else:
        form = ResetProgressForm(request.user)

    return render(
        request,
        "parents/reset_confirm.html",
        {
            "form": form,
            "profile": profile,
        },
    )
