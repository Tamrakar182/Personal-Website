(() => {
    const root = document.documentElement;
    const systemDark = window.matchMedia("(prefers-color-scheme: dark)");
    const choices = {
        system: { label: "System", doodle: "screen" },
        light: { label: "Light", doodle: "sun" },
        dark: { label: "Dark", doodle: "moon" },
    };
    const savedChoice = () => localStorage.getItem("theme") ?? "system";

    function applyTheme() {
        const choice = savedChoice();
        const scheme = choice === "system" ? (systemDark.matches ? "dark" : "light") : choice;
        root.dataset.scheme = scheme;
        document.querySelectorAll('[media*="prefers-color-scheme"], [data-for-scheme]').forEach((element) => {
            element.dataset.forScheme ??= element.getAttribute("media").includes("dark") ? "dark" : "light";
            element.setAttribute("media", element.dataset.forScheme === scheme ? "all" : "not all");
        });
        document.querySelectorAll(".theme-switch").forEach((button) => {
            const { label, doodle } = choices[choice];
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

    function nextChoice() {
        const order = systemDark.matches ? ["system", "light", "dark"] : ["system", "dark", "light"];
        return order[(order.indexOf(savedChoice()) + 1) % order.length];
    }

    document.addEventListener("click", (event) => {
        if (!event.target.closest(".theme-switch")) return;
        const choice = nextChoice();
        if (choice === "system") localStorage.removeItem("theme");
        else localStorage.setItem("theme", choice);
        applyTheme();
    });
})();
