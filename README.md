# Kids Fun Learning World 🌈

A colourful, interactive, mobile-first Django web application and Progressive Web App (PWA) designed for **children aged 3–6 years** to learn and play with joy!

## Main Learning Features
- **Rainbow 3D Cartoon Homepage (`/`):** Animated clouds, balloons, stars, bubbles, cute animal mascots, language toggle (`EN` / `العربية`), Total Stars badge, and Parent Settings link.
- **Parent Settings (`/parents/`):** Protected parent login/signup, Child Profile (name, preferred language, audio toggles, volume slider), and password-confirmed progress reset.
- **English Alphabet Game (`/alphabet/`):** All 26 letters A–Z (uppercase & lowercase), shuffled 4-choice quiz, cartoon illustrations, voice pronunciation, confetti celebrations, and first-correct star rewards.
- **English Numbers Game (`/numbers/`):** Numbers 1–20 with counting objects, voice pronunciation, celebrations, and an interactive **mouse & finger tracing pad** (`Clear` & `Try Again`).
- **Animal Learning World (`/animals/`):** 9 animals (Cow, Cat, Dog, Lion, Duck, Sheep, Elephant, Monkey, Horse) with **real licensed audio recordings** (`static/sounds/animals/`), animated reactions, and a Sound Guessing Game.
- **Vegetable Learning Game (`/vegetables/`):** 12 vegetables with custom inline cartoon SVG illustrations, Fisher-Yates shuffled quiz, voice pronunciation, and happy celebrations.
- **Arabic Learning World (`/arabic/`):** Full **RTL** layout teaching all **28 Arabic letters** and **20 Arabic numbers (`١`–`٢٠`)** with Arabic names, English transliterations/meanings, learn cards, and interactive quizzes.
- **Common Voice, Sound & Reward Hub (`/rewards/`):** Prioritises natural **Indian English (`en-IN`)** and **Modern Standard Arabic (`ar-SA`)** browser voices, 8 real WAV sound effects & gentle looping background music, progress bars, audio settings panel, and 7 unlockable achievements.
- **Super Kids Challenge (`/quizzes/`):** Mixed 5 / 10 / 20 question quiz across all 6 categories (115 unique questions) ending in a **Grand Celebration** with fireworks, balloons, dancing animals, applause, and a personalised congratulation message.
- **PWA Support:** Web app manifest (`short_name: "Kids Fun"`), PNG app icons (`180x180`, `192x192`, `512x512`), service worker (`/sw.js`), and a friendly `/offline/` fallback page.

## Technology Stack
- **Backend:** Python 3.13, Django 5.2, SQLite (default local DB)
- **Frontend:** HTML5, CSS3 (mobile-first, RTL-ready, smooth animations), Vanilla JavaScript
- **Audio:** Real licensed `.ogg` animal recordings + original 16-bit PCM `.wav` sound effects + browser Web Speech API (`speechSynthesis`)
- **Static Files:** WhiteNoise (production manifest storage when `DEBUG=False`)

## Project Structure
```text
Kids_Fun_Learning_World/
├── kids_fun_learning_world/   # Settings, root URLs, WSGI/ASGI
├── apps/
│   ├── core/                  # Homepage, language switcher, PWA /sw.js & /offline/
│   ├── parents/               # Protected Parent Settings & ChildProfile
│   ├── alphabet/              # A–Z English Alphabet game
│   ├── numbers/               # 1–20 English Numbers & tracing game
│   ├── animals/               # 9 Animals & real audio guessing game
│   ├── vegetables/            # 12 Vegetables SVG learning game
│   ├── arabic/                # 28 Arabic letters & 20 Arabic numbers (RTL)
│   ├── quizzes/               # Super Kids Challenge (mixed quiz)
│   └── rewards/               # Common rewards, achievements & audio panel
├── templates/                 # HTML templates & shared partials (footer, PWA head)
├── static/
│   ├── css/                   # Module stylesheets
│   ├── js/                    # Module scripts & common kflw_audio.js engine
│   ├── icons/                 # PWA PNG icons (180, 192, 512)
│   ├── sounds/animals/        # 9 real licensed .ogg animal sounds + ATTRIBUTION.md
│   ├── sounds/effects/        # 8 original .wav SFX & background music files
│   ├── manifest.json          # PWA Web App Manifest
│   └── sw.js                  # Service Worker
├── .env.example
├── .gitignore
├── LICENSE                    # MIT License
├── requirements.txt
└── manage.py
```

## Installation & Running Locally

```powershell
# 1. Activate your Python virtual environment and install dependencies
pip install -r requirements.txt

# 2. (Optional) Copy .env.example to .env and set SECRET_KEY for production
copy .env.example .env

# 3. Apply database migrations (includes seeded A–Z and 1–20 data)
python manage.py migrate

# 4. Run the Django development server
python manage.py runserver
```

Open **`http://127.0.0.1:8000/`** in your browser.

## PWA Installation Instructions
- **Android (Chrome / Edge):** Open the site over HTTPS (or `localhost`), tap the menu (`⋮`), and choose **Add to Home screen / Install app**.
- **iPhone / iPad (Safari):** Tap the **Share** button and choose **Add to Home Screen**.
- **Offline Support:** Static CSS, JavaScript, app icons, WAV sound effects, and the friendly `/offline/` page are cached by `/sw.js`. Private `/parents/` and `/admin/` pages are never cached for safety.

## Audio & Browser Compatibility
- Uses browser `speechSynthesis` preferring Indian English (`en-IN`) for English and Modern Standard Arabic (`ar-SA`) for Arabic. Voice availability varies by device OS/browser; graceful fallbacks are built in.
- Animal sounds use real `.ogg` files (see [ATTRIBUTION.md](static/sounds/animals/ATTRIBUTION.md) for Wikimedia Commons licenses).
- Sound effects and gentle background music use original 16-bit PCM `.wav` files in `static/sounds/effects/`.

## License & Contact
Released under the **MIT License**.

Developed by **Yahya Cherukunnu**  
Email: [yahyakntrade@gmail.com](mailto:yahyakntrade@gmail.com)
