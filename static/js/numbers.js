document.addEventListener("DOMContentLoaded", () => {
    const cfg = window.NUMBERS_CONFIG;
    if (!cfg) return;

    const promptEl = document.getElementById("questionPrompt");
    const countingEl = document.getElementById("countingObjects");
    const choicesGrid = document.getElementById("choicesGrid");
    const feedbackBox = document.getElementById("feedbackBox");
    const feedbackTitle = document.getElementById("feedbackTitle");
    const feedbackText = document.getElementById("feedbackText");
    const revealCard = document.getElementById("revealCard");
    const revealNumber = document.getElementById("revealNumber");
    const revealWord = document.getElementById("revealWord");
    const nextBtn = document.getElementById("nextQuestionBtn");
    const speakPromptBtn = document.getElementById("speakPromptBtn");
    const replayWordBtn = document.getElementById("replayWordBtn");
    const masteredEl = document.getElementById("masteredCount");
    const starsEl = document.getElementById("totalStars");
    const canvas = document.getElementById("celebrationCanvas");

    // Tracing elements
    const traceCanvas = document.getElementById("traceCanvas");
    const traceTargetLabel = document.getElementById("traceTargetLabel");
    const traceClearBtn = document.getElementById("traceClearBtn");
    const traceTryAgainBtn = document.getElementById("traceTryAgainBtn");
    const traceCtx = traceCanvas ? traceCanvas.getContext("2d") : null;

    let currentQuestion = cfg.initialQuestion;
    let lastSpeechText = "";
    let locked = false;
    let isDrawing = false;

    const prefersReduced = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    const store = window.KFLWStore;
    const activeProfile = store ? store.getActiveProfile() : null;
    if (activeProfile) {
        const nameEl = document.getElementById("numChildName");
        if (nameEl) nameEl.textContent = activeProfile.name;
        const initB = store.getStarBreakdown(activeProfile);
        masteredEl.textContent = initB.numbersMastered;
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
            // Ignore unsupported browser speech errors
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

    function launchCelebration() {
        if (prefersReduced || !canvas) return;
        const ctx = canvas.getContext("2d");
        canvas.width = window.innerWidth;
        canvas.height = window.innerHeight;
        const colors = ["#ff476f", "#ffd93d", "#2ed573", "#1e9cff", "#9b59ff", "#ff8c24"];
        const particles = [];

        [0.25, 0.5, 0.75].forEach((ratio) => {
            for (let i = 0; i < 40; i += 1) {
                const angle = Math.random() * Math.PI * 2;
                const speed = 3 + Math.random() * 7;
                particles.push({
                    x: canvas.width * ratio,
                    y: canvas.height * 0.34,
                    vx: Math.cos(angle) * speed,
                    vy: Math.sin(angle) * speed - 2.2,
                    size: 6 + Math.random() * 6,
                    color: colors[i % colors.length],
                    life: 1,
                    decay: 0.015 + Math.random() * 0.012,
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

    // ---- Tracing Pad (Mouse + Touch via Pointer Events) ----
    function drawTraceGuide(value) {
        if (!traceCtx || !traceCanvas) return;
        traceCtx.clearRect(0, 0, traceCanvas.width, traceCanvas.height);

        // Soft dotted guide text
        traceCtx.save();
        traceCtx.font = "900 175px Fredoka, Nunito, Arial, sans-serif";
        traceCtx.textAlign = "center";
        traceCtx.textBaseline = "middle";
        traceCtx.fillStyle = "rgba(167, 139, 250, 0.22)";
        traceCtx.fillText(String(value), traceCanvas.width / 2, traceCanvas.height / 2 + 8);
        traceCtx.setLineDash([8, 8]);
        traceCtx.lineWidth = 4;
        traceCtx.strokeStyle = "#9b59ff";
        traceCtx.strokeText(String(value), traceCanvas.width / 2, traceCanvas.height / 2 + 8);
        traceCtx.restore();

        if (traceTargetLabel) {
            traceTargetLabel.textContent = String(value);
        }
    }

    function getCanvasPos(event) {
        const rect = traceCanvas.getBoundingClientRect();
        return {
            x: ((event.clientX - rect.left) / rect.width) * traceCanvas.width,
            y: ((event.clientY - rect.top) / rect.height) * traceCanvas.height,
        };
    }

    if (traceCanvas && traceCtx) {
        traceCanvas.addEventListener("pointerdown", (e) => {
            isDrawing = true;
            traceCanvas.setPointerCapture(e.pointerId);
            const p = getCanvasPos(e);
            traceCtx.save();
            traceCtx.setLineDash([]);
            traceCtx.lineCap = "round";
            traceCtx.lineJoin = "round";
            traceCtx.lineWidth = 14;
            traceCtx.strokeStyle = currentQuestion.color || "#ff476f";
            traceCtx.beginPath();
            traceCtx.moveTo(p.x, p.y);
            traceCtx.lineTo(p.x + 0.1, p.y + 0.1);
            traceCtx.stroke();
            traceCtx.restore();
        });

        traceCanvas.addEventListener("pointermove", (e) => {
            if (!isDrawing) return;
            const p = getCanvasPos(e);
            traceCtx.save();
            traceCtx.setLineDash([]);
            traceCtx.lineCap = "round";
            traceCtx.lineJoin = "round";
            traceCtx.lineWidth = 14;
            traceCtx.strokeStyle = currentQuestion.color || "#ff476f";
            traceCtx.lineTo(p.x, p.y);
            traceCtx.stroke();
            traceCtx.restore();
        });

        const stopDraw = () => {
            isDrawing = false;
        };
        traceCanvas.addEventListener("pointerup", stopDraw);
        traceCanvas.addEventListener("pointercancel", stopDraw);

        traceClearBtn.addEventListener("click", () => drawTraceGuide(currentQuestion.value));
        traceTryAgainBtn.addEventListener("click", () => {
            drawTraceGuide(currentQuestion.value);
            speak(`Let's trace number ${currentQuestion.word} again!`);
        });

        drawTraceGuide(currentQuestion.value);
    }

    // ---- Quiz Logic ----
    function renderCountingObjects(count, emoji) {
        countingEl.innerHTML = "";
        for (let i = 0; i < count; i += 1) {
            const span = document.createElement("span");
            span.className = "count-item";
            span.style.animationDelay = `${i * 20}ms`;
            span.textContent = emoji;
            countingEl.appendChild(span);
        }
    }

    function renderQuestion(q) {
        currentQuestion = q;
        locked = false;
        promptEl.textContent = q.prompt;
        feedbackBox.className = "feedback-box is-hidden";
        revealCard.classList.add("is-hidden");
        nextBtn.classList.add("is-hidden");

        renderCountingObjects(q.value, q.counting_emoji);
        drawTraceGuide(q.value);

        choicesGrid.innerHTML = "";
        q.choices.forEach((c) => {
            const btn = document.createElement("button");
            btn.type = "button";
            btn.className = "choice-btn";
            btn.dataset.value = c.value;
            btn.style.setProperty("--btn-color", c.color);
            btn.textContent = c.value;
            btn.addEventListener("click", () => handleAnswer(btn, c.value));
            choicesGrid.appendChild(btn);
        });

        speak(q.prompt);
    }

    async function handleAnswer(btn, value) {
        if (locked) return;
        try {
            const res = await fetch(cfg.answerUrl, {
                method: "POST",
                headers: {
                    "Content-Type": "application/json",
                    "X-CSRFToken": cfg.csrfToken,
                },
                body: JSON.stringify({ value, target: currentQuestion.value }),
            });
            const data = await res.json();

            if (data.correct) {
                locked = true;
                let starAwarded = false;
                if (store) {
                    const result = store.markNumberMastered(currentQuestion.value);
                    starAwarded = result.starAwarded;
                    starsEl.textContent = result.breakdown.totalStars;
                    masteredEl.textContent = result.breakdown.numbersMastered;
                    store.evaluateAchievements();
                }

                btn.classList.add("is-correct");
                choicesGrid.querySelectorAll(".choice-btn").forEach((b) => {
                    b.disabled = true;
                });

                feedbackBox.className = "feedback-box is-success";
                feedbackTitle.textContent = "CORRECT! ⭐";
                feedbackText.textContent = starAwarded
                    ? `${data.message} (+1 star!)`
                    : data.message;

                revealNumber.textContent = data.value;
                revealWord.textContent = `Number ${data.word} ${data.counting_emoji}`;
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

    choicesGrid.querySelectorAll(".choice-btn").forEach((btn) => {
        btn.addEventListener("click", () => handleAnswer(btn, Number(btn.dataset.value)));
    });
    speakPromptBtn.addEventListener("click", () => speak(currentQuestion.prompt));
    replayWordBtn.addEventListener("click", () => {
        if (lastSpeechText) speak(lastSpeechText);
    });
    nextBtn.addEventListener("click", loadNextQuestion);
});
