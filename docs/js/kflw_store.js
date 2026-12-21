/* ==========================================================================
   Kids Fun Learning World — Multi-Profile Browser Storage (localStorage)
   Keeps each child's name, language, audio settings, stars, progress,
   and achievements completely separate. Automatically migrates legacy keys
   on first load without losing existing data.
   ========================================================================== */
(function (global) {
    "use strict";

    const STORE_KEY = "kflw_store_v1";
    const LEGACY_KEYS = {
        childName: "kflw_child_name",
        voiceEnabled: "kflw_voice_enabled",
        sfxEnabled: "kflw_sfx_enabled",
        musicEnabled: "kflw_music_enabled",
        volume: "kflw_volume",
        animalStars: "kflw_animal_stars",
        vegStars: "kflw_veg_stars",
        arabicStars: "kflw_arabic_stars",
        quizStars: "kflw_quiz_stars",
        achievements: "kflw_unlocked_achievements",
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

    function makeId() {
        return "p_" + Date.now().toString(36) + "_" + Math.random().toString(36).slice(2, 7);
    }

    function emptyProgress() {
        return {
            alphabet: [],
            numbers: [],
            animalStars: 0,
            vegStars: 0,
            arabicStars: 0,
            quizStars: 0,
        };
    }

    function createProfileObject(name, opts) {
        const options = opts || {};
        const now = new Date().toISOString();
        const safeName = (name || "Superstar").trim().slice(0, 50) || "Superstar";
        const volume = typeof options.volume === "number"
            ? Math.max(0, Math.min(100, Math.round(options.volume)))
            : 75;
        return {
            id: options.id || makeId(),
            name: safeName,
            preferredLanguage: options.preferredLanguage === "ar" ? "ar" : "en",
            voiceEnabled: options.voiceEnabled !== undefined ? Boolean(options.voiceEnabled) : true,
            sfxEnabled: options.sfxEnabled !== undefined ? Boolean(options.sfxEnabled) : true,
            musicEnabled: options.musicEnabled !== undefined ? Boolean(options.musicEnabled) : false,
            volume,
            progress: options.progress || emptyProgress(),
            achievements: Array.isArray(options.achievements) ? Array.from(new Set(options.achievements)) : [],
            createdAt: options.createdAt || now,
            updatedAt: now,
        };
    }

    function normalizeProfile(raw) {
        const prog = raw && typeof raw.progress === "object" && raw.progress ? raw.progress : {};
        return createProfileObject(raw && raw.name, {
            id: raw && raw.id,
            preferredLanguage: raw && raw.preferredLanguage,
            voiceEnabled: raw && raw.voiceEnabled,
            sfxEnabled: raw && raw.sfxEnabled,
            musicEnabled: raw && raw.musicEnabled,
            volume: raw && typeof raw.volume === "number" ? raw.volume : 75,
            progress: {
                alphabet: Array.isArray(prog.alphabet) ? Array.from(new Set(prog.alphabet.map((x) => String(x).toUpperCase()))) : [],
                numbers: Array.isArray(prog.numbers) ? Array.from(new Set(prog.numbers.map((x) => parseInt(x, 10)).filter((n) => !Number.isNaN(n)))) : [],
                animalStars: Math.max(0, parseInt(prog.animalStars, 10) || 0),
                vegStars: Math.max(0, parseInt(prog.vegStars, 10) || 0),
                arabicStars: Math.max(0, parseInt(prog.arabicStars, 10) || 0),
                quizStars: Math.max(0, parseInt(prog.quizStars, 10) || 0),
            },
            achievements: Array.isArray(raw && raw.achievements) ? raw.achievements : [],
            createdAt: raw && raw.createdAt,
        });
    }

    function migrateLegacyStore(seedDefaults) {
        const defaults = seedDefaults || {};
        const legacyName = (readRaw(LEGACY_KEYS.childName) || defaults.childName || "Superstar").trim();
        const legacyVoice = readRaw(LEGACY_KEYS.voiceEnabled);
        const legacySfx = readRaw(LEGACY_KEYS.sfxEnabled);
        const legacyMusic = readRaw(LEGACY_KEYS.musicEnabled);
        const legacyVol = readRaw(LEGACY_KEYS.volume);
        let legacyAch = [];
        try {
            const parsedAch = JSON.parse(readRaw(LEGACY_KEYS.achievements) || "[]");
            if (Array.isArray(parsedAch)) legacyAch = parsedAch;
        } catch (err) {
            legacyAch = [];
        }

        const profile = createProfileObject(legacyName, {
            preferredLanguage: defaults.preferredLanguage === "ar" ? "ar" : "en",
            voiceEnabled: legacyVoice !== null ? legacyVoice === "true" : (defaults.voiceEnabled ?? true),
            sfxEnabled: legacySfx !== null ? legacySfx === "true" : (defaults.sfxEnabled ?? true),
            musicEnabled: legacyMusic !== null ? legacyMusic === "true" : (defaults.musicEnabled ?? false),
            volume: legacyVol !== null ? (parseInt(legacyVol, 10) || 0) : (defaults.volume ?? 75),
            progress: {
                alphabet: Array.isArray(defaults.alphabet) ? defaults.alphabet : [],
                numbers: Array.isArray(defaults.numbers) ? defaults.numbers : [],
                animalStars: Math.max(0, parseInt(readRaw(LEGACY_KEYS.animalStars) || "0", 10) || 0),
                vegStars: Math.max(0, parseInt(readRaw(LEGACY_KEYS.vegStars) || "0", 10) || 0),
                arabicStars: Math.max(0, parseInt(readRaw(LEGACY_KEYS.arabicStars) || "0", 10) || 0),
                quizStars: Math.max(0, parseInt(readRaw(LEGACY_KEYS.quizStars) || "0", 10) || 0),
            },
            achievements: legacyAch,
        });

        const store = { activeProfileId: profile.id, profiles: [profile] };
        saveStore(store);
        return store;
    }

    function loadStore(seedDefaults) {
        const raw = readRaw(STORE_KEY);
        if (!raw) return migrateLegacyStore(seedDefaults);
        try {
            const parsed = JSON.parse(raw);
            if (!parsed || !Array.isArray(parsed.profiles) || parsed.profiles.length === 0) {
                return migrateLegacyStore(seedDefaults);
            }
            const profiles = parsed.profiles.map(normalizeProfile);
            let activeId = parsed.activeProfileId;
            if (!profiles.some((p) => p.id === activeId)) {
                activeId = profiles[0].id;
            }
            return { activeProfileId: activeId, profiles };
        } catch (err) {
            return migrateLegacyStore(seedDefaults);
        }
    }

    function syncLegacyKeysFromProfile(profile) {
        if (!profile) return;
        writeRaw(LEGACY_KEYS.childName, profile.name);
        writeRaw(LEGACY_KEYS.voiceEnabled, profile.voiceEnabled);
        writeRaw(LEGACY_KEYS.sfxEnabled, profile.sfxEnabled);
        writeRaw(LEGACY_KEYS.musicEnabled, profile.musicEnabled);
        writeRaw(LEGACY_KEYS.volume, profile.volume);
        writeRaw(LEGACY_KEYS.animalStars, profile.progress.animalStars);
        writeRaw(LEGACY_KEYS.vegStars, profile.progress.vegStars);
        writeRaw(LEGACY_KEYS.arabicStars, profile.progress.arabicStars);
        writeRaw(LEGACY_KEYS.quizStars, profile.progress.quizStars);
        writeRaw(LEGACY_KEYS.achievements, JSON.stringify(profile.achievements));
    }

    function saveStore(store) {
        writeRaw(STORE_KEY, JSON.stringify(store));
        const active = store.profiles.find((p) => p.id === store.activeProfileId) || store.profiles[0];
        syncLegacyKeysFromProfile(active);
    }

    // ---- Public Profile CRUD ----
    function listProfiles(seedDefaults) {
        return loadStore(seedDefaults).profiles;
    }

    function getActiveProfile(seedDefaults) {
        const store = loadStore(seedDefaults);
        return store.profiles.find((p) => p.id === store.activeProfileId) || store.profiles[0];
    }

    function createProfile(name, opts) {
        const cleanName = (name || "").trim();
        if (cleanName.length < 2) {
            throw new Error("Child's name must be at least 2 characters long.");
        }
        if (cleanName.length > 50) {
            throw new Error("Child's name must be 50 characters or fewer.");
        }
        const store = loadStore();
        const profile = createProfileObject(cleanName, opts);
        store.profiles.push(profile);
        if (opts && opts.select !== false) {
            store.activeProfileId = profile.id;
        }
        saveStore(store);
        return profile;
    }

    function selectProfile(profileId) {
        const store = loadStore();
        const target = store.profiles.find((p) => p.id === profileId);
        if (!target) return null;
        store.activeProfileId = target.id;
        saveStore(store);
        return target;
    }

    function updateProfile(profileId, patch) {
        const store = loadStore();
        const target = store.profiles.find((p) => p.id === profileId);
        if (!target) return null;
        if (typeof patch.name === "string") {
            const cleanName = patch.name.trim();
            if (cleanName.length < 2) {
                throw new Error("Child's name must be at least 2 characters long.");
            }
            if (cleanName.length > 50) {
                throw new Error("Child's name must be 50 characters or fewer.");
            }
            target.name = cleanName;
        }
        if (patch.preferredLanguage === "en" || patch.preferredLanguage === "ar") {
            target.preferredLanguage = patch.preferredLanguage;
        }
        if (typeof patch.voiceEnabled === "boolean") target.voiceEnabled = patch.voiceEnabled;
        if (typeof patch.sfxEnabled === "boolean") target.sfxEnabled = patch.sfxEnabled;
        if (typeof patch.musicEnabled === "boolean") target.musicEnabled = patch.musicEnabled;
        if (typeof patch.volume === "number") {
            target.volume = Math.max(0, Math.min(100, Math.round(patch.volume)));
        }
        target.updatedAt = new Date().toISOString();
        saveStore(store);
        return target;
    }

    function deleteProfile(profileId) {
        const store = loadStore();
        if (store.profiles.length <= 1) {
            throw new Error("At least one child profile must remain.");
        }
        const remaining = store.profiles.filter((p) => p.id !== profileId);
        if (remaining.length === store.profiles.length) return false;
        store.profiles = remaining;
        if (store.activeProfileId === profileId) {
            store.activeProfileId = remaining[0].id;
        }
        saveStore(store);
        return true;
    }

    function resetProfileProgress(profileId) {
        const store = loadStore();
        const target = store.profiles.find((p) => p.id === profileId);
        if (!target) return null;
        target.progress = emptyProgress();
        target.achievements = [];
        target.updatedAt = new Date().toISOString();
        saveStore(store);
        return target;
    }

    // ---- Progress & Stars Helpers (Always Scoped to Active Child Profile) ----
    function getStarBreakdown(profileArg) {
        const profile = profileArg || getActiveProfile();
        const p = profile.progress;
        const alphabetMastered = p.alphabet.length;
        const numbersMastered = p.numbers.length;
        const totalStars =
            alphabetMastered +
            numbersMastered +
            p.animalStars +
            p.vegStars +
            p.arabicStars +
            p.quizStars;
        return {
            alphabetMastered,
            numbersMastered,
            animalStars: p.animalStars,
            vegStars: p.vegStars,
            arabicStars: p.arabicStars,
            quizStars: p.quizStars,
            totalStars,
        };
    }

    function markAlphabetMastered(letter) {
        const code = String(letter || "").trim().toUpperCase();
        if (!code) return { starAwarded: false, breakdown: getStarBreakdown() };
        const store = loadStore();
        const active = store.profiles.find((p) => p.id === store.activeProfileId) || store.profiles[0];
        let starAwarded = false;
        if (!active.progress.alphabet.includes(code)) {
            active.progress.alphabet.push(code);
            active.updatedAt = new Date().toISOString();
            saveStore(store);
            starAwarded = true;
        }
        return { starAwarded, breakdown: getStarBreakdown(active) };
    }

    function markNumberMastered(value) {
        const num = parseInt(value, 10);
        if (Number.isNaN(num)) return { starAwarded: false, breakdown: getStarBreakdown() };
        const store = loadStore();
        const active = store.profiles.find((p) => p.id === store.activeProfileId) || store.profiles[0];
        let starAwarded = false;
        if (!active.progress.numbers.includes(num)) {
            active.progress.numbers.push(num);
            active.updatedAt = new Date().toISOString();
            saveStore(store);
            starAwarded = true;
        }
        return { starAwarded, breakdown: getStarBreakdown(active) };
    }

    function addCategoryStars(category, amount) {
        const valid = ["animalStars", "vegStars", "arabicStars", "quizStars"];
        if (!valid.includes(category)) return getStarBreakdown();
        const delta = parseInt(amount, 10) || 0;
        if (delta <= 0) return getStarBreakdown();
        const store = loadStore();
        const active = store.profiles.find((p) => p.id === store.activeProfileId) || store.profiles[0];
        active.progress[category] = (active.progress[category] || 0) + delta;
        active.updatedAt = new Date().toISOString();
        saveStore(store);
        return getStarBreakdown(active);
    }

    function evaluateAchievements() {
        const store = loadStore();
        const active = store.profiles.find((p) => p.id === store.activeProfileId) || store.profiles[0];
        const b = getStarBreakdown(active);
        const defs = [
            { id: "first_star", title: "First Star", desc: "Earn your very first shiny star!", emoji: "⭐", unlocked: b.totalStars >= 1, current: Math.min(b.totalStars, 1), goal: 1 },
            { id: "alphabet_star", title: "Alphabet Star", desc: "Complete all 26 English letters (A–Z).", emoji: "🔤", unlocked: b.alphabetMastered >= 26, current: Math.min(b.alphabetMastered, 26), goal: 26 },
            { id: "number_star", title: "Number Star", desc: "Complete all 20 English numbers (1–20).", emoji: "🔢", unlocked: b.numbersMastered >= 20, current: Math.min(b.numbersMastered, 20), goal: 20 },
            { id: "animal_explorer", title: "Animal Explorer", desc: "Earn 9 stars in Animal Learning World.", emoji: "🦁", unlocked: b.animalStars >= 9, current: Math.min(b.animalStars, 9), goal: 9 },
            { id: "vegetable_explorer", title: "Vegetable Explorer", desc: "Earn 12 stars in Vegetable Learning Game.", emoji: "🥕", unlocked: b.vegStars >= 12, current: Math.min(b.vegStars, 12), goal: 12 },
            { id: "arabic_star", title: "Arabic Star", desc: "Earn 10 stars in Arabic Learning World.", emoji: "🌙", unlocked: b.arabicStars >= 10, current: Math.min(b.arabicStars, 10), goal: 10 },
            { id: "super_learner", title: "Super Learner", desc: "Collect 25 or more total stars!", emoji: "🏆", unlocked: b.totalStars >= 25, current: Math.min(b.totalStars, 25), goal: 25 },
        ];
        const prev = new Set(active.achievements);
        const newlyUnlocked = [];
        defs.forEach((a) => {
            if (prev.has(a.id)) {
                a.unlocked = true;
            } else if (a.unlocked) {
                prev.add(a.id);
                newlyUnlocked.push(a);
            }
        });
        if (newlyUnlocked.length > 0) {
            active.achievements = Array.from(prev);
            active.updatedAt = new Date().toISOString();
            saveStore(store);
        }
        return { achievements: defs, newlyUnlocked, breakdown: b };
    }

    global.KFLWStore = {
        STORE_KEY,
        LEGACY_KEYS,
        loadStore,
        listProfiles,
        getActiveProfile,
        createProfile,
        selectProfile,
        updateProfile,
        deleteProfile,
        resetProfileProgress,
        getStarBreakdown,
        markAlphabetMastered,
        markNumberMastered,
        addCategoryStars,
        evaluateAchievements,
    };
})(window);
