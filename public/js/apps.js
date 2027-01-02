(() => {
    const root = document.documentElement;
    const clock = document.querySelector("[data-clock]");
    const date = document.querySelector("[data-date]");

    function showTime() {
        const now = new Date();
        clock.textContent = `${now.getHours() % 12 || 12}:${String(now.getMinutes()).padStart(2, "0")}`;
        date.textContent = now.toLocaleDateString("en", { weekday: "long", month: "long", day: "numeric" });
    }

    showTime();
    setInterval(showTime, 5000);
    const startLights = () => window.mountGlyphLights(document.querySelector("[data-lights]"));
    if (root.dataset.enter !== "waiting") {
        startLights();
        return;
    }

    window.playEntrance = ({ x, y }) => {
        document.querySelectorAll(".tile").forEach((tile, index) => {
            const box = tile.getBoundingClientRect();
            tile.style.setProperty("--from-x", `${(x - box.left - box.width / 2) * 0.55}px`);
            tile.style.setProperty("--from-y", `${(y - box.top - box.height / 2) * 0.55}px`);
            tile.style.setProperty("--from-turn", `${index % 2 ? -14 : 14}deg`);
        });
        root.dataset.enter = "burst";
        if (!window.matchMedia("(pointer: coarse)").matches) startLights();
        const entrances = document.getAnimations().filter((animation) => animation instanceof CSSAnimation);
        return Promise.allSettled(entrances.map((animation) => animation.finished));
    };
})();
