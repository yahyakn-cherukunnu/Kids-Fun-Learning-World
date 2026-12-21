document.addEventListener("DOMContentLoaded", () => {
    const cfg = window.ALPHABET_CONFIG;
    if (!cfg) return;

    const promptEl = document.getElementById("questionPrompt");
    const choicesGrid = document.getElementById("choicesGrid");
    const feedbackBox = document.getElementById("feedbackBox");
    const feedbackTitle = document.getElementById("feedbackTitle");
    const feedbackText = document.getElementById("feedbackText");
    const revealCard = document.getElementById("revealCard");
    const revealEmoji = document.getElementById("revealEmoji");
    const revealLetters = document.getElementById("revealLetters");
    const revealWord = document.getElementById("revealWord");
    const nextBtn = document.getElementById("nextQuestionBtn");
    const speakPromptBtn = document.getElementById("speakPromptBtn");
    const replayWordBtn = document.getElementById("replayWordBtn");
    const masteredEl = document.getElementById("masteredCount");
    const starsEl = document.getElementById("totalStars");
    const canvas = document.getElementById("celebrationCanvas");

    let currentQuestion = cfg.initialQuestion;
    let lastSpeechText = "";
    let locked = false;

    const prefersReduced = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    const store = window.KFLWStore;
    const activeProfile = store ? store.getActiveProfile() : null;
    if (activeProfile) {
        const nameEl = document.getElementById("alphaChildName");
        if (nameEl) nameEl.textContent = activeProfile.name;
        const initB = store.getStarBreakdown(activeProfile);
        masteredEl.textContent = initB.alphabetMastered;
        starsEl.textContent = initB.totalStars;
    }
    const voiceEnabled = activeProfile ? activeProfile.voiceEnabled : cfg.voiceEnabled;
    const sfxEnabled = activeProfile ? activeProfile.sfxEnabled : cfg.soundEffects;
    const volumeLevel = Math.max(0, Math.min(1, ((activeProfile ? activeProfile.volume : cfg.volume) || 75) / 100));

    function speak(text) {
        if (!voiceEnabled || !("speechSynthesis" in window)) return;
        try {
            window.speechSynthesis.cancel();
            const utter = new SpeechSynthesisUtterance(text);
            utter.lang = "en-US";
            utter.rate = 0.88;
            utter.pitch = 1.08;
            utter.volume = volumeLevel;
            window.speechSynthesis.speak(utter);
        } catch (err) {
            // Silently ignore unsupported browser speech errors
        }
    }

    function playTone(isSuccess) {
        if (!sfxEnabled) return;
        try {
            const AudioCtx = window.AudioContext || window.webkitAudioContext;
            if (!AudioCtx) return;
            const ctx = new AudioCtx();
            const gain = ctx.createGain();
            gain.gain.value = 0.14 * volumeLevel;
            gain.connect(ctx.destination);

            const notes = isSuccess ? [523.25, 659.25, 783.99, 1046.5] : [260, 210];
            notes.forEach((freq, idx) => {
                const osc = ctx.createOscillator();
                osc.type = isSuccess ? "triangle" : "sine";
                osc.frequency.value = freq;
                osc.connect(gain);
                const start = ctx.currentTime + idx * 0.09;
                osc.start(start);
                osc.stop(start + (isSuccess ? 0.16 : 0.14));
            });
        } catch (err) {
            // Audio context unavailable
        }
    }

    // Fireworks & Confetti Celebration
    function launchCelebration() {
        if (prefersReduced || !canvas) return;
        const ctx = canvas.getContext("2d");
        canvas.width = window.innerWidth;
        canvas.height = window.innerHeight;

        const colors = ["#ff476f", "#ffd93d", "#2ed573", "#1e9cff", "#9b59ff", "#ff8c24", "#ff6bd6"];
        const particles = [];

        // Confetti burst + 2 firework pops
        const origins = [
            { x: canvas.width * 0.5, y: canvas.height * 0.35, count: 65 },
            { x: canvas.width * 0.25, y: canvas.height * 0.28, count: 32 },
            { x: canvas.width * 0.75, y: canvas.height * 0.28, count: 32 },
        ];

        origins.forEach((o) => {
            for (let i = 0; i < o.count; i += 1) {
                const angle = Math.random() * Math.PI * 2;
                const speed = 3 + Math.random() * 7.5;
                particles.push({
                    x: o.x,
                    y: o.y,
                    vx: Math.cos(angle) * speed,
                    vy: Math.sin(angle) * speed - 2.2,
                    size: 6 + Math.random() * 6,
                    color: colors[i % colors.length],
                    life: 1,
                    decay: 0.014 + Math.random() * 0.012,
                    shape: Math.random() > 0.45 ? "rect" : "circle",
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
                p.vy += 0.18;
                p.life -= p.decay;
                ctx.globalAlpha = Math.max(0, p.life);
                ctx.fillStyle = p.color;
                if (p.shape === "circle") {
                    ctx.beginPath();
                    ctx.arc(p.x, p.y, p.size * 0.5, 0, Math.PI * 2);
                    ctx.fill();
                } else {
                    ctx.fillRect(p.x, p.y, p.size, p.size * 0.65);
                }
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

    function renderQuestion(q) {
        currentQuestion = q;
        locked = false;
        promptEl.textContent = q.prompt;
        feedbackBox.className = "feedback-box is-hidden";
        revealCard.classList.add("is-hidden");
        nextBtn.classList.add("is-hidden");

        choicesGrid.innerHTML = "";
        q.choices.forEach((c) => {
            const btn = document.createElement("button");
            btn.type = "button";
            btn.className = "choice-btn";
            btn.dataset.letter = c.uppercase;
            btn.style.setProperty("--btn-color", c.color);
            btn.innerHTML = `<span class="letter-upper">${c.uppercase}</span><span class="letter-lower">${c.lowercase}</span>`;
            btn.addEventListener("click", () => handleAnswer(btn, c.uppercase));
            choicesGrid.appendChild(btn);
        });

        speak(q.prompt);
    }

    async function handleAnswer(btn, letter) {
        if (locked) return;

        try {
            const res = await fetch(cfg.answerUrl, {
                method: "POST",
                headers: {
                    "Content-Type": "application/json",
                    "X-CSRFToken": cfg.csrfToken,
                },
                body: JSON.stringify({ letter, target: currentQuestion.uppercase }),
            });
            const data = await res.json();

            if (data.correct) {
                locked = true;
                let starAwarded = false;
                if (store) {
                    const result = store.markAlphabetMastered(currentQuestion.uppercase);
                    starAwarded = result.starAwarded;
                    starsEl.textContent = result.breakdown.totalStars;
                    masteredEl.textContent = result.breakdown.alphabetMastered;
                    store.evaluateAchievements();
                }

                btn.classList.add("is-correct");
                choicesGrid.querySelectorAll(".choice-btn").forEach((b) => {
                    b.disabled = true;
                });

                feedbackBox.className = "feedback-box is-success";
                feedbackTitle.textContent = data.status;
                feedbackText.textContent = starAwarded
                    ? "You earned 1 shiny star! ⭐"
                    : "Great job remembering this letter!";

                revealEmoji.textContent = data.illustration;
                revealLetters.textContent = `${data.uppercase} ${data.lowercase}`;
                revealWord.textContent = `${data.uppercase} – ${data.example_word}`;
                revealCard.classList.remove("is-hidden");
                nextBtn.classList.remove("is-hidden");

                lastSpeechText = data.speech_text;
                playTone(true);
                launchCelebration();
                speak(data.speech_text);
            } else {
                btn.classList.add("is-wrong");
                btn.disabled = true;
                feedbackBox.className = "feedback-box is-try";
                feedbackTitle.textContent = data.status;
                feedbackText.textContent = data.encouragement;
                playTone(false);
                speak("Try again! " + currentQuestion.prompt);
            }
        } catch (err) {
            feedbackBox.className = "feedback-box is-try";
            feedbackTitle.textContent = "Oops!";
            feedbackText.textContent = "Could not check your answer. Please try again.";
        }
    }

    async function loadNextQuestion() {
        try {
            const res = await fetch(cfg.nextUrl);
            const data = await res.json();
            if (data.question) {
                renderQuestion(data.question);
            }
        } catch (err) {
            window.location.reload();
        }
    }

    // Bind initial buttons
    choicesGrid.querySelectorAll(".choice-btn").forEach((btn) => {
        btn.addEventListener("click", () => handleAnswer(btn, btn.dataset.letter));
    });

    speakPromptBtn.addEventListener("click", () => speak(currentQuestion.prompt));
    replayWordBtn.addEventListener("click", () => {
        if (lastSpeechText) speak(lastSpeechText);
    });
    nextBtn.addEventListener("click", loadNextQuestion);
});
