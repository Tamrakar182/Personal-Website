(() => {
    const root = document.documentElement;
    const systemDark = window.matchMedia("(prefers-color-scheme: dark)");
    const schemes = {
        light: { label: "Light", doodle: "sun" },
        dark: { label: "Dark", doodle: "moon" },
    };
    const preferredScheme = () => (systemDark.matches ? "dark" : "light");
    const currentScheme = () => localStorage.getItem("theme") ?? preferredScheme();

    function applyTheme() {
        const scheme = currentScheme();
        root.dataset.scheme = scheme;
        document.querySelectorAll('[media*="prefers-color-scheme"], [data-for-scheme]').forEach((element) => {
            element.dataset.forScheme ??= element.getAttribute("media").includes("dark") ? "dark" : "light";
            element.setAttribute("media", element.dataset.forScheme === scheme ? "all" : "not all");
        });
        document.querySelectorAll(".theme-switch").forEach((button) => {
            const { label, doodle } = schemes[scheme];
            button.setAttribute("aria-label", `Theme: ${label}`);
            button.querySelector("span").textContent = label;
            button.querySelector("use").setAttribute("href", `/public/image/doodles.svg#${doodle}`);
        });
    }

    applyTheme();
    document.addEventListener("DOMContentLoaded", applyTheme);
    systemDark.addEventListener("change", applyTheme);
    window.addEventListener("storage", applyTheme);
    window.addEventListener("pageshow", (event) => {
        if (event.persisted) applyTheme();
    });

    const DANCE_URL = "/public/image/dance-apple.webp";
    const DANCE_MS = 2800;
    const LOAD_LIMIT_MS = 1200;
    const reducedMotion = window.matchMedia("(prefers-reduced-motion: reduce)");
    const canDance = () => Boolean(document.startViewTransition) && !reducedMotion.matches;
    let danceClip;
    let activeDance;
    let isPreparing = false;

    async function loadDance() {
        const response = await fetch(DANCE_URL);
        return response.ok ? response.blob() : null;
    }

    function prepareDance() {
        if (!canDance()) return;
        danceClip ??= loadDance().catch(() => null);
    }

    function withinLimit(promise) {
        return Promise.race([promise, new Promise((resolve) => setTimeout(resolve, LOAD_LIMIT_MS, null))]);
    }

    async function dance(change) {
        prepareDance();
        isPreparing = true;
        const clip = await withinLimit(danceClip);
        if (!clip) {
            isPreparing = false;
            danceClip = undefined;
            return change();
        }

        const url = URL.createObjectURL(clip);
        const image = new Image();
        image.src = url;
        await image.decode().catch(() => {});
        root.dataset.dancing = "";
        root.style.setProperty("--dancer", `url("${url}")`);
        root.style.setProperty("--dance-time", `${DANCE_MS}ms`);
        activeDance = document.startViewTransition(change);
        isPreparing = false;
        activeDance.ready.catch(() => {});
        await activeDance.finished.catch(() => {});
        activeDance = undefined;
        delete root.dataset.dancing;
        root.style.removeProperty("--dancer");
        root.style.removeProperty("--dance-time");
        URL.revokeObjectURL(url);
    }

    function switchScheme() {
        localStorage.setItem("theme", currentScheme() === "dark" ? "light" : "dark");
        applyTheme();
    }

    document.addEventListener("click", (event) => {
        if (activeDance) return activeDance.skipTransition();
        if (isPreparing || !event.target.closest(".theme-switch")) return;
        if (canDance()) dance(switchScheme);
        else switchScheme();
    });

    window.addEventListener("load", () => {
        if (!document.querySelector(".theme-switch")) return;
        if (window.requestIdleCallback) requestIdleCallback(prepareDance);
        else setTimeout(prepareDance, 600);
    });
})();
