from django import forms
from django.contrib.auth.forms import AuthenticationForm, UserCreationForm
from django.contrib.auth.models import User

from .models import ChildProfile


class ChildProfileForm(forms.ModelForm):
    class Meta:
        model = ChildProfile
        fields = [
            "child_name",
            "preferred_language",
            "background_music",
            "voice_enabled",
            "sound_effects",
            "volume",
        ]
        labels = {
            "child_name": "Child's Name",
            "preferred_language": "Preferred Language",
            "background_music": "Background Music",
            "voice_enabled": "Voice Narration",
            "sound_effects": "Sound Effects",
            "volume": "Volume Control",
        }
        widgets = {
            "child_name": forms.TextInput(
                attrs={
                    "class": "form-input",
                    "placeholder": "e.g. Amina or Leo",
                    "maxlength": 50,
                    "autocomplete": "off",
                }
            ),
            "preferred_language": forms.Select(attrs={"class": "form-select"}),
            "background_music": forms.CheckboxInput(attrs={"class": "toggle-input"}),
            "voice_enabled": forms.CheckboxInput(attrs={"class": "toggle-input"}),
            "sound_effects": forms.CheckboxInput(attrs={"class": "toggle-input"}),
            "volume": forms.NumberInput(
                attrs={
                    "class": "volume-slider",
                    "type": "range",
                    "min": 0,
                    "max": 100,
                    "step": 1,
                }
            ),
        }

    def clean_child_name(self):
        name = (self.cleaned_data.get("child_name") or "").strip()
        if not name:
            raise forms.ValidationError("Please enter your child's name.")
        if len(name) < 2:
            raise forms.ValidationError("Name must be at least 2 characters long.")
        if any(ord(ch) < 32 for ch in name):
            raise forms.ValidationError("Name contains invalid characters.")
        return name

    def clean_volume(self):
        volume = self.cleaned_data.get("volume")
        if volume is None or volume < 0 or volume > 100:
            raise forms.ValidationError("Volume must be between 0 and 100.")
        return volume


class ResetProgressForm(forms.Form):
    confirm_reset = forms.BooleanField(
        required=True,
        label="I confirm I want to reset all learning progress and stars to 0.",
        error_messages={"required": "Please check the confirmation box before resetting progress."},
    )
    parent_password = forms.CharField(
        required=True,
        label="Parent Password",
        widget=forms.PasswordInput(
            attrs={
                "class": "form-input",
                "placeholder": "Enter your parent password to confirm",
                "autocomplete": "current-password",
            }
        ),
    )

    def __init__(self, user, *args, **kwargs):
        super().__init__(*args, **kwargs)
        self.user = user

    def clean_parent_password(self):
        password = self.cleaned_data.get("parent_password")
        if not self.user.check_password(password):
            raise forms.ValidationError("Incorrect parent password. Progress was not reset.")
        return password


class ParentLoginForm(AuthenticationForm):
    username = forms.CharField(
        widget=forms.TextInput(
            attrs={"class": "form-input", "placeholder": "Parent username", "autocomplete": "username"}
        )
    )
    password = forms.CharField(
        widget=forms.PasswordInput(
            attrs={"class": "form-input", "placeholder": "Password", "autocomplete": "current-password"}
        )
    )


class ParentSignupForm(UserCreationForm):
    email = forms.EmailField(
        required=False,
        widget=forms.EmailInput(
            attrs={"class": "form-input", "placeholder": "Email (optional)", "autocomplete": "email"}
        ),
    )
    child_name = forms.CharField(
        max_length=50,
        required=True,
        label="Child's Name",
        widget=forms.TextInput(
            attrs={"class": "form-input", "placeholder": "e.g. Amina or Leo", "maxlength": 50}
        ),
    )

    class Meta:
        model = User
        fields = ("username", "email")

    def __init__(self, *args, **kwargs):
        super().__init__(*args, **kwargs)
        self.fields["username"].widget.attrs.update({"class": "form-input", "placeholder": "Choose a username"})
        self.fields["password1"].widget.attrs.update({"class": "form-input", "placeholder": "Create a password"})
        self.fields["password2"].widget.attrs.update({"class": "form-input", "placeholder": "Confirm password"})

    def clean_child_name(self):
        name = (self.cleaned_data.get("child_name") or "").strip()
        if len(name) < 2:
            raise forms.ValidationError("Please enter a child name with at least 2 characters.")
        return name
