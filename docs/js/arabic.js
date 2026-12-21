document.addEventListener("DOMContentLoaded", () => {
    const cfg = window.ARABIC_CONFIG;
    if (!cfg || !Array.isArray(cfg.letters) || !Array.isArray(cfg.numbers)) return;

    const STORAGE_STARS_KEY = "kflw_arabic_stars";
    const STORAGE_VOICE_KEY = "kflw_voice_enabled";

    const tabLetters = document.getElementById("tabLetters");
    const tabNumbers = document.getElementById("tabNumbers");
    const subLearn = document.getElementById("subLearn");
    const subQuiz = document.getElementById("subQuiz");
    const lettersLearnSection = document.getElementById("lettersLearnSection");
    const numbersLearnSection = document.getElementById("numbersLearnSection");
    const quizSection = document.getElementById("quizSection");
    const quizPrompt = document.getElementById("quizPrompt");
    const quizPromptEn = document.getElementById("quizPromptEn");
    const quizChoicesGrid = document.getElementById("quizChoicesGrid");
    const quizFeedback = document.getElementById("quizFeedback");
    const quizFeedbackAr = document.getElementById("quizFeedbackAr");
    const quizFeedbackEn = document.getElementById("quizFeedbackEn");
    const quizReplayBtn = document.getElementById("quizReplayBtn");
    const quizNextBtn = document.getElementById("quizNextBtn");
    const voiceToggleBtn = document.getElementById("voiceToggleBtn");
    const voiceNotice = document.getElementById("voiceNotice");
    const starsEl = document.getElementById("arabicStarsCount");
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

    function writeStorage(key, val) {
        try {
            localStorage.setItem(key, String(val));
        } catch (err) {
            // ignore
        }
    }

    const store = window.KFLWStore;
    let stars = store ? store.getStarBreakdown().arabicStars : (parseInt(readStorage(STORAGE_STARS_KEY, "0"), 10) || 0);
    let voiceEnabled = store
        ? store.getActiveProfile().voiceEnabled
        : readStorage(STORAGE_VOICE_KEY, String(cfg.defaultVoiceEnabled)) === "true";
    starsEl.textContent = stars;

    function updateVoiceBtn() {
        voiceToggleBtn.textContent = voiceEnabled ? "🗣️ الصوت: تشغيل" : "🔇 الصوت: إيقاف";
        voiceToggleBtn.classList.toggle("is-off", !voiceEnabled);
        voiceToggleBtn.setAttribute("aria-pressed", String(voiceEnabled));
    }
    updateVoiceBtn();

    // ---- Arabic Speech Synthesis with Graceful Fallback ----
    function stopSpeech() {
        if ("speechSynthesis" in window) {
            try {
                window.speechSynthesis.cancel();
            } catch (err) {
                // ignore
            }
        }
    }

    function showNotice(msg) {
        if (!msg) {
            voiceNotice.textContent = "";
            voiceNotice.classList.add("is-hidden");
        } else {
            voiceNotice.textContent = msg;
            voiceNotice.classList.remove("is-hidden");
        }
    }

    function pickArabicVoice() {
        if (!("speechSynthesis" in window)) return null;
        const voices = window.speechSynthesis.getVoices() || [];
        return (
            voices.find((v) => v.lang && v.lang.toLowerCase().startsWith("ar-sa")) ||
            voices.find((v) => v.lang && v.lang.toLowerCase().startsWith("ar")) ||
            null
        );
    }

    function speakArabic(text) {
        if (!voiceEnabled) return;
        if (!("speechSynthesis" in window)) {
            showNotice("Arabic voice playback is not supported in this browser. Read the Arabic text and transliteration aloud together!");
            return;
        }
        stopSpeech();
        const arVoice = pickArabicVoice();
        if (!arVoice && (window.speechSynthesis.getVoices() || []).length > 0) {
            showNotice("No Arabic TTS voice is installed on this device yet. Showing written Arabic names and transliterations.");
            return;
        }
        showNotice("");
        try {
            const utter = new SpeechSynthesisUtterance(text);
            utter.lang = arVoice ? arVoice.lang : "ar-SA";
            if (arVoice) utter.voice = arVoice;
            utter.rate = 0.85;
            utter.pitch = 1.05;
            utter.volume = volumeLevel;
            window.speechSynthesis.speak(utter);
        } catch (err) {
            showNotice("Could not play Arabic voice on this device.");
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

    // ---- Learn Cards Click Binding ----
    document.querySelectorAll(".ar-item-card").forEach((card) => {
        const btn = card.querySelector(".ar-btn-speak");
        const glyph = card.querySelector(".ar-glyph");
        const text = btn ? btn.dataset.speak : "";

        const playCard = () => {
            if (glyph && !prefersReduced) {
                glyph.classList.remove("is-pop");
                void glyph.offsetWidth;
                glyph.classList.add("is-pop");
            }
            if (text) speakArabic(text);
        };

        if (btn) btn.addEventListener("click", playCard);
        if (glyph) {
            glyph.addEventListener("click", playCard);
            glyph.addEventListener("keydown", (e) => {
                if (e.key === "Enter" || e.key === " ") {
                    e.preventDefault();
                    playCard();
                }
            });
        }
    });

    // ---- Tabs & Quiz State ----
    let topic = "letters"; // "letters" | "numbers"
    let mode = "learn"; // "learn" | "quiz"
    let lastLetterSlug = null;
    let lastNumberVal = null;
    let currentTarget = null;
    let lastSpokenText = "";
    let roundLocked = false;
    const rewardedKeysThisSession = new Set();

    function syncViews() {
        stopSpeech();
        const isLetters = topic === "letters";
        const isQuiz = mode === "quiz";

        tabLetters.classList.toggle("is-active", isLetters);
        tabLetters.setAttribute("aria-selected", String(isLetters));
        tabNumbers.classList.toggle("is-active", !isLetters);
        tabNumbers.setAttribute("aria-selected", String(!isLetters));

        subLearn.classList.toggle("is-active", !isQuiz);
        subLearn.setAttribute("aria-selected", String(!isQuiz));
        subQuiz.classList.toggle("is-active", isQuiz);
        subQuiz.setAttribute("aria-selected", String(isQuiz));

        lettersLearnSection.classList.toggle("is-hidden", isQuiz || !isLetters);
        numbersLearnSection.classList.toggle("is-hidden", isQuiz || isLetters);
        quizSection.classList.toggle("is-hidden", !isQuiz);

        if (isQuiz) {
            pickQuizQuestion();
        }
    }

    function pickQuizQuestion() {
        roundLocked = false;
        quizFeedback.className = "quiz-feedback is-hidden";
        quizNextBtn.classList.add("is-hidden");
        quizChoicesGrid.innerHTML = "";

        if (topic === "letters") {
            const pool = cfg.letters.filter((l) => l.slug !== lastLetterSlug);
            const target = fisherYatesShuffle(pool.length ? pool : cfg.letters)[0];
            const distractors = fisherYatesShuffle(
                cfg.letters.filter((l) => l.slug !== target.slug)
            ).slice(0, 3);
            const choices = fisherYatesShuffle([target, ...distractors]);

            lastLetterSlug = target.slug;
            currentTarget = { kind: "letter", key: `letter:${target.slug}`, item: target };
            lastSpokenText = `أين حرف ${target.quiz_glyph}؟`;

            quizPrompt.textContent = lastSpokenText;
            quizPromptEn.textContent = `Where is the letter ${target.translit}?`;

            choices.forEach((choice) => {
                const btn = document.createElement("button");
                btn.type = "button";
                btn.className = "quiz-choice-btn";
                btn.style.setProperty("--choice-color", choice.color);
                btn.textContent = choice.letter;
                btn.addEventListener("click", () => handleGuess(btn, choice.slug === target.slug));
                quizChoicesGrid.appendChild(btn);
            });
        } else {
            const pool = cfg.numbers.filter((n) => n.value !== lastNumberVal);
            const target = fisherYatesShuffle(pool.length ? pool : cfg.numbers)[0];
            const distractors = fisherYatesShuffle(
                cfg.numbers.filter((n) => n.value !== target.value)
            ).slice(0, 3);
            const choices = fisherYatesShuffle([target, ...distractors]);

            lastNumberVal = target.value;
            currentTarget = { kind: "number", key: `number:${target.value}`, item: target };
            lastSpokenText = `أين الرقم ${target.arabic_num}؟`;

            quizPrompt.textContent = lastSpokenText;
            quizPromptEn.textContent = `Where is number ${target.value} (${target.word_en})?`;

            choices.forEach((choice) => {
                const btn = document.createElement("button");
                btn.type = "button";
                btn.className = "quiz-choice-btn";
                btn.style.setProperty("--choice-color", choice.color);
                btn.textContent = choice.arabic_num;
                btn.addEventListener("click", () => handleGuess(btn, choice.value === target.value));
                quizChoicesGrid.appendChild(btn);
            });
        }

        speakArabic(lastSpokenText);
    }

    function handleGuess(btn, isCorrect) {
        if (roundLocked || !currentTarget) return;

        if (isCorrect) {
            roundLocked = true;
            btn.classList.add("is-correct");
            quizChoicesGrid.querySelectorAll(".quiz-choice-btn").forEach((b) => {
                b.disabled = true;
            });

            let awarded = false;
            if (!rewardedKeysThisSession.has(currentTarget.key)) {
                rewardedKeysThisSession.add(currentTarget.key);
                stars += 1;
                if (store) {
                    store.addCategoryStars("arabicStars", 1);
                    store.evaluateAchievements();
                } else {
                    writeStorage(STORAGE_STARS_KEY, stars);
                }
                starsEl.textContent = stars;
                awarded = true;
            }

            const item = currentTarget.item;
            let praiseAr = "";
            let praiseEn = "";
            if (currentTarget.kind === "letter") {
                praiseAr = `ممتاز! هذا حرف ${item.name_ar}!`;
                praiseEn = awarded
                    ? `Excellent! This is ${item.translit}! (+1 star!)`
                    : `Excellent! This is ${item.translit}!`;
            } else {
                praiseAr = `أحسنت! هذا الرقم ${item.name_ar}!`;
                praiseEn = awarded
                    ? `Well done! This is number ${item.value} (${item.word_en})! (+1 star!)`
                    : `Well done! This is number ${item.value} (${item.word_en})!`;
            }

            quizFeedback.className = "quiz-feedback is-success";
            quizFeedbackAr.textContent = praiseAr;
            quizFeedbackEn.textContent = praiseEn;
            quizNextBtn.classList.remove("is-hidden");

            lastSpokenText = praiseAr;
            launchConfetti();
            speakArabic(praiseAr);
        } else {
            btn.classList.add("is-wrong");
            btn.disabled = true;
            const retryAr = "محاولة جيدة! حاول مرة أخرى!";
            quizFeedback.className = "quiz-feedback is-try";
            quizFeedbackAr.textContent = retryAr;
            quizFeedbackEn.textContent = "Good try! Try again!";
            speakArabic(retryAr);
        }
    }

    tabLetters.addEventListener("click", () => {
        topic = "letters";
        syncViews();
    });
    tabNumbers.addEventListener("click", () => {
        topic = "numbers";
        syncViews();
    });
    subLearn.addEventListener("click", () => {
        mode = "learn";
        syncViews();
    });
    subQuiz.addEventListener("click", () => {
        mode = "quiz";
        syncViews();
    });
    quizReplayBtn.addEventListener("click", () => {
        if (lastSpokenText) speakArabic(lastSpokenText);
    });
    quizNextBtn.addEventListener("click", pickQuizQuestion);
});
