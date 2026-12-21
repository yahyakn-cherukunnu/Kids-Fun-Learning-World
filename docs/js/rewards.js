document.addEventListener("DOMContentLoaded", () => {
    const cfg = window.REWARDS_CONFIG;
    const api = window.KFLWAudio;
    if (!cfg || !api) return;

    const totalStarsEl = document.getElementById("totalStarsDisplay");
    const newBadgeBanner = document.getElementById("newBadgeBanner");
    const achGrid = document.getElementById("achievementsGrid");
    const toggleVoiceBtn = document.getElementById("toggleVoiceBtn");
    const toggleSfxBtn = document.getElementById("toggleSfxBtn");
    const toggleMusicBtn = document.getElementById("toggleMusicBtn");
    const volumeSlider = document.getElementById("volumeSlider");
    const volumeLabel = document.getElementById("volumeLabel");
    const voiceReportBox = document.getElementById("voiceReportBox");
    const testEnVoiceBtn = document.getElementById("testEnVoiceBtn");
    const testArVoiceBtn = document.getElementById("testArVoiceBtn");
    const replayLastVoiceBtn = document.getElementById("replayLastVoiceBtn");
    const canvas = document.getElementById("celebrationCanvas");

    // ---- Progress & Achievements ----
    const breakdown = api.getStarBreakdown({
        serverStars: cfg.serverStars,
        alphabetMastered: cfg.alphabetMastered,
        numbersMastered: cfg.numbersMastered,
    });
    totalStarsEl.textContent = breakdown.totalStars;

    function setBar(textId, barId, val, goal) {
        const pct = Math.min(100, Math.round((val / goal) * 100));
        const textEl = document.getElementById(textId);
        const barEl = document.getElementById(barId);
        if (textEl) textEl.textContent = `${Math.min(val, goal)} / ${goal}${val >= goal ? " ✅" : ""}`;
        if (barEl) barEl.style.width = `${pct}%`;
    }

    setBar("progAlphaText", "progAlphaBar", breakdown.alphabetMastered, 26);
    setBar("progNumText", "progNumBar", breakdown.numbersMastered, 20);
    setBar("progAnimalText", "progAnimalBar", breakdown.animalStars, 9);
    setBar("progVegText", "progVegBar", breakdown.vegStars, 12);
    setBar("progArabicText", "progArabicBar", breakdown.arabicStars, 10);

    const { achievements, newlyUnlocked } = api.evaluateAchievements(breakdown);
    achGrid.innerHTML = "";
    achievements.forEach((a) => {
        const card = document.createElement("div");
        card.className = `ach-card ${a.unlocked ? "is-unlocked" : ""}`;
        card.innerHTML = `
            <div class="ach-emoji" aria-hidden="true">${a.emoji}</div>
            <div class="ach-title">${a.title}</div>
            <div class="ach-desc">${a.desc}</div>
            <div class="ach-status">${a.unlocked ? "Unlocked ✅" : `Locked (${a.current}/${a.goal})`}</div>
        `;
        achGrid.appendChild(card);
    });

    if (newlyUnlocked.length > 0) {
        const titles = newlyUnlocked.map((a) => `${a.emoji} ${a.title}`).join(", ");
        newBadgeBanner.textContent = `New achievement unlocked: ${titles}!`;
        newBadgeBanner.classList.remove("is-hidden");
        api.playEffect("trophy");
        launchConfetti();
    }

    // ---- Audio Settings Panel ----
    const settings = api.getSettings({
        voiceEnabled: cfg.defaultVoiceEnabled,
        sfxEnabled: cfg.defaultSfxEnabled,
        musicEnabled: cfg.defaultMusicEnabled,
        volume: cfg.defaultVolume,
    });

    function syncAudioUI() {
        toggleVoiceBtn.textContent = settings.voiceEnabled ? "🗣️ Voice: ON" : "🔇 Voice: OFF";
        toggleVoiceBtn.classList.toggle("is-off", !settings.voiceEnabled);
        toggleVoiceBtn.setAttribute("aria-pressed", String(settings.voiceEnabled));

        toggleSfxBtn.textContent = settings.sfxEnabled ? "🔔 Sound Effects: ON" : "🔕 Sound Effects: OFF";
        toggleSfxBtn.classList.toggle("is-off", !settings.sfxEnabled);
        toggleSfxBtn.setAttribute("aria-pressed", String(settings.sfxEnabled));

        toggleMusicBtn.textContent = settings.musicEnabled ? "🎵 Background Music: ON" : "🎵 Background Music: OFF";
        toggleMusicBtn.classList.toggle("is-off", !settings.musicEnabled);
        toggleMusicBtn.setAttribute("aria-pressed", String(settings.musicEnabled));

        volumeSlider.value = settings.volume;
        volumeLabel.textContent = `${settings.volume}%`;
    }
    syncAudioUI();

    toggleVoiceBtn.addEventListener("click", () => {
        settings.voiceEnabled = !settings.voiceEnabled;
        api.saveSettings({ voiceEnabled: settings.voiceEnabled });
        syncAudioUI();
    });

    toggleSfxBtn.addEventListener("click", () => {
        settings.sfxEnabled = !settings.sfxEnabled;
        api.saveSettings({ sfxEnabled: settings.sfxEnabled });
        syncAudioUI();
    });

    toggleMusicBtn.addEventListener("click", () => {
        settings.musicEnabled = !settings.musicEnabled;
        api.saveSettings({ musicEnabled: settings.musicEnabled });
        if (settings.musicEnabled) {
            api.startMusic();
        } else {
            api.stopMusic();
        }
        syncAudioUI();
    });

    volumeSlider.addEventListener("input", () => {
        settings.volume = parseInt(volumeSlider.value, 10) || 0;
        api.saveSettings({ volume: settings.volume });
        volumeLabel.textContent = `${settings.volume}%`;
    });

    function refreshVoiceReport() {
        const report = api.getVoiceReport();
        if (!report.supported) {
            voiceReportBox.textContent = "Speech synthesis is not supported in this browser.";
            return;
        }
        voiceReportBox.textContent =
            `Detected voices (${report.totalVoices}) — English: ${report.englishVoice} | Arabic: ${report.arabicVoice}`;
    }

    refreshVoiceReport();
    if ("speechSynthesis" in window) {
        window.speechSynthesis.addEventListener("voiceschanged", refreshVoiceReport);
    }

    testEnVoiceBtn.addEventListener("click", () => {
        api.speak(`Excellent! Very good, ${cfg.childName}! Welcome to Kids Fun Learning World!`, "en");
    });

    testArVoiceBtn.addEventListener("click", () => {
        api.speak("ممتاز! أحسنت! رائع! إجابة صحيحة!", "ar", (msg) => {
            voiceReportBox.textContent = msg;
        });
    });

    replayLastVoiceBtn.addEventListener("click", () => {
        api.replayLastVoice();
    });

    document.querySelectorAll(".sfx-btn").forEach((btn) => {
        btn.addEventListener("click", () => {
            api.playEffect(btn.dataset.sfx);
        });
    });

    function launchConfetti() {
        if (window.matchMedia("(prefers-reduced-motion: reduce)").matches || !canvas) return;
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
                y: canvas.height * 0.3,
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
            if (alive) requestAnimationFrame(frame);
            else ctx.clearRect(0, 0, canvas.width, canvas.height);
        }
        requestAnimationFrame(frame);
    }
});
