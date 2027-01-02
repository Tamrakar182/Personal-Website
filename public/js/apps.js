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
    const isTouch = window.matchMedia("(pointer: coarse)").matches;
    let hasLights = false;

    function startLights() {
        if (hasLights) return;
        hasLights = true;
        window.mountGlyphLights(document.querySelector("[data-lights]"));
    }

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
        if (!isTouch) startLights();
        const entrances = document.getAnimations().filter((animation) => animation instanceof CSSAnimation);
        const entered = Promise.allSettled(entrances.map((animation) => animation.finished));
        if (isTouch) entered.then(startLights);
        return entered;
    };

    window.resetEntrance = () => {
        window.scrollTo({ top: 0, behavior: "instant" });
        root.dataset.enter = "waiting";
    };
})();
