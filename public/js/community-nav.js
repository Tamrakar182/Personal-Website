(() => {
    const root = document.documentElement;
    const reducedMotion = window.matchMedia("(prefers-reduced-motion: reduce)");
    const isTouch = window.matchMedia("(pointer: coarse)").matches;
    const isPreview = window.parent !== window;
    const arrived = sessionStorage.getItem("communityArrived") === "1";

    if (isPreview) root.dataset.enter = "waiting";
    else if (arrived) root.dataset.enter = "none";
    if (!isPreview) sessionStorage.removeItem("communityArrived");

    if (isPreview) {
        window.playEntrance = () => {
            root.dataset.enter = "burst";
            const entrances = document.getAnimations().filter((animation) => animation instanceof CSSAnimation);
            return Promise.allSettled(entrances.map((animation) => animation.finished));
        };
        window.resetEntrance = () => {
            document.querySelector(".viewer").close();
            window.scrollTo({ top: 0, behavior: "instant" });
            root.dataset.enter = "none";
            void root.offsetWidth;
            root.dataset.enter = "waiting";
        };
    }

    const markReturn = () => sessionStorage.setItem("communityReturn", "1");

    const ownPath = window.location.pathname;
    window.addEventListener("popstate", () => {
        if (window.location.pathname === ownPath) return;
        if (window.location.pathname === "/") markReturn();
        window.location.reload();
    });

    window.addEventListener("pageswap", (event) => {
        const target = event.activation?.entry?.url;
        const goesHome = target && new URL(target).pathname === "/";
        if (goesHome) markReturn();
        if (!event.viewTransition || (goesHome && !reducedMotion.matches && !isTouch)) return;
        event.viewTransition.ready.catch(() => {});
        event.viewTransition.skipTransition();
    });

    window.addEventListener("pageshow", (event) => {
        if (event.persisted) root.dataset.enter = "none";
    });

    document.addEventListener("click", (event) => {
        const home = event.target.closest('a[href="/"]');
        if (home && !event.metaKey && !event.ctrlKey && !event.shiftKey) markReturn();
    });
})();
