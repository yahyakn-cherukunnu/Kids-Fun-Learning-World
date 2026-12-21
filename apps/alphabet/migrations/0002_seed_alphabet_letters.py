from django.db import migrations

from apps.alphabet.data import ALPHABET_ITEMS


def seed_letters(apps, schema_editor):
    AlphabetLetter = apps.get_model("alphabet", "AlphabetLetter")
    for idx, (upper, lower, word, emoji, color) in enumerate(ALPHABET_ITEMS, start=1):
        AlphabetLetter.objects.update_or_create(
            uppercase=upper,
            defaults={
                "lowercase": lower,
                "example_word": word,
                "illustration": emoji,
                "color": color,
                "order": idx,
            },
        )


def unseed_letters(apps, schema_editor):
    AlphabetLetter = apps.get_model("alphabet", "AlphabetLetter")
    AlphabetLetter.objects.all().delete()


class Migration(migrations.Migration):
    dependencies = [
        ("alphabet", "0001_initial"),
    ]

    operations = [
        migrations.RunPython(seed_letters, unseed_letters),
    ]
