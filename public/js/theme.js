(() => {
    const root = document.documentElement;
    const systemDark = window.matchMedia("(prefers-color-scheme: dark)");
    const savedChoice = () => localStorage.getItem("theme") ?? "system";

    function applyTheme() {
        const choice = savedChoice();
        const scheme = choice === "system" ? (systemDark.matches ? "dark" : "light") : choice;
        root.dataset.scheme = scheme;
        document.querySelectorAll('[media*="prefers-color-scheme"], [data-for-scheme]').forEach((element) => {
            element.dataset.forScheme ??= element.getAttribute("media").includes("dark") ? "dark" : "light";
            element.setAttribute("media", element.dataset.forScheme === scheme ? "all" : "not all");
        });
        document.querySelectorAll("[data-theme-choice]").forEach((button) => {
            button.setAttribute("aria-pressed", String(button.dataset.themeChoice === choice));
        });
    }

    applyTheme();
    document.addEventListener("DOMContentLoaded", applyTheme);
    systemDark.addEventListener("change", applyTheme);
    window.addEventListener("storage", applyTheme);
    window.addEventListener("pageshow", (event) => {
        if (event.persisted) applyTheme();
    });

    document.addEventListener("click", (event) => {
        const button = event.target.closest("[data-theme-choice]");
        if (!button) return;
        if (button.dataset.themeChoice === "system") localStorage.removeItem("theme");
        else localStorage.setItem("theme", button.dataset.themeChoice);
        applyTheme();
    });
})();
