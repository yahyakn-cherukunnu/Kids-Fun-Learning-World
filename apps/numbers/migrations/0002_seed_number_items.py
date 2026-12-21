from django.db import migrations

from apps.numbers.data import NUMBER_ITEMS


def seed_numbers(apps, schema_editor):
    NumberItem = apps.get_model("numbers", "NumberItem")
    for value, word, emoji, color in NUMBER_ITEMS:
        NumberItem.objects.update_or_create(
            value=value,
            defaults={
                "word": word,
                "counting_emoji": emoji,
                "color": color,
            },
        )


def unseed_numbers(apps, schema_editor):
    NumberItem = apps.get_model("numbers", "NumberItem")
    NumberItem.objects.all().delete()


class Migration(migrations.Migration):
    dependencies = [
        ("numbers", "0001_initial"),
    ]

    operations = [
        migrations.RunPython(seed_numbers, unseed_numbers),
    ]
