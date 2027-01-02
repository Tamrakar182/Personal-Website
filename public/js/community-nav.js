(() => {
    const root = document.documentElement;
    const reducedMotion = window.matchMedia("(prefers-reduced-motion: reduce)");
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
    }

    const markReturn = () => sessionStorage.setItem("communityReturn", "1");

    window.addEventListener("pageswap", (event) => {
        const target = event.activation?.entry?.url;
        const goesHome = target && new URL(target).pathname === "/";
        if (goesHome) markReturn();
        if (!event.viewTransition || (goesHome && !reducedMotion.matches)) return;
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
