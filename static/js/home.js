/* Minimal frontend enhancement: playful sparkle pop when tapping cards/buttons */
document.addEventListener("DOMContentLoaded", () => {
    const prefersReduced = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    if (prefersReduced) {
        return;
    }

    const icons = ["⭐", "✨", "🌟", "💫"];
    const interactive = document.querySelectorAll(".learning-card, .btn-start-learning, .stars-pill");

    interactive.forEach((el) => {
        el.addEventListener("pointerdown", (event) => {
            const x = event.clientX;
            const y = event.clientY;
            for (let i = 0; i < 4; i += 1) {
                const spark = document.createElement("span");
                spark.className = "sparkle-burst";
                spark.textContent = icons[i % icons.length];
                const angle = (Math.PI * 2 * i) / 4 + Math.random() * 0.5;
                const dist = 28 + Math.random() * 24;
                spark.style.left = `${x}px`;
                spark.style.top = `${y}px`;
                spark.style.setProperty("--dx", `${Math.cos(angle) * dist}px`);
                spark.style.setProperty("--dy", `${Math.sin(angle) * dist}px`);
                document.body.appendChild(spark);
                spark.addEventListener("animationend", () => spark.remove());
            }
        });
    });
});
