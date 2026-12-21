# Kids Fun Learning World — GitHub Pages (Static Conversion Plan)

> **Status:** Step 1 (Inspection & Planning) complete. Awaiting approval before starting Step 2 (full static conversion).

This folder will contain the **100% static HTML/CSS/JavaScript version** of **Kids Fun Learning World** for direct hosting at:

- Repository: `https://github.com/yahyakn-cherukunnu/Kids-Fun-Learning-World`
- Target URL: `https://yahyakn-cherukunnu.github.io/Kids-Fun-Learning-World/`

The original Django project in the repository root remains untouched as a backup.

## Planned Static Structure

```text
github-pages/
├── index.html                  # Homepage (converted from templates/core/home.html)
├── parents.html                # Client-side Parent Settings & multi-profile manager
├── alphabet.html               # A–Z English Alphabet game (100% client-side)
├── numbers.html                # 1–20 English Numbers & tracing game (100% client-side)
├── animals.html                # 9 Animals & real audio guessing game
├── vegetables.html             # 12 Vegetables SVG learning game
├── arabic.html                 # 28 Arabic letters & 20 Arabic numbers (RTL)
├── rewards.html                # Rewards hub, achievements & audio settings panel
├── quizzes.html                # Super Kids Challenge (5/10/20 mixed quiz)
├── offline.html                # Offline fallback page
├── manifest.json               # Relative-path PWA manifest (scoped to repo subpath)
├── sw.js                       # Relative-path Service Worker (no /parents/ exclusion needed)
├── css/                        # Reused stylesheets from static/css/
├── js/                         # Reused/adapted scripts + static data/kflw_data.js
├── icons/                      # Reused PNG icons (180, 192, 512)
├── sounds/
│   ├── animals/                # 9 real licensed .ogg recordings + ATTRIBUTION.md
│   └── effects/                # 8 original .wav sound effects & music loop
└── README.md                   # This plan
```

## Key Conversion Principles
1. **No backend / no database:** All Django template tags (`{% url %}`, `{% static %}`, `{% include %}`, `{% if %}`, `{% for %}`, `{% csrf_token %}`) are removed and replaced with static HTML + Vanilla JS.
2. **Subpath-safe relative paths:** All links, asset paths, `manifest.json` (`start_url: "./"`, `scope: "./"`), and `sw.js` use **relative paths** so the site works cleanly under `/Kids-Fun-Learning-World/` on GitHub Pages.
3. **100% client-side data:** `alphabet.js` and `numbers.js` replace `fetch(cfg.answerUrl)` / `fetch(cfg.nextUrl)` with instant client-side Fisher-Yates question generation and checking using `js/kflw_data.js`.
4. **Multiple child profiles via `localStorage`:** Reuse `KFLWStore` (`kflw_store_v1`) unchanged—every child profile keeps isolated settings, stars, progress, and achievements.
5. **No Django login/signup required:** Replace server-side `@login_required` with an optional client-side **Parent Gate** (simple adult math check or optional browser-stored PIN) to protect Parent Settings from accidental child taps.
6. **Consistent footer on every page:** `Developed by Yahya Cherukunnu` + clickable `mailto:yahyakntrade@gmail.com`.
