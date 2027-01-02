(() => {
    const root = document.documentElement;
    const appIn = (url) => /^\/apps\/([a-z]+)\/?/.exec(new URL(url).pathname)?.[1];

    function nameTile(app) {
        const tile = app && document.querySelector(`[data-app="${app}"]`);
        if (tile) tile.style.viewTransitionName = "app";
        return tile;
    }

    const isAppsPage = document.currentScript.dataset.page === "apps";
    const reducedMotion = window.matchMedia("(prefers-reduced-motion: reduce)");
    const isTouch = window.matchMedia("(pointer: coarse)").matches;

    if (isAppsPage) {
        const arrived = sessionStorage.getItem("appsArrived") === "1";
        if (window.parent !== window) root.dataset.enter = "waiting";
        else if (!arrived) root.dataset.enter = "plain";
        if (window.parent === window) sessionStorage.removeItem("appsArrived");
    }

    const ownPath = window.location.pathname;
    window.addEventListener("popstate", () => {
        if (window.location.pathname === ownPath) return;
        if (window.location.pathname === "/") sessionStorage.setItem("appsReturn", "1");
        window.location.reload();
    });

    window.addEventListener("pageswap", (event) => {
        const target = event.activation?.entry?.url;
        if (!target) return;
        const { pathname } = new URL(target);
        if (pathname === "/") sessionStorage.setItem("appsReturn", "1");
        if (!event.viewTransition) return;
        if (pathname === "/" && isAppsPage && !reducedMotion.matches && !isTouch) return;
        if (!pathname.startsWith("/apps/")) {
            event.viewTransition.ready.catch(() => {});
            event.viewTransition.skipTransition();
            return;
        }
        nameTile(appIn(target));
    });

    window.addEventListener("pagereveal", async (event) => {
        if (!event.viewTransition) return;
        delete root.dataset.enter;
        const source = window.navigation?.activation?.from?.url;
        const tile = source && nameTile(appIn(source));
        if (!tile) return;
        await event.viewTransition.finished.catch(() => {});
        tile.style.viewTransitionName = "";
    });

    window.addEventListener("pageshow", (event) => {
        if (!event.persisted) return;
        delete root.dataset.enter;
        sessionStorage.removeItem("appsArrived");
        document.querySelectorAll("[data-app]").forEach((tile) => {
            tile.style.viewTransitionName = "";
        });
    });

    document.addEventListener("click", (event) => {
        const home = event.target.closest('a[href="/"]');
        if (home && !event.metaKey && !event.ctrlKey && !event.shiftKey) sessionStorage.setItem("appsReturn", "1");

        const copier = event.target.closest("[data-copy]");
        if (!copier) return;
        const label = copier.querySelector("[data-copy-label]") ?? copier;
        const idle = label.dataset.idle ?? label.textContent;
        label.dataset.idle = idle;
        navigator.clipboard.writeText(copier.dataset.copy).then(
            () => { label.textContent = "Copied"; },
            () => { label.textContent = "Select and copy"; }
        ).then(() => setTimeout(() => { label.textContent = idle; }, 1800));
    });
})();
