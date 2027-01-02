(() => {
    const eyes = document.querySelector(".eyes");
    const reducedMotion = window.matchMedia("(prefers-reduced-motion: reduce)");
    const BLINK_EVERY = 4200;

    function blink() {
        const isHidden = document.hidden || document.documentElement.classList.contains("has-open-page");
        if (isHidden || reducedMotion.matches) return;
        eyes.animate({ scale: ["1 1", "1 0.1", "1 1"] }, { duration: 190, easing: "ease-in-out" });
    }

    setInterval(blink, BLINK_EVERY);

    document.querySelectorAll(".flag").forEach((flag) => {
        flag.addEventListener("pointerenter", () => {
            if (reducedMotion.matches || flag.getAnimations().length) return;
            flag.animate({ transform: ["skewX(0deg)", "skewX(9deg)", "skewX(-6deg)", "skewX(3deg)", "skewX(0deg)"] }, { duration: 1200, easing: "ease-in-out" });
        });
    });
})();
