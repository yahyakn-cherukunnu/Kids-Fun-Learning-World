document.addEventListener("DOMContentLoaded", () => {
    const cfg = window.CHALLENGE_CONFIG;
    const api = window.KFLWAudio;
    if (!cfg || !api || !Array.isArray(cfg.questionBank)) return;

    const STORAGE_CHILD_NAME_KEY = "kflw_child_name";
    const STORAGE_QUIZ_STARS_KEY = "kflw_quiz_stars";

    const setupScreen = document.getElementById("setupScreen");
    const quizScreen = document.getElementById("quizScreen");
    const resultScreen = document.getElementById("resultScreen");
    const balloonsLayer = document.getElementById("balloonsLayer");
    const canvas = document.getElementById("celebrationCanvas");

    const voiceToggleBtn = document.getElementById("voiceToggleBtn");
    const topStarsCount = document.getElementById("topStarsCount");

    const qCurrentEl = document.getElementById("qCurrent");
    const qTotalEl = document.getElementById("qTotal");
    const qCorrectEl = document.getElementById("qCorrect");
    const qIncorrectEl = document.getElementById("qIncorrect");
    const qScoreEl = document.getElementById("qScore");
    const qStarsEl = document.getElementById("qStars");
    const qProgressBar = document.getElementById("qProgressBar");
    const qCategoryBadge = document.getElementById("qCategoryBadge");
    const qPrompt = document.getElementById("qPrompt");
    const qReplayBtn = document.getElementById("qReplayBtn");
    const qAnimalSoundBtn = document.getElementById("qAnimalSoundBtn");
    const qChoicesGrid = document.getElementById("qChoicesGrid");
    const qFeedback = document.getElementById("qFeedback");
    const qFeedbackTitle = document.getElementById("qFeedbackTitle");
    const qFeedbackText = document.getElementById("qFeedbackText");
    const qNextBtn = document.getElementById("qNextBtn");

    const celebMessageEl = document.getElementById("celebMessage");
    const replayCelebVoiceBtn = document.getElementById("replayCelebVoiceBtn");
    const rChildName = document.getElementById("rChildName");
    const rTotal = document.getElementById("rTotal");
    const rCorrect = document.getElementById("rCorrect");
    const rIncorrect = document.getElementById("rIncorrect");
    const rPercent = document.getElementById("rPercent");
    const rQuizStars = document.getElementById("rQuizStars");
    const rTotalStars = document.getElementById("rTotalStars");
    const rBadgesList = document.getElementById("rBadgesList");
    const playAgainBtn = document.getElementById("playAgainBtn");
    const replayCelebBtn = document.getElementById("replayCelebBtn");

    const prefersReduced = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    const bank = cfg.questionBank;
    const categories = [
        "alphabet",
        "numbers",
        "animals",
        "vegetables",
        "arabic_letters",
        "arabic_numbers",
    ];
    const byCategory = {};
    categories.forEach((cat) => {
        byCategory[cat] = bank.filter((item) => item.category === cat);
    });

    function readRaw(key) {
        try {
            return localStorage.getItem(key);
        } catch (err) {
            return null;
        }
    }

    function writeRaw(key, val) {
        try {
            localStorage.setItem(key, String(val));
        } catch (err) {
            // ignore
        }
    }

    // Retrieve active child profile name from KFLWStore first
    function getChildName() {
        if (window.KFLWStore) {
            const active = window.KFLWStore.getActiveProfile();
            if (active && active.name) return active.name;
        }
        const dbName = (cfg.savedChildName || "").trim();
        if (dbName) {
            writeRaw(STORAGE_CHILD_NAME_KEY, dbName);
            return dbName;
        }
        return (readRaw(STORAGE_CHILD_NAME_KEY) || "").trim();
    }

    function getTotalAccumulatedStars() {
        const breakdown = api.getStarBreakdown({ serverStars: cfg.serverStars });
        return breakdown.totalStars;
    }

    // Audio settings
    const settings = api.getSettings({
        voiceEnabled: cfg.defaultVoiceEnabled,
        sfxEnabled: cfg.defaultSfxEnabled,
        volume: cfg.defaultVolume,
    });

    function syncVoiceUI() {
        voiceToggleBtn.textContent = settings.voiceEnabled ? "🗣️ Voice: ON" : "🔇 Voice: OFF";
        voiceToggleBtn.classList.toggle("is-off", !settings.voiceEnabled);
        voiceToggleBtn.setAttribute("aria-pressed", String(settings.voiceEnabled));
    }
    syncVoiceUI();
    topStarsCount.textContent = getTotalAccumulatedStars();

    voiceToggleBtn.addEventListener("click", () => {
        settings.voiceEnabled = !settings.voiceEnabled;
        api.saveSettings({ voiceEnabled: settings.voiceEnabled });
        syncVoiceUI();
    });

    // Real animal audio playback helper (no overlap)
    let activeAnimalAudio = null;
    function stopAnimalAudio() {
        if (activeAnimalAudio) {
            try {
                activeAnimalAudio.pause();
                activeAnimalAudio.currentTime = 0;
            } catch (err) {
                // ignore
            }
            activeAnimalAudio = null;
        }
    }

    function playAnimalSound(url) {
        if (!url) return;
        stopAnimalAudio();
        api.stopSpeech();
        const audio = new Audio(url);
        audio.volume = Math.max(0, Math.min(1, settings.volume / 100));
        activeAnimalAudio = audio;
        audio.addEventListener("ended", () => {
            if (activeAnimalAudio === audio) activeAnimalAudio = null;
        });
        const p = audio.play();
        if (p && typeof p.catch === "function") p.catch(() => {});
    }

    // Fisher-Yates Shuffle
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

    function buildQuizQuestions(count) {
        // Pick evenly across all 6 categories without duplicate questions
        const pools = {};
        categories.forEach((cat) => {
            pools[cat] = fisherYatesShuffle(byCategory[cat] || []);
        });

        const selected = [];
        const usedIds = new Set();
        let catOrder = fisherYatesShuffle(categories);
        let roundIdx = 0;

        while (selected.length < count) {
            const cat = catOrder[roundIdx % catOrder.length];
            roundIdx += 1;
            const pool = pools[cat];
            if (pool && pool.length > 0) {
                const candidate = pool.pop();
                if (!usedIds.has(candidate.id)) {
                    usedIds.add(candidate.id);
                    selected.push(candidate);
                }
            }
            if (roundIdx > count * 4) break;
        }

        // Fill any remainder randomly without duplicates
        if (selected.length < count) {
            const leftover = fisherYatesShuffle(bank.filter((x) => !usedIds.has(x.id)));
            while (selected.length < count && leftover.length > 0) {
                const item = leftover.pop();
                usedIds.add(item.id);
                selected.push(item);
            }
        }

        return fisherYatesShuffle(selected);
    }

    function launchFireworksAndConfetti() {
        if (prefersReduced || !canvas) return;
        const ctx = canvas.getContext("2d");
        canvas.width = window.innerWidth;
        canvas.height = window.innerHeight;
        const colors = ["#ff476f", "#ffd93d", "#2ed573", "#1e9cff", "#9b59ff", "#ff8c24", "#ff6bd6"];
        const particles = [];

        [0.2, 0.5, 0.8].forEach((rx) => {
            for (let i = 0; i < 42; i += 1) {
                const angle = Math.random() * Math.PI * 2;
                const speed = 3 + Math.random() * 8;
                particles.push({
                    x: canvas.width * rx,
                    y: canvas.height * (0.22 + Math.random() * 0.16),
                    vx: Math.cos(angle) * speed,
                    vy: Math.sin(angle) * speed - 2.2,
                    size: 6 + Math.random() * 6,
                    color: colors[i % colors.length],
                    life: 1,
                    decay: 0.012 + Math.random() * 0.01,
                });
            }
        });

        function frame() {
            ctx.clearRect(0, 0, canvas.width, canvas.height);
            let alive = false;
            particles.forEach((p) => {
                if (p.life <= 0) return;
                alive = true;
                p.x += p.vx;
                p.y += p.vy;
                p.vy += 0.16;
                p.life -= p.decay;
                ctx.globalAlpha = Math.max(0, p.life);
                ctx.fillStyle = p.color;
                ctx.fillRect(p.x, p.y, p.size, p.size * 0.7);
            });
            ctx.globalAlpha = 1;
            if (alive) requestAnimationFrame(frame);
            else ctx.clearRect(0, 0, canvas.width, canvas.height);
        }
        requestAnimationFrame(frame);
    }

    // Quiz State
    let questions = [];
    let currentIndex = 0;
    let correctCount = 0;
    let incorrectCount = 0;
    let starsThisQuiz = 0;
    let answeredThisQuestion = false;
    let rewardedQuestionIds = new Set();
    let currentCelebMessage = "";
    let lastQuizLength = 5;

    function startQuiz(length) {
        lastQuizLength = length;
        questions = buildQuizQuestions(length);
        currentIndex = 0;
        correctCount = 0;
        incorrectCount = 0;
        starsThisQuiz = 0;
        rewardedQuestionIds = new Set();

        balloonsLayer.classList.add("is-hidden");
        setupScreen.classList.add("is-hidden");
        resultScreen.classList.add("is-hidden");
        quizScreen.classList.remove("is-hidden");
        renderCurrentQuestion();
    }

    function updateScoreStrip() {
        qCurrentEl.textContent = Math.min(currentIndex + 1, questions.length);
        qTotalEl.textContent = questions.length;
        qCorrectEl.textContent = correctCount;
        qIncorrectEl.textContent = incorrectCount;
        qScoreEl.textContent = correctCount;
        qStarsEl.textContent = starsThisQuiz;
        const pct = Math.round(((currentIndex) / questions.length) * 100);
        qProgressBar.style.width = `${pct}%`;
        topStarsCount.textContent = getTotalAccumulatedStars();
    }

    function renderCurrentQuestion() {
        stopAnimalAudio();
        api.stopSpeech();
        answeredThisQuestion = false;

        const target = questions[currentIndex];
        updateScoreStrip();

        qCategoryBadge.textContent = target.category_label;
        qPrompt.textContent = target.prompt;
        qFeedback.className = "q-feedback is-hidden";
        qNextBtn.classList.add("is-hidden");

        // Show animal sound button only for animal sound questions
        if (target.audio_url) {
            qAnimalSoundBtn.classList.remove("is-hidden");
            playAnimalSound(target.audio_url);
        } else {
            qAnimalSoundBtn.classList.add("is-hidden");
            api.speak(target.speech_text, target.speech_lang);
        }

        // Build 3 distractors from the SAME category + target, Fisher-Yates shuffled
        const sameCat = (byCategory[target.category] || []).filter((x) => x.id !== target.id);
        const distractors = fisherYatesShuffle(sameCat).slice(0, 3);
        const choices = fisherYatesShuffle([target, ...distractors]);

        qChoicesGrid.innerHTML = "";
        choices.forEach((choice) => {
            const btn = document.createElement("button");
            btn.type = "button";
            btn.className = "q-choice-btn";
            btn.style.setProperty("--btn-color", choice.color);
            btn.innerHTML = `
                <span class="qc-main">${choice.display}</span>
                <span class="qc-sub">${choice.category === "animals" || choice.category === "vegetables" ? choice.label : choice.emoji}</span>
            `;
            btn.addEventListener("click", () => handleAnswer(btn, choice, target));
            qChoicesGrid.appendChild(btn);
        });
    }

    function handleAnswer(btn, choice, target) {
        if (answeredThisQuestion) return;
        answeredThisQuestion = true;
        stopAnimalAudio();

        qChoicesGrid.querySelectorAll(".q-choice-btn").forEach((b) => {
            b.disabled = true;
        });

        if (choice.id === target.id) {
            btn.classList.add("is-correct");
            correctCount += 1;

            // Award max 1 star per question
            if (!rewardedQuestionIds.has(target.id)) {
                rewardedQuestionIds.add(target.id);
                starsThisQuiz += 1;
                if (window.KFLWStore) {
                    window.KFLWStore.addCategoryStars("quizStars", 1);
                    window.KFLWStore.evaluateAchievements();
                } else {
                    const savedQuizStars = parseInt(readRaw(STORAGE_QUIZ_STARS_KEY) || "0", 10) || 0;
                    writeRaw(STORAGE_QUIZ_STARS_KEY, savedQuizStars + 1);
                }
            }

            qFeedback.className = "q-feedback is-success";
            qFeedbackTitle.textContent = target.speech_lang === "ar" ? "ممتاز! أحسنت! ⭐" : "Excellent! Very good! ⭐";
            qFeedbackText.textContent = `${target.hint} (+1 star!)`;

            api.playEffect("correct");
            api.speak(
                target.speech_lang === "ar" ? "ممتاز! أحسنت!" : "Excellent! Very good!",
                target.speech_lang
            );
        } else {
            btn.classList.add("is-wrong");
            incorrectCount += 1;
            qFeedback.className = "q-feedback is-try";
            qFeedbackTitle.textContent = target.speech_lang === "ar" ? "محاولة جيدة!" : "Good try!";
            qFeedbackText.textContent = `The correct answer was: ${target.display} (${target.hint})`;

            api.playEffect("incorrect");
            api.speak(
                target.speech_lang === "ar"
                    ? "محاولة جيدة! حاول مرة أخرى!"
                    : "Good try! Let's try again!",
                target.speech_lang
            );
        }

        updateScoreStrip();
        qProgressBar.style.width = `${Math.round(((currentIndex + 1) / questions.length) * 100)}%`;
        qNextBtn.textContent =
            currentIndex + 1 >= questions.length ? "See Grand Celebration! 🎉" : "Next Question ➜";
        qNextBtn.classList.remove("is-hidden");
    }

    function showGrandCelebration() {
        stopAnimalAudio();
        quizScreen.classList.add("is-hidden");
        resultScreen.classList.remove("is-hidden");
        balloonsLayer.classList.remove("is-hidden");

        const childName = getChildName();
        const totalQ = questions.length;
        const pct = totalQ ? Math.round((correctCount / totalQ) * 100) : 0;
        const totalAccumulated = getTotalAccumulatedStars();

        if (childName) {
            currentCelebMessage = `Wow! Congratulations, ${childName}! Your score is ${correctCount}! You did a fantastic job today! You learned your ABC letters, numbers, vegetables and animal sounds. You are a superstar! Keep smiling and keep learning. See you again!`;
        } else {
            currentCelebMessage = `Wow! Congratulations! Your score is ${correctCount}! You did a fantastic job today! You learned your ABC letters, numbers, vegetables and animal sounds. You are a superstar! Keep smiling and keep learning. See you again!`;
        }

        celebMessageEl.textContent = currentCelebMessage;
        rChildName.textContent = childName || "Superstar";
        rTotal.textContent = totalQ;
        rCorrect.textContent = correctCount;
        rIncorrect.textContent = incorrectCount;
        rPercent.textContent = `${pct}%`;
        rQuizStars.textContent = starsThisQuiz;
        rTotalStars.textContent = totalAccumulated;
        topStarsCount.textContent = totalAccumulated;

        // Evaluate achievements via common Stage 10 reward engine
        const breakdown = api.getStarBreakdown({ serverStars: cfg.serverStars });
        breakdown.totalStars = totalAccumulated;
        const { achievements } = api.evaluateAchievements(breakdown);
        const unlocked = achievements.filter((a) => a.unlocked);

        rBadgesList.innerHTML = "";
        if (unlocked.length === 0) {
            rBadgesList.innerHTML = `<span class="r-badge-pill">⭐ Keep playing to unlock badges!</span>`;
        } else {
            unlocked.forEach((a) => {
                const pill = document.createElement("span");
                pill.className = "r-badge-pill";
                pill.textContent = `${a.emoji} ${a.title}`;
                rBadgesList.appendChild(pill);
            });
        }

        playCelebrationEffects();
    }

    function playCelebrationEffects() {
        launchFireworksAndConfetti();
        api.playEffect("celebration");
        setTimeout(() => api.playEffect("applause"), 650);
        setTimeout(() => api.speak(currentCelebMessage, "en"), 450);
    }

    // Bind buttons
    document.querySelectorAll(".length-card").forEach((btn) => {
        btn.addEventListener("click", () => startQuiz(parseInt(btn.dataset.length, 10) || 5));
    });

    qReplayBtn.addEventListener("click", () => {
        const target = questions[currentIndex];
        if (!target) return;
        api.speak(target.speech_text, target.speech_lang);
    });

    qAnimalSoundBtn.addEventListener("click", () => {
        const target = questions[currentIndex];
        if (target && target.audio_url) playAnimalSound(target.audio_url);
    });

    qNextBtn.addEventListener("click", () => {
        currentIndex += 1;
        if (currentIndex >= questions.length) {
            showGrandCelebration();
        } else {
            renderCurrentQuestion();
        }
    });

    replayCelebVoiceBtn.addEventListener("click", () => {
        if (currentCelebMessage) api.speak(currentCelebMessage, "en");
    });

    replayCelebBtn.addEventListener("click", playCelebrationEffects);

    playAgainBtn.addEventListener("click", () => {
        startQuiz(lastQuizLength);
    });
});
