document.addEventListener("DOMContentLoaded", () => {
    const cfg = window.VEGETABLES_CONFIG;
    if (!cfg || !Array.isArray(cfg.vegetables) || cfg.vegetables.length < 4) return;

    const STORAGE_STARS_KEY = "kflw_veg_stars";
    const STORAGE_VOICE_KEY = "kflw_voice_enabled";

    const VEG_SVGS = {
        carrot: `<svg class="veg-svg" viewBox="0 0 120 120" xmlns="http://www.w3.org/2000/svg"><path d="M48 36 C46 16, 58 10, 60 32" fill="#20bf6b" stroke="#fff" stroke-width="3"/><path d="M58 34 C66 10, 82 16, 68 38" fill="#2ed573" stroke="#fff" stroke-width="3"/><path d="M34 44 Q60 28 86 46 L65 104 Q60 112 55 104 Z" fill="#ff8c24" stroke="#fff" stroke-width="4" stroke-linejoin="round"/><path d="M48 64 H62 M54 78 H66" stroke="#d95f02" stroke-width="3.5" stroke-linecap="round"/><circle cx="51" cy="54" r="3.5" fill="#2c2150"/><circle cx="69" cy="54" r="3.5" fill="#2c2150"/><path d="M54 64 Q60 69 66 64" fill="none" stroke="#6b2e00" stroke-width="3" stroke-linecap="round"/></svg>`,
        potato: `<svg class="veg-svg" viewBox="0 0 120 120" xmlns="http://www.w3.org/2000/svg"><ellipse cx="60" cy="64" rx="42" ry="33" fill="#c79563" stroke="#fff" stroke-width="5" transform="rotate(-8 60 64)"/><circle cx="38" cy="54" r="3.5" fill="#8c5a2b"/><circle cx="80" cy="76" r="4" fill="#8c5a2b"/><circle cx="66" cy="44" r="3" fill="#8c5a2b"/><circle cx="48" cy="62" r="4" fill="#2c2150"/><circle cx="72" cy="62" r="4" fill="#2c2150"/><path d="M53 72 Q60 78 67 72" fill="none" stroke="#4f2e12" stroke-width="3" stroke-linecap="round"/></svg>`,
        tomato: `<svg class="veg-svg" viewBox="0 0 120 120" xmlns="http://www.w3.org/2000/svg"><circle cx="60" cy="66" r="40" fill="#ff476f" stroke="#fff" stroke-width="5"/><ellipse cx="44" cy="50" rx="10" ry="6" fill="#fff" opacity="0.35" transform="rotate(-25 44 50)"/><path d="M40 34 L54 38 L60 22 L66 38 L80 34 L68 46 L60 40 L52 46 Z" fill="#20bf6b" stroke="#fff" stroke-width="2.5" stroke-linejoin="round"/><circle cx="46" cy="66" r="4.5" fill="#2c2150"/><circle cx="74" cy="66" r="4.5" fill="#2c2150"/><path d="M52 77 Q60 84 68 77" fill="none" stroke="#6b1025" stroke-width="3.2" stroke-linecap="round"/></svg>`,
        cucumber: `<svg class="veg-svg" viewBox="0 0 120 120" xmlns="http://www.w3.org/2000/svg"><rect x="38" y="14" width="44" height="92" rx="22" fill="#20bf6b" stroke="#fff" stroke-width="5" transform="rotate(24 60 60)"/><circle cx="52" cy="58" r="4" fill="#2c2150"/><circle cx="68" cy="65" r="4" fill="#2c2150"/><path d="M54 74 Q60 79 66 74" fill="none" stroke="#0d5c32" stroke-width="3" stroke-linecap="round"/><circle cx="66" cy="36" r="3" fill="#138547"/><circle cx="46" cy="84" r="3" fill="#138547"/></svg>`,
        onion: `<svg class="veg-svg" viewBox="0 0 120 120" xmlns="http://www.w3.org/2000/svg"><path d="M60 16 C64 28, 98 44, 96 72 C94 96, 78 106, 60 106 C42 106, 26 96, 24 72 C22 44, 56 28, 60 16 Z" fill="#a855f7" stroke="#fff" stroke-width="5"/><path d="M60 22 C44 46, 40 76, 60 104 C80 76, 76 46, 60 22 Z" fill="#c084fc" opacity="0.55"/><circle cx="47" cy="68" r="4" fill="#2c2150"/><circle cx="73" cy="68" r="4" fill="#2c2150"/><path d="M53 79 Q60 85 67 79" fill="none" stroke="#4c1d95" stroke-width="3" stroke-linecap="round"/></svg>`,
        broccoli: `<svg class="veg-svg" viewBox="0 0 120 120" xmlns="http://www.w3.org/2000/svg"><rect x="46" y="64" width="28" height="40" rx="12" fill="#86efac" stroke="#fff" stroke-width="4"/><circle cx="36" cy="52" r="20" fill="#16a34a" stroke="#fff" stroke-width="3"/><circle cx="84" cy="52" r="20" fill="#16a34a" stroke="#fff" stroke-width="3"/><circle cx="60" cy="36" r="24" fill="#22c55e" stroke="#fff" stroke-width="3"/><circle cx="60" cy="56" r="22" fill="#16a34a"/><circle cx="51" cy="50" r="4" fill="#2c2150"/><circle cx="69" cy="50" r="4" fill="#2c2150"/><path d="M54 60 Q60 65 66 60" fill="none" stroke="#0b4f26" stroke-width="3" stroke-linecap="round"/></svg>`,
        cabbage: `<svg class="veg-svg" viewBox="0 0 120 120" xmlns="http://www.w3.org/2000/svg"><circle cx="60" cy="62" r="42" fill="#22c55e" stroke="#fff" stroke-width="5"/><circle cx="60" cy="62" r="30" fill="#4ade80" opacity="0.85"/><circle cx="60" cy="62" r="18" fill="#bbf7d0" opacity="0.75"/><circle cx="46" cy="62" r="4.5" fill="#2c2150"/><circle cx="74" cy="62" r="4.5" fill="#2c2150"/><path d="M52 74 Q60 80 68 74" fill="none" stroke="#14532d" stroke-width="3" stroke-linecap="round"/></svg>`,
        pumpkin: `<svg class="veg-svg" viewBox="0 0 120 120" xmlns="http://www.w3.org/2000/svg"><rect x="53" y="16" width="14" height="22" rx="6" fill="#65a30d" stroke="#fff" stroke-width="3"/><ellipse cx="38" cy="68" rx="24" ry="34" fill="#ea580c" stroke="#fff" stroke-width="3"/><ellipse cx="82" cy="68" rx="24" ry="34" fill="#ea580c" stroke="#fff" stroke-width="3"/><ellipse cx="60" cy="68" rx="26" ry="36" fill="#fb923c" stroke="#fff" stroke-width="4"/><circle cx="49" cy="64" r="4.5" fill="#2c2150"/><circle cx="71" cy="64" r="4.5" fill="#2c2150"/><path d="M51 77 Q60 85 69 77" fill="none" stroke="#7c2d12" stroke-width="3.2" stroke-linecap="round"/></svg>`,
        eggplant: `<svg class="veg-svg" viewBox="0 0 120 120" xmlns="http://www.w3.org/2000/svg"><path d="M50 28 C44 48, 30 62, 34 86 C38 106, 82 106, 86 86 C90 62, 76 48, 70 28 Z" fill="#7c3aed" stroke="#fff" stroke-width="5"/><path d="M44 30 Q60 18 76 30 L70 42 L60 34 L50 42 Z" fill="#22c55e" stroke="#fff" stroke-width="3" stroke-linejoin="round"/><circle cx="49" cy="70" r="4.5" fill="#fff"/><circle cx="49" cy="70" r="2.2" fill="#2c2150"/><circle cx="71" cy="70" r="4.5" fill="#fff"/><circle cx="71" cy="70" r="2.2" fill="#2c2150"/><path d="M52 82 Q60 89 68 82" fill="none" stroke="#fff" stroke-width="3" stroke-linecap="round"/></svg>`,
        corn: `<svg class="veg-svg" viewBox="0 0 120 120" xmlns="http://www.w3.org/2000/svg"><ellipse cx="60" cy="54" rx="24" ry="38" fill="#facc15" stroke="#fff" stroke-width="4"/><path d="M36 52 H84 M38 68 H82 M40 36 H80" stroke="#eab308" stroke-width="3"/><path d="M24 62 Q42 74 58 104 Q32 98 24 62 Z" fill="#22c55e" stroke="#fff" stroke-width="3"/><path d="M96 62 Q78 74 62 104 Q88 98 96 62 Z" fill="#16a34a" stroke="#fff" stroke-width="3"/><circle cx="51" cy="50" r="4" fill="#2c2150"/><circle cx="69" cy="50" r="4" fill="#2c2150"/><path d="M53 60 Q60 66 67 60" fill="none" stroke="#713f12" stroke-width="3" stroke-linecap="round"/></svg>`,
        pepper: `<svg class="veg-svg" viewBox="0 0 120 120" xmlns="http://www.w3.org/2000/svg"><rect x="54" y="16" width="12" height="18" rx="5" fill="#22c55e" stroke="#fff" stroke-width="3"/><rect x="24" y="34" width="38" height="68" rx="20" fill="#ef4444" stroke="#fff" stroke-width="3"/><rect x="58" y="34" width="38" height="68" rx="20" fill="#ef4444" stroke="#fff" stroke-width="3"/><rect x="40" y="32" width="40" height="72" rx="20" fill="#f87171" stroke="#fff" stroke-width="3"/><circle cx="49" cy="64" r="4.5" fill="#2c2150"/><circle cx="71" cy="64" r="4.5" fill="#2c2150"/><path d="M52 76 Q60 83 68 76" fill="none" stroke="#7f1d1d" stroke-width="3" stroke-linecap="round"/></svg>`,
        lettuce: `<svg class="veg-svg" viewBox="0 0 120 120" xmlns="http://www.w3.org/2000/svg"><circle cx="38" cy="52" r="24" fill="#4ade80" stroke="#fff" stroke-width="3"/><circle cx="82" cy="52" r="24" fill="#4ade80" stroke="#fff" stroke-width="3"/><circle cx="60" cy="40" r="24" fill="#22c55e" stroke="#fff" stroke-width="3"/><circle cx="44" cy="78" r="24" fill="#22c55e" stroke="#fff" stroke-width="3"/><circle cx="76" cy="78" r="24" fill="#22c55e" stroke="#fff" stroke-width="3"/><circle cx="60" cy="64" r="28" fill="#86efac"/><circle cx="49" cy="62" r="4.5" fill="#2c2150"/><circle cx="71" cy="62" r="4.5" fill="#2c2150"/><path d="M52 74 Q60 80 68 74" fill="none" stroke="#14532d" stroke-width="3" stroke-linecap="round"/></svg>`,
    };

    const veggies = cfg.vegetables;
    const promptEl = document.getElementById("vegPrompt");
    const choicesGrid = document.getElementById("vegChoicesGrid");
    const feedbackEl = document.getElementById("vegFeedback");
    const feedbackTitle = document.getElementById("vegFeedbackTitle");
    const feedbackText = document.getElementById("vegFeedbackText");
    const revealEl = document.getElementById("vegReveal");
    const revealArt = document.getElementById("vegRevealArt");
    const revealName = document.getElementById("vegRevealName");
    const revealFact = document.getElementById("vegRevealFact");
    const nextBtn = document.getElementById("nextVegBtn");
    const replayBtn = document.getElementById("replayVoiceBtn");
    const voiceToggleBtn = document.getElementById("voiceToggleBtn");
    const starsEl = document.getElementById("vegStarsCount");
    const canvas = document.getElementById("celebrationCanvas");

    const prefersReduced = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    const volumeLevel = Math.max(0, Math.min(1, (cfg.defaultVolume || 75) / 100));

    function readStorage(key, fallback) {
        try {
            const v = localStorage.getItem(key);
            return v === null ? fallback : v;
        } catch (err) {
            return fallback;
        }
    }

    function writeStorage(key, value) {
        try {
            localStorage.setItem(key, String(value));
        } catch (err) {
            // ignore
        }
    }

    const store = window.KFLWStore;
    let stars = store ? store.getStarBreakdown().vegStars : (parseInt(readStorage(STORAGE_STARS_KEY, "0"), 10) || 0);
    let voiceEnabled = store
        ? store.getActiveProfile().voiceEnabled
        : readStorage(STORAGE_VOICE_KEY, String(cfg.defaultVoiceEnabled)) === "true";
    starsEl.textContent = stars;

    function updateVoiceBtn() {
        voiceToggleBtn.textContent = voiceEnabled ? "🗣️ Voice: ON" : "🔇 Voice: OFF";
        voiceToggleBtn.classList.toggle("is-off", !voiceEnabled);
        voiceToggleBtn.setAttribute("aria-pressed", String(voiceEnabled));
    }
    updateVoiceBtn();

    function stopSpeech() {
        if ("speechSynthesis" in window) {
            try {
                window.speechSynthesis.cancel();
            } catch (err) {
                // ignore
            }
        }
    }

    function speak(text) {
        if (!voiceEnabled || !("speechSynthesis" in window)) return;
        stopSpeech();
        try {
            const utter = new SpeechSynthesisUtterance(text);
            utter.lang = "en-US";
            utter.rate = 0.88;
            utter.pitch = 1.06;
            utter.volume = volumeLevel;
            window.speechSynthesis.speak(utter);
        } catch (err) {
            // ignore
        }
    }

    voiceToggleBtn.addEventListener("click", () => {
        voiceEnabled = !voiceEnabled;
        if (store) {
            const active = store.getActiveProfile();
            store.updateProfile(active.id, { voiceEnabled });
        } else {
            writeStorage(STORAGE_VOICE_KEY, voiceEnabled);
        }
        if (!voiceEnabled) stopSpeech();
        updateVoiceBtn();
    });

    function fisherYatesShuffle(list) {
        const arr = list.slice();
        for (let i = arr.length - 1; i > 0; i -= 1) {
            const j = Math.floor(Math.random() * (i + 1));
            const tmp = arr[i];
            arr[i] = arr[j];
            arr[j] = tmp;
        }
        return arr;
    }

    function launchConfetti() {
        if (prefersReduced || !canvas) return;
        const ctx = canvas.getContext("2d");
        canvas.width = window.innerWidth;
        canvas.height = window.innerHeight;
        const colors = ["#ff476f", "#ffd93d", "#2ed573", "#1e9cff", "#9b59ff", "#ff8c24"];
        const particles = [];

        for (let i = 0; i < 75; i += 1) {
            const angle = Math.random() * Math.PI * 2;
            const speed = 3 + Math.random() * 7;
            particles.push({
                x: canvas.width * 0.5,
                y: canvas.height * 0.35,
                vx: Math.cos(angle) * speed,
                vy: Math.sin(angle) * speed - 2.2,
                size: 6 + Math.random() * 6,
                color: colors[i % colors.length],
                life: 1,
                decay: 0.015 + Math.random() * 0.012,
            });
        }

        function frame() {
            ctx.clearRect(0, 0, canvas.width, canvas.height);
            let alive = false;
            particles.forEach((p) => {
                if (p.life <= 0) return;
                alive = true;
                p.x += p.vx;
                p.y += p.vy;
                p.vy += 0.18;
                p.life -= p.decay;
                ctx.globalAlpha = Math.max(0, p.life);
                ctx.fillStyle = p.color;
                ctx.fillRect(p.x, p.y, p.size, p.size * 0.7);
            });
            ctx.globalAlpha = 1;
            if (alive) {
                requestAnimationFrame(frame);
            } else {
                ctx.clearRect(0, 0, canvas.width, canvas.height);
            }
        }
        requestAnimationFrame(frame);
    }

    let lastSlug = null;
    let currentTarget = null;
    let lastSpokenPrompt = "";
    let roundLocked = false;
    const rewardedThisSession = new Set();

    function pickQuestion() {
        const pool = veggies.filter((v) => v.slug !== lastSlug);
        const target = fisherYatesShuffle(pool.length ? pool : veggies)[0];
        const distractors = fisherYatesShuffle(
            veggies.filter((v) => v.slug !== target.slug)
        ).slice(0, 3);
        const choices = fisherYatesShuffle([target, ...distractors]);

        lastSlug = target.slug;
        currentTarget = target;
        roundLocked = false;
        lastSpokenPrompt = `Can you find the ${target.name.toLowerCase()}?`;

        promptEl.textContent = lastSpokenPrompt;
        feedbackEl.className = "veg-feedback is-hidden";
        revealEl.classList.add("is-hidden");
        nextBtn.classList.add("is-hidden");

        choicesGrid.innerHTML = "";
        choices.forEach((choice) => {
            const btn = document.createElement("button");
            btn.type = "button";
            btn.className = "veg-choice-btn";
            btn.dataset.slug = choice.slug;
            btn.style.setProperty("--choice-bg", choice.bg);
            btn.innerHTML = `
                ${VEG_SVGS[choice.slug] || ""}
                <span class="veg-choice-label">${choice.name}</span>
            `;
            btn.addEventListener("click", () => handleGuess(btn, choice));
            choicesGrid.appendChild(btn);
        });

        speak(lastSpokenPrompt);
    }

    function handleGuess(btn, choice) {
        if (roundLocked || !currentTarget) return;

        if (choice.slug === currentTarget.slug) {
            roundLocked = true;
            btn.classList.add("is-correct");
            choicesGrid.querySelectorAll(".veg-choice-btn").forEach((b) => {
                b.disabled = true;
            });

            let awarded = false;
            if (!rewardedThisSession.has(currentTarget.slug)) {
                rewardedThisSession.add(currentTarget.slug);
                stars += 1;
                if (store) {
                    store.addCategoryStars("vegStars", 1);
                    store.evaluateAchievements();
                } else {
                    writeStorage(STORAGE_STARS_KEY, stars);
                }
                starsEl.textContent = stars;
                awarded = true;
            }

            const praise = `Excellent! This is ${currentTarget.article} ${currentTarget.name.toLowerCase()}!`;
            feedbackEl.className = "veg-feedback is-success";
            feedbackTitle.textContent = "EXCELLENT! ⭐";
            feedbackText.textContent = awarded ? `${praise} (+1 star!)` : praise;

            revealArt.innerHTML = VEG_SVGS[currentTarget.slug] || "";
            revealName.textContent = currentTarget.name;
            revealFact.textContent = currentTarget.fact;
            revealEl.classList.remove("is-hidden");
            nextBtn.classList.remove("is-hidden");

            lastSpokenPrompt = praise;
            launchConfetti();
            speak(praise);
        } else {
            btn.classList.add("is-wrong");
            btn.disabled = true;
            const retryMsg = "Good try! Let's try again!";
            feedbackEl.className = "veg-feedback is-try";
            feedbackTitle.textContent = "TRY AGAIN!";
            feedbackText.textContent = retryMsg;
            speak(retryMsg);
        }
    }

    replayBtn.addEventListener("click", () => {
        if (lastSpokenPrompt) speak(lastSpokenPrompt);
    });
    nextBtn.addEventListener("click", pickQuestion);

    pickQuestion();
});
