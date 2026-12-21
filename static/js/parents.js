document.addEventListener("DOMContentLoaded", () => {
    const store = window.KFLWStore;
    if (!store) return;

    const profilesListEl = document.getElementById("profilesList");
    const newNameInput = document.getElementById("newChildName");
    const newLangSelect = document.getElementById("newChildLang");
    const addProfileBtn = document.getElementById("addProfileBtn");
    const addProfileError = document.getElementById("addProfileError");
    const lsMessageBox = document.getElementById("lsMessageBox");

    const activeChildTitle = document.getElementById("activeChildTitle");
    const activeStarsCount = document.getElementById("activeStarsCount");
    const resetChildName = document.getElementById("resetChildName");
    const resetLocalProgressBtn = document.getElementById("resetLocalProgressBtn");
    const settingsForm = document.getElementById("settingsForm");

    const nameField = document.getElementById("id_child_name");
    const langField = document.getElementById("id_preferred_language");
    const musicField = document.getElementById("id_background_music");
    const voiceField = document.getElementById("id_voice_enabled");
    const sfxField = document.getElementById("id_sound_effects");
    const volumeField = document.getElementById("id_volume");
    const volumeLabel = document.getElementById("volumeValue");

    // Initialize store migrating any legacy keys cleanly
    store.getActiveProfile(window.PARENTS_SEED || {});

    function showBanner(text, kind = "success") {
        lsMessageBox.style.display = "grid";
        lsMessageBox.innerHTML = `<div class="p-msg p-msg-${kind}">${text}</div>`;
    }

    function escapeHtml(str) {
        const div = document.createElement("div");
        div.textContent = str;
        return div.innerHTML;
    }

    function populateEditor(profile) {
        if (!profile) return;
        const b = store.getStarBreakdown(profile);
        activeChildTitle.textContent = profile.name;
        resetChildName.textContent = profile.name;
        activeStarsCount.textContent = b.totalStars;

        if (nameField) nameField.value = profile.name;
        if (langField) langField.value = profile.preferredLanguage;
        if (musicField) musicField.checked = Boolean(profile.musicEnabled);
        if (voiceField) voiceField.checked = Boolean(profile.voiceEnabled);
        if (sfxField) sfxField.checked = Boolean(profile.sfxEnabled);
        if (volumeField) volumeField.value = profile.volume;
        if (volumeLabel) volumeLabel.textContent = `${profile.volume}%`;
    }

    function renderProfiles() {
        const profiles = store.listProfiles();
        const active = store.getActiveProfile();
        profilesListEl.innerHTML = "";

        profiles.forEach((p) => {
            const isActive = p.id === active.id;
            const b = store.getStarBreakdown(p);
            const row = document.createElement("div");
            row.className = `profile-item ${isActive ? "is-active" : ""}`;
            row.innerHTML = `
                <div class="profile-item-info">
                    <strong>${escapeHtml(p.name)} ${isActive ? "(Active)" : ""}</strong>
                    <span class="profile-item-meta">
                        ⭐ ${b.totalStars} stars · ABC ${b.alphabetMastered}/26 · 123 ${b.numbersMastered}/20 · ${p.preferredLanguage === "ar" ? "Arabic" : "English"}
                    </span>
                </div>
                <div class="profile-item-actions">
                    ${isActive
                        ? `<button type="button" class="p-mini-btn p-mini-active" disabled>Selected ✓</button>`
                        : `<button type="button" class="p-mini-btn p-mini-select" data-select="${escapeHtml(p.id)}">Select</button>`}
                    <button type="button"
                            class="p-mini-btn p-mini-delete"
                            data-delete="${escapeHtml(p.id)}"
                            data-name="${escapeHtml(p.name)}"
                            ${profiles.length <= 1 ? "disabled title='At least one profile is required'" : ""}>
                        Delete
                    </button>
                </div>
            `;
            profilesListEl.appendChild(row);
        });

        profilesListEl.querySelectorAll("[data-select]").forEach((btn) => {
            btn.addEventListener("click", () => {
                const chosen = store.selectProfile(btn.dataset.select);
                if (chosen) {
                    renderProfiles();
                    populateEditor(chosen);
                    showBanner(`Switched active profile to ${escapeHtml(chosen.name)}!`, "info");
                }
            });
        });

        profilesListEl.querySelectorAll("[data-delete]").forEach((btn) => {
            btn.addEventListener("click", () => {
                const targetName = btn.dataset.name;
                if (!confirm(`Delete "${targetName}" and all of their saved stars and progress?`)) {
                    return;
                }
                try {
                    store.deleteProfile(btn.dataset.delete);
                    const nextActive = store.getActiveProfile();
                    renderProfiles();
                    populateEditor(nextActive);
                    showBanner(`Deleted profile "${escapeHtml(targetName)}".`, "info");
                } catch (err) {
                    showBanner(escapeHtml(err.message), "error");
                }
            });
        });
    }

    addProfileBtn.addEventListener("click", () => {
        addProfileError.style.display = "none";
        try {
            const created = store.createProfile(newNameInput.value, {
                preferredLanguage: newLangSelect.value,
                select: true,
            });
            newNameInput.value = "";
            renderProfiles();
            populateEditor(created);
            showBanner(`Created and selected new profile for ${escapeHtml(created.name)}!`, "success");
        } catch (err) {
            addProfileError.textContent = err.message;
            addProfileError.style.display = "block";
        }
    });

    if (volumeField && volumeLabel) {
        volumeField.addEventListener("input", () => {
            volumeLabel.textContent = `${volumeField.value}%`;
        });
    }

    // Intercept Save Settings form: persist to active localStorage profile first,
    // keeping form validation clean and avoiding losing other child profiles!
    if (settingsForm) {
        settingsForm.addEventListener("submit", (event) => {
            const active = store.getActiveProfile();
            const candidateName = (nameField.value || "").trim();
            if (candidateName.length < 2) {
                event.preventDefault();
                showBanner("Child's name must be at least 2 characters long.", "error");
                return;
            }
            const volumeVal = Math.max(0, Math.min(100, parseInt(volumeField.value, 10) || 0));
            try {
                store.updateProfile(active.id, {
                    name: candidateName,
                    preferredLanguage: langField.value === "ar" ? "ar" : "en",
                    backgroundMusic: Boolean(musicField.checked),
                    voiceEnabled: Boolean(voiceField.checked),
                    soundEffects: Boolean(sfxField.checked),
                    volume: volumeVal,
                });
                // Also sync active name into the Django form submission cleanly
                // so server session/home greeting matches the active profile.
                renderProfiles();
                populateEditor(store.getActiveProfile());
            } catch (err) {
                event.preventDefault();
                showBanner(escapeHtml(err.message), "error");
            }
        });
    }

    resetLocalProgressBtn.addEventListener("click", () => {
        const active = store.getActiveProfile();
        if (!confirm(`Are you sure you want to reset ALL stars, achievements, and progress for "${active.name}"?`)) {
            return;
        }
        store.resetProfileProgress(active.id);
        const refreshed = store.getActiveProfile();
        renderProfiles();
        populateEditor(refreshed);
        showBanner(`Reset progress and stars for ${escapeHtml(refreshed.name)}.`, "success");
    });

    renderProfiles();
    populateEditor(store.getActiveProfile());
});
