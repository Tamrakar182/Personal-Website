(() => {
    const root = document.documentElement;
    const egg = document.getElementById("nierEgg");
    const boot = document.getElementById("boot");
    const title = boot.querySelector(".boot-title");
    const logo = boot.querySelector(".boot-logo");
    const dots = document.getElementById("bootDots");
    const list = document.getElementById("bootLines");
    const main = document.querySelector("main");
    const reducedMotion = window.matchMedia("(prefers-reduced-motion: reduce)");

    const LINES = [
        "Commencing System Check",
        "Memory Unit: Green",
        "Initializing Tactics Log",
        "Loading Geographic Data",
        "Vitals: Green",
        "Remaining MP: 100%",
        "Black Box Temperature: Normal",
        "Black Box Internal Pressure: Normal",
        "Activating IFF",
        "Activating FCS",
        "Initializing Pod Connection",
        "Launching DBU Setup",
        "Activating Inertia Control System",
        "Activating Environmental Sensors",
        "Equipment Authentication: Complete",
        "Equipment Status: Green",
        "All Systems Green",
        "Combat Preparations Complete"
    ];
    const CHARACTER_TIME = 7;
    const LINE_PAUSE = 75;
    const DOT_TIME = 330;
    const TEAR_TIME = 70;
    const ASSET_TIMEOUT = 1500;

    let isBooting = false;

    const wait = (time) => new Promise((resolve) => setTimeout(resolve, time));
    const pick = (values) => values[Math.floor(Math.random() * values.length)];

    function loadAssets() {
        logo.src = logo.dataset.src;
        const page = document.createElement("link");
        page.rel = "prefetch";
        page.href = "/nier.html";
        document.head.append(page);
        return Promise.race([
            Promise.allSettled([document.fonts.load('16px "Rodin Pro"'), logo.decode()]),
            wait(ASSET_TIMEOUT)
        ]);
    }

    function typed(text, count) {
        if (count >= text.length) return text;
        return text.slice(0, count) + pick(text.replaceAll(" ", ""));
    }

    function playLines(isSkipped) {
        let start = 0;
        const schedule = LINES.map((text) => {
            const line = { text, start, element: null };
            start += text.length * CHARACTER_TIME + LINE_PAUSE;
            return line;
        });
        const end = start + 620;
        let nextTear = 500;

        return new Promise((resolve) => {
            let began;
            function frame(now) {
                began ??= now;
                const elapsed = now - began;
                if (isSkipped() || elapsed >= end) {
                    resolve();
                    return;
                }
                dots.textContent = ".".repeat(Math.floor(elapsed / DOT_TIME) % 4);
                for (const line of schedule) {
                    if (elapsed < line.start) break;
                    if (!line.element) {
                        line.element = document.createElement("li");
                        list.append(line.element);
                    }
                    const text = typed(line.text, Math.floor((elapsed - line.start) / CHARACTER_TIME));
                    if (line.element.textContent !== text) line.element.textContent = text;
                }
                if (elapsed > nextTear) {
                    nextTear = elapsed + 180 + Math.random() * 420;
                    const torn = pick([title, ...list.children]);
                    torn.classList.add("is-torn");
                    setTimeout(() => torn.classList.remove("is-torn"), TEAR_TIME);
                }
                if (elapsed >= start) list.lastElementChild.classList.add("is-waiting");
                requestAnimationFrame(frame);
            }
            requestAnimationFrame(frame);
        });
    }

    function reset() {
        isBooting = false;
        boot.hidden = true;
        boot.classList.remove("is-on");
        list.replaceChildren();
        dots.textContent = "";
        main.inert = false;
    }

    async function start() {
        if (isBooting) return;
        isBooting = true;
        let skipped = false;
        const skip = (event) => {
            if (event.metaKey || event.ctrlKey || event.altKey) return;
            event.preventDefault();
            skipped = true;
        };
        const controls = new AbortController();
        boot.hidden = false;
        main.inert = true;
        egg.blur();
        window.addEventListener("keydown", skip, { signal: controls.signal });
        boot.addEventListener("click", skip, { signal: controls.signal });

        await Promise.all([loadAssets(), wait(280)]);
        boot.classList.add("is-on");
        if (reducedMotion.matches) {
            list.append(...LINES.map((text) => Object.assign(document.createElement("li"), { textContent: text })));
            await wait(900);
        } else {
            if (!skipped) await wait(480);
            await playLines(() => skipped);
            boot.classList.remove("is-on");
            await wait(skipped ? 200 : 440);
        }
        controls.abort();
        sessionStorage.setItem("nierArrival", "1");
        location.assign("/nier.html");
    }

    function showReturn() {
        sessionStorage.removeItem("nierReturn");
        root.dataset.fromNier = "";
        setTimeout(() => delete root.dataset.fromNier, 640);
    }

    egg.addEventListener("click", start);
    window.addEventListener("pageswap", ({ activation, viewTransition }) => {
        const target = activation?.entry?.url;
        if (!viewTransition || !target || new URL(target).pathname !== "/nier.html") return;
        viewTransition.ready.catch(() => {});
        viewTransition.skipTransition();
    });
    window.addEventListener("pageshow", (event) => {
        if (event.persisted) reset();
        if (sessionStorage.getItem("nierReturn") === "1") showReturn();
    });
})();
