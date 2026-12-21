/* Static client-side English Alphabet Game A–Z (GitHub Pages) */
document.addEventListener("DOMContentLoaded", () => {
    const items = window.KFLW_DATA && window.KFLW_DATA.alphabet;
    if (!Array.isArray(items) || items.length < 4) return;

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
    const nameEl = document.getElementById("alphaChildName");
    const canvas = document.getElementById("celebrationCanvas");

    const ENCOURAGEMENTS = [
        "Almost there! Give it another try!",
        "Good try, superstar! You can do it!",
        "Oops, not quite! Look closely and try again!",
        "Keep going! You're doing awesome!",
    ];

    const store = window.KFLWStore;
    const audio = window.KFLWAudio;
    const activeProfile = store ? store.getActiveProfile() : null;
    if (activeProfile) {
        if (nameEl) nameEl.textContent = activeProfile.name;
        const initB = store.getStarBreakdown(activeProfile);
        masteredEl.textContent = initB.alphabetMastered;
        starsEl.textContent = initB.totalStars;
    }

    const prefersReduced = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    let lastLetter = null;
    let currentQuestion = null;
    let lastSpeechText = "";
    let locked = false;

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
        const colors = ["#ff476f", "#ffd93d", "#2ed573", "#1e9cff", "#9b59ff", "#ff8c24", "#ff6bd6"];
        const particles = [];
        [0.25, 0.5, 0.75].forEach((rx) => {
            for (let i = 0; i < 40; i += 1) {
                const angle = Math.random() * Math.PI * 2;
                const speed = 3 + Math.random() * 7.5;
                particles.push({
                    x: canvas.width * rx,
                    y: canvas.height * 0.34,
                    vx: Math.cos(angle) * speed,
                    vy: Math.sin(angle) * speed - 2.2,
                    size: 6 + Math.random() * 6,
                    color: colors[i % colors.length],
                    life: 1,
                    decay: 0.014 + Math.random() * 0.012,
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
                ctx.fillRect(p.x, p.y, p.size, p.size * 0.65);
            });
            ctx.globalAlpha = 1;
            if (alive) requestAnimationFrame(frame);
            else ctx.clearRect(0, 0, canvas.width, canvas.height);
        }
        requestAnimationFrame(frame);
    }

    function pickQuestion() {
        const pool = items.filter((it) => it.uppercase !== lastLetter);
        const target = fisherYates(pool.length ? pool : items)[0];
        const distractors = fisherYates(items.filter((it) => it.uppercase !== target.uppercase)).slice(0, 3);
        const choices = fisherYates([target, ...distractors]);

        lastLetter = target.uppercase;
        currentQuestion = {
            ...target,
            prompt: `Can you find the letter ${target.uppercase}?`,
            choices,
        };
        locked = false;
        promptEl.textContent = currentQuestion.prompt;
        feedbackBox.className = "feedback-box is-hidden";
        revealCard.classList.add("is-hidden");
        nextBtn.classList.add("is-hidden");

        choicesGrid.innerHTML = "";
        choices.forEach((c) => {
            const btn = document.createElement("button");
            btn.type = "button";
            btn.className = "choice-btn";
            btn.style.setProperty("--btn-color", c.color);
            btn.innerHTML = `<span class="letter-upper">${c.uppercase}</span><span class="letter-lower">${c.lowercase}</span>`;
            btn.addEventListener("click", () => handleAnswer(btn, c.uppercase));
            choicesGrid.appendChild(btn);
        });
        speak(currentQuestion.prompt);
    }

    function handleAnswer(btn, letter) {
        if (locked || !currentQuestion) return;
        if (letter === currentQuestion.uppercase) {
            locked = true;
            let starAwarded = false;
            if (store) {
                const res = store.markAlphabetMastered(currentQuestion.uppercase);
                starAwarded = res.starAwarded;
                starsEl.textContent = res.breakdown.totalStars;
                masteredEl.textContent = res.breakdown.alphabetMastered;
                store.evaluateAchievements();
            }
            btn.classList.add("is-correct");
            choicesGrid.querySelectorAll(".choice-btn").forEach((b) => { b.disabled = true; });
            feedbackBox.className = "feedback-box is-success";
            feedbackTitle.textContent = "CORRECT";
            feedbackText.textContent = starAwarded
                ? "You earned 1 shiny star! ⭐"
                : "Great job remembering this letter!";
            revealEmoji.textContent = currentQuestion.illustration;
            revealLetters.textContent = `${currentQuestion.uppercase} ${currentQuestion.lowercase}`;
            revealWord.textContent = `${currentQuestion.uppercase} – ${currentQuestion.example_word}`;
            revealCard.classList.remove("is-hidden");
            nextBtn.classList.remove("is-hidden");
            lastSpeechText = `${currentQuestion.uppercase}! ${currentQuestion.uppercase} is for ${currentQuestion.example_word}!`;
            if (audio) audio.playEffect("correct");
            launchCelebration();
            speak(lastSpeechText);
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
