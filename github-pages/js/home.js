/* Static Homepage Enhancements + Client-side EN/AR Switcher (GitHub Pages) */
document.addEventListener("DOMContentLoaded", () => {
    const store = window.KFLWStore;

    const I18N = {
        en: {
            starsLabel: "Total Stars",
            parentBtn: "Parent Settings",
            greeting: (name) => `Hello, ${name}! Let's play and learn!`,
            startBtn: "START LEARNING",
            heading: "Choose Your Learning Adventure!",
            c1Title: "English Alphabet", c1Desc: "Learn ABC letters, sounds, and words",
            c2Title: "English Numbers", c2Desc: "Count, tap, and play with 123 numbers",
            c3Title: "Animals", c3Desc: "Meet cute animals and hear their sounds",
            c4Title: "Vegetables", c4Desc: "Explore yummy and healthy veggies",
            c5Title: "Arabic Learning", c5Desc: "Discover Arabic letters and first words",
            c6Title: "Quiz Time", c6Desc: "Fun challenges to win shiny stars!",
            playPill: "Let's Go ▶",
            fRewards: "Rewards & Stars", fParents: "Parents Zone", fQuizzes: "Quizzes",
        },
        ar: {
            starsLabel: "مجموع النجوم",
            parentBtn: "إعدادات الوالدين",
            greeting: (name) => `مرحباً يا ${name}! هيا نلعب ونتعلم!`,
            startBtn: "ابدأ التعلم",
            heading: "اختر مغامرتك التعليمية!",
            c1Title: "الحروف الإنجليزية", c1Desc: "تعلم الحروف من A إلى Z بطريقة ممتعة",
            c2Title: "الأرقام الإنجليزية", c2Desc: "عُدّ الأرقام وتعرف عليها بسهولة",
            c3Title: "الحيوانات", c3Desc: "اكتشف الحيوانات اللطيفة وأصواتها",
            c4Title: "الخضروات", c4Desc: "تعرف على الخضروات الصحية اللذيذة",
            c5Title: "تعلم العربية", c5Desc: "استمتع بتعلم الحروف والكلمات العربية",
            c6Title: "وقت الاختبار", c6Desc: "أجب عن الأسئلة واربح نجوماً لامعة",
            playPill: "هيا نبدأ ▶",
            fRewards: "المكافآت والنجوم", fParents: "منطقة الوالدين", fQuizzes: "الاختبارات",
        },
    };

    function applyLang(lang) {
        const isRtl = lang === "ar";
        const t = I18N[isRtl ? "ar" : "en"];
        const active = store ? store.getActiveProfile() : null;
        const name = active ? active.name : "little superstar";

        document.documentElement.lang = isRtl ? "ar" : "en";
        document.documentElement.dir = isRtl ? "rtl" : "ltr";
        document.body.dir = isRtl ? "rtl" : "ltr";

        const setText = (id, val) => {
            const el = document.getElementById(id);
            if (el) el.textContent = val;
        };

        setText("homeStarsLabel", t.starsLabel);
        setText("homeParentLabel", t.parentBtn);
        setText("homeGreeting", t.greeting(name));
        setText("homeStartLabel", t.startBtn);
        setText("worlds-heading", t.heading);
        setText("c1Title", t.c1Title); setText("c1Desc", t.c1Desc);
        setText("c2Title", t.c2Title); setText("c2Desc", t.c2Desc);
        setText("c3Title", t.c3Title); setText("c3Desc", t.c3Desc);
        setText("c4Title", t.c4Title); setText("c4Desc", t.c4Desc);
        setText("c5Title", t.c5Title); setText("c5Desc", t.c5Desc);
        setText("c6Title", t.c6Title); setText("c6Desc", t.c6Desc);
        document.querySelectorAll(".card-play-pill").forEach((el) => { el.textContent = t.playPill; });
        setText("fRewards", t.fRewards);
        setText("fParents", t.fParents);
        setText("fQuizzes", t.fQuizzes);

        const btnEn = document.getElementById("langBtnEn");
        const btnAr = document.getElementById("langBtnAr");
        if (btnEn) {
            btnEn.classList.toggle("is-active", !isRtl);
            btnEn.setAttribute("aria-pressed", String(!isRtl));
        }
        if (btnAr) {
            btnAr.classList.toggle("is-active", isRtl);
            btnAr.setAttribute("aria-pressed", String(isRtl));
        }
    }

    if (store) {
        const active = store.getActiveProfile();
        const starsEl = document.getElementById("homeStarsCount");
        if (starsEl) starsEl.textContent = store.getStarBreakdown(active).totalStars;
        applyLang(active.preferredLanguage || "en");

        document.getElementById("langBtnEn")?.addEventListener("click", () => {
            const cur = store.getActiveProfile();
            store.updateProfile(cur.id, { preferredLanguage: "en" });
            applyLang("en");
        });
        document.getElementById("langBtnAr")?.addEventListener("click", () => {
            const cur = store.getActiveProfile();
            store.updateProfile(cur.id, { preferredLanguage: "ar" });
            applyLang("ar");
        });
    }

    // Sparkle pop on card/button tap
    if (!window.matchMedia("(prefers-reduced-motion: reduce)").matches) {
        const icons = ["⭐", "✨", "🌟", "💫"];
        document.querySelectorAll(".learning-card, .btn-start-learning, .stars-pill").forEach((el) => {
            el.addEventListener("pointerdown", (event) => {
                for (let i = 0; i < 4; i += 1) {
                    const spark = document.createElement("span");
                    spark.className = "sparkle-burst";
                    spark.textContent = icons[i % icons.length];
                    const angle = (Math.PI * 2 * i) / 4 + Math.random() * 0.5;
                    const dist = 28 + Math.random() * 24;
                    spark.style.left = `${event.clientX}px`;
                    spark.style.top = `${event.clientY}px`;
                    spark.style.setProperty("--dx", `${Math.cos(angle) * dist}px`);
                    spark.style.setProperty("--dy", `${Math.sin(angle) * dist}px`);
                    document.body.appendChild(spark);
                    spark.addEventListener("animationend", () => spark.remove());
                }
            });
        });
    }
});
