/* Static client-side English Number Learning Game 1–20 (GitHub Pages) */
document.addEventListener("DOMContentLoaded", () => {
    const items = window.KFLW_DATA && window.KFLW_DATA.numbers;
    if (!Array.isArray(items) || items.length < 4) return;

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
    const nameEl = document.getElementById("numChildName");
    const canvas = document.getElementById("celebrationCanvas");

    const traceCanvas = document.getElementById("traceCanvas");
    const traceTargetLabel = document.getElementById("traceTargetLabel");
    const traceClearBtn = document.getElementById("traceClearBtn");
    const traceTryAgainBtn = document.getElementById("traceTryAgainBtn");
    const traceCtx = traceCanvas ? traceCanvas.getContext("2d") : null;

    const ENCOURAGEMENTS = [
        "Almost there! Count again and try one more time!",
        "Good try, superstar! You can find it!",
        "Oops, not quite! Let's try again!",
        "Keep counting! You're doing awesome!",
    ];

    const store = window.KFLWStore;
    const audio = window.KFLWAudio;
    const activeProfile = store ? store.getActiveProfile() : null;
    if (activeProfile) {
        if (nameEl) nameEl.textContent = activeProfile.name;
        const initB = store.getStarBreakdown(activeProfile);
        masteredEl.textContent = initB.numbersMastered;
        starsEl.textContent = initB.totalStars;
    }

    const prefersReduced = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    let lastValue = null;
    let currentQuestion = null;
    let lastSpeechText = "";
    let locked = false;
    let isDrawing = false;

    function fisherYates(arr) {
        const copy = arr.slice();
        for (let i = copy.length - 1; i > 0; i -= 1) {
            const j = Math.floor(Math.random() * (i + 1));
            const tmp = copy[i];
            copy[i] = copy[j];
            copy[j] = tmp;
        }
        return copy;
    }

    function speak(text) {
        if (audio) audio.speak(text, "en");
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
            if (alive) requestAnimationFrame(frame);
            else ctx.clearRect(0, 0, canvas.width, canvas.height);
        }
        requestAnimationFrame(frame);
    }

    function drawTraceGuide(value) {
        if (!traceCtx || !traceCanvas) return;
        traceCtx.clearRect(0, 0, traceCanvas.width, traceCanvas.height);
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
        if (traceTargetLabel) traceTargetLabel.textContent = String(value);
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
            traceCtx.strokeStyle = (currentQuestion && currentQuestion.color) || "#ff476f";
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
            traceCtx.strokeStyle = (currentQuestion && currentQuestion.color) || "#ff476f";
            traceCtx.lineTo(p.x, p.y);
            traceCtx.stroke();
            traceCtx.restore();
        });
        const stop = () => { isDrawing = false; };
        traceCanvas.addEventListener("pointerup", stop);
        traceCanvas.addEventListener("pointercancel", stop);
        traceClearBtn.addEventListener("click", () => { if (currentQuestion) drawTraceGuide(currentQuestion.value); });
        traceTryAgainBtn.addEventListener("click", () => {
            if (!currentQuestion) return;
            drawTraceGuide(currentQuestion.value);
            speak(`Let's trace number ${currentQuestion.word} again!`);
        });
    }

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

    function pickQuestion() {
        const pool = items.filter((n) => n.value !== lastValue);
        const target = fisherYates(pool.length ? pool : items)[0];
        const distractors = fisherYates(items.filter((n) => n.value !== target.value)).slice(0, 3);
        const choices = fisherYates([target, ...distractors]);

        lastValue = target.value;
        currentQuestion = {
            ...target,
            prompt: `Can you find number ${target.value}?`,
            choices,
        };
        locked = false;
        promptEl.textContent = currentQuestion.prompt;
        feedbackBox.className = "feedback-box is-hidden";
        revealCard.classList.add("is-hidden");
        nextBtn.classList.add("is-hidden");

        renderCountingObjects(target.value, target.counting_emoji);
        drawTraceGuide(target.value);

        choicesGrid.innerHTML = "";
        choices.forEach((c) => {
            const btn = document.createElement("button");
            btn.type = "button";
            btn.className = "choice-btn";
            btn.style.setProperty("--btn-color", c.color);
            btn.textContent = c.value;
            btn.addEventListener("click", () => handleAnswer(btn, c.value));
            choicesGrid.appendChild(btn);
        });
        speak(currentQuestion.prompt);
    }

    function handleAnswer(btn, value) {
        if (locked || !currentQuestion) return;
        if (value === currentQuestion.value) {
            locked = true;
            let starAwarded = false;
            if (store) {
                const res = store.markNumberMastered(currentQuestion.value);
                starAwarded = res.starAwarded;
                starsEl.textContent = res.breakdown.totalStars;
                masteredEl.textContent = res.breakdown.numbersMastered;
                store.evaluateAchievements();
            }
            btn.classList.add("is-correct");
            choicesGrid.querySelectorAll(".choice-btn").forEach((b) => { b.disabled = true; });
            const msg = `Fantastic! This is number ${currentQuestion.word}!`;
            feedbackBox.className = "feedback-box is-success";
            feedbackTitle.textContent = "CORRECT! ⭐";
            feedbackText.textContent = starAwarded ? `${msg} (+1 star!)` : msg;
            revealNumber.textContent = currentQuestion.value;
            revealWord.textContent = `Number ${currentQuestion.word} ${currentQuestion.counting_emoji}`;
            revealCard.classList.remove("is-hidden");
            nextBtn.classList.remove("is-hidden");
            lastSpeechText = msg;
            if (audio) audio.playEffect("correct");
            launchCelebration();
            speak(msg);
        } else {
            btn.classList.add("is-wrong");
            btn.disabled = true;
            feedbackBox.className = "feedback-box is-try";
            feedbackTitle.textContent = "TRY AGAIN";
            feedbackText.textContent = ENCOURAGEMENTS[Math.floor(Math.random() * ENCOURAGEMENTS.length)];
            if (audio) audio.playEffect("incorrect");
            speak("Try again! " + currentQuestion.prompt);
        }
    }

    speakPromptBtn.addEventListener("click", () => { if (currentQuestion) speak(currentQuestion.prompt); });
    replayWordBtn.addEventListener("click", () => { if (lastSpeechText) speak(lastSpeechText); });
    nextBtn.addEventListener("click", pickQuestion);

    pickQuestion();
});
