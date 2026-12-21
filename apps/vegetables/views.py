import json

from django.shortcuts import render

VEGETABLES_DATA = [
    {"slug": "carrot", "name": "Carrot", "article": "a", "color": "#ff8c24", "bg": "#fff3e0", "fact": "Carrots are crunchy and great for your eyes!"},
    {"slug": "potato", "name": "Potato", "article": "a", "color": "#b07d4f", "bg": "#f7efe6", "fact": "Potatoes grow cozy underground!"},
    {"slug": "tomato", "name": "Tomato", "article": "a", "color": "#ff476f", "bg": "#ffe8ee", "fact": "Tomatoes are bright, juicy, and red!"},
    {"slug": "cucumber", "name": "Cucumber", "article": "a", "color": "#20bf6b", "bg": "#e6fbf0", "fact": "Cucumbers are cool, green, and refreshing!"},
    {"slug": "onion", "name": "Onion", "article": "an", "color": "#a855f7", "bg": "#f4ebff", "fact": "Onions have lots of yummy layers!"},
    {"slug": "broccoli", "name": "Broccoli", "article": "a", "color": "#16a34a", "bg": "#e3fcef", "fact": "Broccoli looks like a tiny green tree!"},
    {"slug": "cabbage", "name": "Cabbage", "article": "a", "color": "#4ade80", "bg": "#ecfdf3", "fact": "Cabbage has big, leafy green circles!"},
    {"slug": "pumpkin", "name": "Pumpkin", "article": "a", "color": "#f97316", "bg": "#fff0e0", "fact": "Pumpkins are big, round, and bright orange!"},
    {"slug": "eggplant", "name": "Eggplant", "article": "an", "color": "#7c3aed", "bg": "#f1ebff", "fact": "Eggplants are smooth and shiny purple!"},
    {"slug": "corn", "name": "Corn", "article": "a", "color": "#eab308", "bg": "#fffbe0", "fact": "Corn has sweet golden kernels in rows!"},
    {"slug": "pepper", "name": "Pepper", "article": "a", "color": "#ef4444", "bg": "#ffe8e8", "fact": "Bell peppers are sweet and crunchy!"},
    {"slug": "lettuce", "name": "Lettuce", "article": "a", "color": "#22c55e", "bg": "#e8fdec", "fact": "Lettuce makes crispy, fresh salads!"},
]


def index(request):
    context = {
        "vegetables": VEGETABLES_DATA,
        "vegetables_json": json.dumps(VEGETABLES_DATA),
    }
    return render(request, "vegetables/game.html", context)
