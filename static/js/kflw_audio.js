/* ==========================================================================
   Kids Fun Learning World — Common Voice, Sound Effects & Reward Engine
   Prioritises clear Indian English (en-IN) & Modern Standard Arabic (ar-SA)
   voices for children aged 3–6. Preserves all existing localStorage keys.
   ========================================================================== */
(function (global) {
    "use strict";

    const KEYS = {
        voiceEnabled: "kflw_voice_enabled",
        sfxEnabled: "kflw_sfx_enabled",
        musicEnabled: "kflw_music_enabled",
        volume: "kflw_volume",
        animalStars: "kflw_animal_stars",
        vegStars: "kflw_veg_stars",
        arabicStars: "kflw_arabic_stars",
        quizStars: "kflw_quiz_stars",
        unlockedAchievements: "kflw_unlocked_achievements",
    };

    const SFX_URLS = {
        correct: "/static/sounds/effects/correct.wav",
        incorrect: "/static/sounds/effects/incorrect.wav",
        applause: "/static/sounds/effects/applause.wav",
        celebration: "/static/sounds/effects/celebration.wav",
        sparkle: "/static/sounds/effects/sparkle.wav",
        star: "/static/sounds/effects/star.wav",
        trophy: "/static/sounds/effects/trophy.wav",
        bg_music: "/static/sounds/effects/bg_music.wav",
    };

    const FEEDBACK = {
        en: {
            correct: [
                "Excellent! Very good!",
                "Wonderful! You got it right!",
                "Fantastic job, little superstar!",
            ],
            incorrect: [
                "Good try! Let's try again!",
                "Almost there! You can do it!",
            ],
        },
        ar: {
            correct: [
                "ممتاز! أحسنت!",
                "رائع! إجابة صحيحة!",
            ],
            incorrect: [
                "محاولة جيدة! حاول مرة أخرى!",
            ],
        },
    };

    function readRaw(key) {
        try {
            return localStorage.getItem(key);
        } catch (err) {
            return null;
        }
    }

    function writeRaw(key, value) {
        try {
            localStorage.setItem(key, String(value));
        } catch (err) {
            // Storage unavailable
        }
    }

    function getSettings(defaults = {}) {
        if (global.KFLWStore) {
            const active = global.KFLWStore.getActiveProfile(defaults);
            return {
                voiceEnabled: active.voiceEnabled,
                sfxEnabled: active.sfxEnabled,
                musicEnabled: active.musicEnabled,
                volume: active.volume,
            };
        }
        const vRaw = readRaw(KEYS.voiceEnabled);
        const sRaw = readRaw(KEYS.sfxEnabled);
        const mRaw = readRaw(KEYS.musicEnabled);
        const volRaw = readRaw(KEYS.volume);

        return {
            voiceEnabled: vRaw !== null ? vRaw === "true" : (defaults.voiceEnabled ?? true),
            sfxEnabled: sRaw !== null ? sRaw === "true" : (defaults.sfxEnabled ?? true),
            musicEnabled: mRaw !== null ? mRaw === "true" : (defaults.musicEnabled ?? false),
            volume: volRaw !== null
                ? Math.max(0, Math.min(100, parseInt(volRaw, 10) || 0))
                : (defaults.volume ?? 75),
        };
    }

    function saveSettings(partial) {
        if (global.KFLWStore) {
            const active = global.KFLWStore.getActiveProfile();
            global.KFLWStore.updateProfile(active.id, partial);
        }
        if (typeof partial.voiceEnabled === "boolean") {
            writeRaw(KEYS.voiceEnabled, partial.voiceEnabled);
            if (!partial.voiceEnabled) stopSpeech();
        }
        if (typeof partial.sfxEnabled === "boolean") {
            writeRaw(KEYS.sfxEnabled, partial.sfxEnabled);
            if (!partial.sfxEnabled) stopEffect();
        }
        if (typeof partial.musicEnabled === "boolean") {
            writeRaw(KEYS.musicEnabled, partial.musicEnabled);
            if (!partial.musicEnabled) stopMusic();
        }
        if (typeof partial.volume === "number") {
            const clamped = Math.max(0, Math.min(100, Math.round(partial.volume)));
            writeRaw(KEYS.volume, clamped);
            if (musicAudio) {
                musicAudio.volume = Math.max(0, Math.min(1, (clamped / 100) * 0.35));
            }
        }
    }

    // ---- Voice Selection (Indian English + Modern Standard Arabic) ----
    function listVoices() {
        if (!("speechSynthesis" in global)) return [];
        try {
            return global.speechSynthesis.getVoices() || [];
        } catch (err) {
            return [];
        }
    }

    function pickBestEnglishVoice() {
        const voices = listVoices();
        if (!voices.length) return null;

        const score = (v) => {
            const lang = (v.lang || "").toLowerCase();
            const name = (v.name || "").toLowerCase();
            if (!lang.startsWith("en")) return -1;
            let s = 0;
            // Strong preference for natural Indian English voices
            if (lang === "en-in" || lang.startsWith("en-in")) s += 100;
            if (name.includes("india")) s += 60;
            if (name.includes("neerja") || name.includes("veena") || name.includes("rishi") || name.includes("heera") || name.includes("ravi")) s += 50;
            if (name.includes("natural") || name.includes("neural") || name.includes("online")) s += 30;
            if (name.includes("google")) s += 18;
            if (lang.startsWith("en-gb")) s += 20;
            if (lang.startsWith("en-us")) s += 10;
            if (name.includes("espeak") || name.includes("robot")) s -= 40;
            return s;
        };

        const ranked = voices
            .map((v) => ({ v, s: score(v) }))
            .filter((x) => x.s >= 0)
            .sort((a, b) => b.s - a.s);
        return ranked.length ? ranked[0].v : null;
    }

    function pickBestArabicVoice() {
        const voices = listVoices();
        if (!voices.length) return null;

        const score = (v) => {
            const lang = (v.lang || "").toLowerCase();
            const name = (v.name || "").toLowerCase();
            if (!lang.startsWith("ar")) return -1;
            let s = 0;
            // Prefer Modern Standard Arabic (Saudi/UAE/General ar)
            if (lang === "ar-sa") s += 100;
            else if (lang === "ar" || lang === "ar-001") s += 90;
            else if (lang === "ar-ae") s += 80;
            else if (lang === "ar-eg") s += 65;
            else s += 50;
            if (name.includes("natural") || name.includes("neural") || name.includes("online")) s += 30;
            if (name.includes("google")) s += 18;
            return s;
        };

        const ranked = voices
            .map((v) => ({ v, s: score(v) }))
            .filter((x) => x.s >= 0)
            .sort((a, b) => b.s - a.s);
        return ranked.length ? ranked[0].v : null;
    }

    function getVoiceReport() {
        const en = pickBestEnglishVoice();
        const ar = pickBestArabicVoice();
        const all = listVoices();
        return {
            supported: "speechSynthesis" in global,
            totalVoices: all.length,
            englishVoice: en ? `${en.name} (${en.lang})` : "Not detected (browser fallback)",
            englishIsIndian: Boolean(en && (en.lang || "").toLowerCase().startsWith("en-in")),
            arabicVoice: ar ? `${ar.name} (${ar.lang})` : "Not detected on this device",
        };
    }

    // ---- Non-Overlapping Audio Playback ----
    let currentEffectAudio = null;
    let musicAudio = null;
    let lastSpoken = { text: "", lang: "en" };

    function stopSpeech() {
        if ("speechSynthesis" in global) {
            try {
                global.speechSynthesis.cancel();
            } catch (err) {
                // ignore
            }
        }
    }

    function stopEffect() {
        if (currentEffectAudio) {
            try {
                currentEffectAudio.pause();
                currentEffectAudio.currentTime = 0;
            } catch (err) {
                // ignore
            }
            currentEffectAudio = null;
        }
    }

    function stopMusic() {
        if (musicAudio) {
            try {
                musicAudio.pause();
                musicAudio.currentTime = 0;
            } catch (err) {
                // ignore
            }
        }
    }

    function speak(text, lang = "en", onUnavailable) {
        const settings = getSettings();
        lastSpoken = { text, lang };
        if (!settings.voiceEnabled) return false;
        if (!("speechSynthesis" in global)) {
            if (typeof onUnavailable === "function") onUnavailable("Speech is not supported on this browser.");
            return false;
        }

        stopSpeech();
        const isArabic = lang.toLowerCase().startsWith("ar");
        const voice = isArabic ? pickBestArabicVoice() : pickBestEnglishVoice();

        if (isArabic && !voice && listVoices().length > 0) {
            if (typeof onUnavailable === "function") {
                onUnavailable("No Arabic voice is installed on this device yet.");
            }
            return false;
        }

        try {
            const utter = new SpeechSynthesisUtterance(text);
            utter.lang = voice ? voice.lang : (isArabic ? "ar-SA" : "en-IN");
            if (voice) utter.voice = voice;
            // Moderate, warm, child-friendly speaking speed for ages 3–6
            utter.rate = isArabic ? 0.84 : 0.85;
            utter.pitch = 1.04;
            utter.volume = Math.max(0, Math.min(1, settings.volume / 100));
            global.speechSynthesis.speak(utter);
            return true;
        } catch (err) {
            if (typeof onUnavailable === "function") onUnavailable("Could not play voice audio.");
            return false;
        }
    }

    function replayLastVoice(onUnavailable) {
        if (!lastSpoken.text) return false;
        return speak(lastSpoken.text, lastSpoken.lang, onUnavailable);
    }

    function playEffect(name, onError) {
        const settings = getSettings();
        if (!settings.sfxEnabled) return false;
        const url = SFX_URLS[name];
        if (!url) return false;

        stopEffect();
        try {
            const audio = new Audio(url);
            audio.volume = Math.max(0, Math.min(1, settings.volume / 100));
            currentEffectAudio = audio;
            audio.addEventListener("ended", () => {
                if (currentEffectAudio === audio) currentEffectAudio = null;
            });
            audio.addEventListener("error", () => {
                if (currentEffectAudio === audio) currentEffectAudio = null;
                if (typeof onError === "function") onError(`Missing sound file: ${url}`);
            });
            const p = audio.play();
            if (p && typeof p.catch === "function") {
                p.catch(() => {
                    if (currentEffectAudio === audio) currentEffectAudio = null;
                });
            }
            return true;
        } catch (err) {
            return false;
        }
    }

    function startMusic() {
        const settings = getSettings();
        if (!settings.musicEnabled) {
            stopMusic();
            return false;
        }
        try {
            if (!musicAudio) {
                musicAudio = new Audio(SFX_URLS.bg_music);
                musicAudio.loop = true;
            }
            musicAudio.volume = Math.max(0, Math.min(1, (settings.volume / 100) * 0.35));
            const p = musicAudio.play();
            if (p && typeof p.catch === "function") {
                p.catch(() => {
                    // Autoplay blocked until user gesture
                });
            }
            return true;
        } catch (err) {
            return false;
        }
    }

    // ---- Common Reward & Achievement Aggregator ----
    function getStarBreakdown(serverData = {}) {
        if (global.KFLWStore) {
            return global.KFLWStore.getStarBreakdown();
        }
        const animalStars = parseInt(readRaw(KEYS.animalStars) || "0", 10) || 0;
        const vegStars = parseInt(readRaw(KEYS.vegStars) || "0", 10) || 0;
        const arabicStars = parseInt(readRaw(KEYS.arabicStars) || "0", 10) || 0;
        const quizStars = parseInt(readRaw(KEYS.quizStars) || "0", 10) || 0;
        const alphaMastered = serverData.alphabetMastered || 0;
        const numbersMastered = serverData.numbersMastered || 0;
        const serverStars = serverData.serverStars || 0;
        const totalStars = serverStars + animalStars + vegStars + arabicStars + quizStars;

        return {
            serverStars,
            alphabetMastered: alphaMastered,
            numbersMastered,
            animalStars,
            vegStars,
            arabicStars,
            quizStars,
            totalStars,
        };
    }

    function getUnlockedAchievementIds() {
        try {
            const raw = readRaw(KEYS.unlockedAchievements);
            const arr = raw ? JSON.parse(raw) : [];
            return Array.isArray(arr) ? arr : [];
        } catch (err) {
            return [];
        }
    }

    function saveUnlockedAchievementIds(ids) {
        writeRaw(KEYS.unlockedAchievements, JSON.stringify(Array.from(new Set(ids))));
    }

    function evaluateAchievements(breakdown) {
        if (global.KFLWStore) {
            return global.KFLWStore.evaluateAchievements();
        }
        const defs = [
            {
                id: "first_star",
                title: "First Star",
                desc: "Earn your very first shiny star!",
                emoji: "⭐",
                unlocked: breakdown.totalStars >= 1,
                current: Math.min(breakdown.totalStars, 1),
                goal: 1,
            },
            {
                id: "alphabet_star",
                title: "Alphabet Star",
                desc: "Complete all 26 English letters (A–Z).",
                emoji: "🔤",
                unlocked: breakdown.alphabetMastered >= 26,
                current: Math.min(breakdown.alphabetMastered, 26),
                goal: 26,
            },
            {
                id: "number_star",
                title: "Number Star",
                desc: "Complete all 20 English numbers (1–20).",
                emoji: "🔢",
                unlocked: breakdown.numbersMastered >= 20,
                current: Math.min(breakdown.numbersMastered, 20),
                goal: 20,
            },
            {
                id: "animal_explorer",
                title: "Animal Explorer",
                desc: "Earn 9 stars in Animal Learning World.",
                emoji: "🦁",
                unlocked: breakdown.animalStars >= 9,
                current: Math.min(breakdown.animalStars, 9),
                goal: 9,
            },
            {
                id: "vegetable_explorer",
                title: "Vegetable Explorer",
                desc: "Earn 12 stars in Vegetable Learning Game.",
                emoji: "🥕",
                unlocked: breakdown.vegStars >= 12,
                current: Math.min(breakdown.vegStars, 12),
                goal: 12,
            },
            {
                id: "arabic_star",
                title: "Arabic Star",
                desc: "Earn 10 stars in Arabic Learning World.",
                emoji: "🌙",
                unlocked: breakdown.arabicStars >= 10,
                current: Math.min(breakdown.arabicStars, 10),
                goal: 10,
            },
            {
                id: "super_learner",
                title: "Super Learner",
                desc: "Collect 25 or more total stars!",
                emoji: "🏆",
                unlocked: breakdown.totalStars >= 25,
                current: Math.min(breakdown.totalStars, 25),
                goal: 25,
            },
        ];

        const previouslyUnlocked = new Set(getUnlockedAchievementIds());
        const newlyUnlocked = [];

        defs.forEach((a) => {
            // Preserve previously unlocked badges even across page loads
            if (previouslyUnlocked.has(a.id)) {
                a.unlocked = true;
            } else if (a.unlocked) {
                newlyUnlocked.push(a);
                previouslyUnlocked.add(a.id);
            }
        });

        if (newlyUnlocked.length > 0) {
            saveUnlockedAchievementIds(Array.from(previouslyUnlocked));
        }

        return { achievements: defs, newlyUnlocked };
    }

    global.KFLWAudio = {
        KEYS,
        SFX_URLS,
        FEEDBACK,
        getSettings,
        saveSettings,
        pickBestEnglishVoice,
        pickBestArabicVoice,
        getVoiceReport,
        speak,
        replayLastVoice,
        stopSpeech,
        playEffect,
        stopEffect,
        startMusic,
        stopMusic,
        getStarBreakdown,
        evaluateAchievements,
    };
})(window);
