document.addEventListener("DOMContentLoaded", () => {
    const cfg = window.ANIMALS_CONFIG;
    if (!cfg || !Array.isArray(cfg.animals) || cfg.animals.length < 4) return;

    const STORAGE_STARS_KEY = "kflw_animal_stars";
    const STORAGE_VOICE_KEY = "kflw_voice_enabled";

    const animals = cfg.animals;
    const bySlug = Object.fromEntries(animals.map((a) => [a.slug, a]));

    const starsEl = document.getElementById("animalStarsCount");
    const voiceToggleBtn = document.getElementById("voiceToggleBtn");
    const tabLearn = document.getElementById("tabLearn");
    const tabGame = document.getElementById("tabGame");
    const learnSection = document.getElementById("learnSection");
    const gameSection = document.getElementById("gameSection");
    const audioStatus = document.getElementById("audioStatus");
    const gameAudioStatus = document.getElementById("gameAudioStatus");
    const gameChoicesGrid = document.getElementById("gameChoicesGrid");
    const gameFeedback = document.getElementById("gameFeedback");
    const gameFeedbackTitle = document.getElementById("gameFeedbackTitle");
    const gameFeedbackDetail = document.getElementById("gameFeedbackDetail");
    const playQuizSoundBtn = document.getElementById("playQuizSoundBtn");
    const replayQuizSoundBtn = document.getElementById("replayQuizSoundBtn");
    const nextQuestionBtn = document.getElementById("nextQuestionBtn");
    const canvas = document.getElementById("celebrationCanvas");

    const prefersReduced = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    const volumeLevel = Math.max(0, Math.min(1, (cfg.defaultVolume || 75) / 100));

    // ---- Per-Child localStorage State (via KFLWStore) ----
    const store = window.KFLWStore;

    function readStars() {
        if (store) return store.getStarBreakdown().animalStars;
        try {
            return parseInt(localStorage.getItem(STORAGE_STARS_KEY) || "0", 10) || 0;
        } catch (err) {
            return 0;
        }
    }

    function saveStars(val) {
        if (store) {
            store.addCategoryStars("animalStars", 1);
            store.evaluateAchievements();
            return;
        }
        try {
            localStorage.setItem(STORAGE_STARS_KEY, String(val));
        } catch (err) {
            // Storage unavailable
        }
    }

    function readVoicePref() {
        if (store) return store.getActiveProfile().voiceEnabled;
        try {
            const raw = localStorage.getItem(STORAGE_VOICE_KEY);
            if (raw === "true") return true;
            if (raw === "false") return false;
        } catch (err) {
            // ignore
        }
        return Boolean(cfg.defaultVoiceEnabled);
    }

    function saveVoicePref(val) {
        if (store) {
            const active = store.getActiveProfile();
            store.updateProfile(active.id, { voiceEnabled: Boolean(val) });
            return;
        }
        try {
            localStorage.setItem(STORAGE_VOICE_KEY, String(val));
        } catch (err) {
            // ignore
        }
    }

    let stars = readStars();
    let voiceEnabled = readVoicePref();
    starsEl.textContent = stars;

    function updateVoiceButton() {
        voiceToggleBtn.textContent = voiceEnabled ? "🗣️ Voice: ON" : "🔇 Voice: OFF";
        voiceToggleBtn.classList.toggle("is-off", !voiceEnabled);
        voiceToggleBtn.setAttribute("aria-pressed", String(voiceEnabled));
    }
    updateVoiceButton();

    voiceToggleBtn.addEventListener("click", () => {
        voiceEnabled = !voiceEnabled;
        saveVoicePref(voiceEnabled);
        if (!voiceEnabled && "speechSynthesis" in window) {
            window.speechSynthesis.cancel();
        }
        updateVoiceButton();
    });

    // ---- Audio Controller (No overlapping playback, NO TTS fallback for animal sounds) ----
    let currentAudio = null;
    let activeCardEl = null;

    function showNotice(targetEl, msg) {
        if (!targetEl) return;
        if (!msg) {
            targetEl.textContent = "";
            targetEl.classList.add("is-hidden");
        } else {
            targetEl.textContent = msg;
            targetEl.classList.remove("is-hidden");
        }
    }

    function stopAllAudio() {
        if (currentAudio) {
            try {
                currentAudio.pause();
                currentAudio.currentTime = 0;
            } catch (err) {
                // ignore
            }
            currentAudio = null;
        }
        if ("speechSynthesis" in window) {
            try {
                window.speechSynthesis.cancel();
            } catch (err) {
                // ignore
            }
        }
        if (activeCardEl) {
            activeCardEl.classList.remove("is-playing");
            activeCardEl = null;
        }
    }

    function speakText(text) {
        if (!voiceEnabled || !("speechSynthesis" in window)) return;
        stopAllAudio();
        try {
            const utter = new SpeechSynthesisUtterance(text);
            utter.lang = "en-US";
            utter.rate = 0.9;
            utter.pitch = 1.06;
            utter.volume = volumeLevel;
            window.speechSynthesis.speak(utter);
        } catch (err) {
            // ignore
        }
    }

    function playAnimalAudio(animal, statusTarget, cardEl = null) {
        stopAllAudio();
        showNotice(statusTarget, "");

        if (!animal || !animal.audio_url) {
            showNotice(
                statusTarget,
                `Audio file for ${animal ? animal.name : "this animal"} is not available yet.`
            );
            return;
        }

        const audio = new Audio(animal.audio_url);
        audio.volume = volumeLevel;
        currentAudio = audio;
        if (cardEl) {
            activeCardEl = cardEl;
            cardEl.classList.add("is-playing");
        }

        const clearActive = () => {
            if (currentAudio === audio) currentAudio = null;
            if (activeCardEl === cardEl && cardEl) {
                cardEl.classList.remove("is-playing");
                activeCardEl = null;
            }
        };

        audio.addEventListener("ended", clearActive);
        audio.addEventListener("error", () => {
            clearActive();
            showNotice(
                statusTarget,
                `Could not play the sound file for ${animal.name}. Please check static/sounds/animals/.`
            );
        });

        const playPromise = audio.play();
        if (playPromise && typeof playPromise.catch === "function") {
            playPromise.catch(() => {
                clearActive();
                showNotice(
                    statusTarget,
                    `Tap "Play Sound" again to play the real ${animal.name} sound.`
                );
            });
        }
    }

    function triggerReaction(cardEl, reaction) {
        const icon = cardEl ? cardEl.querySelector(".animal-illustration") : null;
        if (!icon || prefersReduced) return;
        const cls = `react-${reaction || "bounce"}`;
        icon.classList.remove(cls);
        void icon.offsetWidth; // restart animation
        icon.classList.add(cls);
    }

    // ---- Fisher-Yates Shuffle ----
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

    // ---- Confetti Celebration ----
    function launchConfetti() {
        if (prefersReduced || !canvas) return;
        const ctx = canvas.getContext("2d");
        canvas.width = window.innerWidth;
        canvas.height = window.innerHeight;
        const colors = ["#ff476f", "#ffd93d", "#2ed573", "#1e9cff", "#9b59ff", "#ff8c24"];
        const particles = [];

        for (let i = 0; i < 80; i += 1) {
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

    // ---- Learn Mode Cards ----
    document.querySelectorAll(".animal-card").forEach((card) => {
        const slug = card.dataset.slug;
        const animal = bySlug[slug];
        if (!animal) return;

        card.addEventListener("click", (event) => {
            const trigger = event.target.closest("[data-action]");
            if (!trigger) return;
            const action = trigger.dataset.action;

            if (action === "sound" || action === "replay") {
                triggerReaction(card, animal.reaction);
                playAnimalAudio(animal, audioStatus, card);
            } else if (action === "name") {
                triggerReaction(card, animal.reaction);
                speakText(animal.name);
            }
        });

        const icon = card.querySelector(".animal-illustration");
        if (icon) {
            icon.addEventListener("keydown", (e) => {
                if (e.key === "Enter" || e.key === " ") {
                    e.preventDefault();
                    triggerReaction(card, animal.reaction);
                    playAnimalAudio(animal, audioStatus, card);
                }
            });
        }
    });

    // ---- Sound Guessing Game ----
    let lastSlug = null;
    let currentTarget = null;
    let roundLocked = false;
    const rewardedSlugsThisSession = new Set();

    function pickQuestion() {
        const pool = animals.filter((a) => a.slug !== lastSlug);
        const candidates = pool.length ? pool : animals;
        const target = fisherYatesShuffle(candidates)[0];
        const distractors = fisherYatesShuffle(
            animals.filter((a) => a.slug !== target.slug)
        ).slice(0, 3);
        const choices = fisherYatesShuffle([target, ...distractors]);

        lastSlug = target.slug;
        currentTarget = target;
        roundLocked = false;

        gameFeedback.className = "game-feedback is-hidden";
        nextQuestionBtn.classList.add("is-hidden");
        showNotice(gameAudioStatus, "");

        gameChoicesGrid.innerHTML = "";
        choices.forEach((choice) => {
            const btn = document.createElement("button");
            btn.type = "button";
            btn.className = "game-choice-btn";
            btn.dataset.slug = choice.slug;
            btn.style.setProperty("--choice-bg", choice.bg);
            btn.innerHTML = `
                <span class="choice-emoji" aria-hidden="true">${choice.emoji}</span>
                <span class="choice-label">${choice.name}</span>
            `;
            btn.addEventListener("click", () => handleGuess(btn, choice));
            gameChoicesGrid.appendChild(btn);
        });

        playAnimalAudio(target, gameAudioStatus);
    }

    function handleGuess(btn, choice) {
        if (roundLocked || !currentTarget) return;

        if (choice.slug === currentTarget.slug) {
            roundLocked = true;
            btn.classList.add("is-correct");
            gameChoicesGrid.querySelectorAll(".game-choice-btn").forEach((b) => {
                b.disabled = true;
            });

            let awarded = false;
            if (!rewardedSlugsThisSession.has(currentTarget.slug)) {
                rewardedSlugsThisSession.add(currentTarget.slug);
                stars += 1;
                saveStars(stars);
                starsEl.textContent = stars;
                awarded = true;
            }

            gameFeedback.className = "game-feedback is-success";
            gameFeedbackTitle.textContent = "CORRECT! ⭐";
            gameFeedbackDetail.textContent = awarded
                ? `Yes! It's a ${currentTarget.name}! You earned 1 star!`
                : `Yes! It's a ${currentTarget.name}! (${currentTarget.sound_label})`;
            nextQuestionBtn.classList.remove("is-hidden");

            launchConfetti();
            speakText(`Correct! It's a ${currentTarget.name}!`);
        } else {
            btn.classList.add("is-wrong");
            btn.disabled = true;
            gameFeedback.className = "game-feedback is-try";
            gameFeedbackTitle.textContent = "TRY AGAIN!";
            gameFeedbackDetail.textContent = `That's a ${choice.name}. Listen closely and try again!`;
            speakText(`Try again! That's a ${choice.name}.`);
        }
    }

    // Mode Switching
    function switchMode(mode) {
        stopAllAudio();
        const isGame = mode === "game";
        tabLearn.classList.toggle("is-active", !isGame);
        tabLearn.setAttribute("aria-selected", String(!isGame));
        tabGame.classList.toggle("is-active", isGame);
        tabGame.setAttribute("aria-selected", String(isGame));
        learnSection.classList.toggle("is-hidden", isGame);
        gameSection.classList.toggle("is-hidden", !isGame);

        if (isGame && !currentTarget) {
            pickQuestion();
        }
    }

    tabLearn.addEventListener("click", () => switchMode("learn"));
    tabGame.addEventListener("click", () => switchMode("game"));
    playQuizSoundBtn.addEventListener("click", () => {
        if (currentTarget) playAnimalAudio(currentTarget, gameAudioStatus);
    });
    replayQuizSoundBtn.addEventListener("click", () => {
        if (currentTarget) playAnimalAudio(currentTarget, gameAudioStatus);
    });
    nextQuestionBtn.addEventListener("click", pickQuestion);
});
