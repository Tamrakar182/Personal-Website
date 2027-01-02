(() => {
    const root = document.documentElement;
    const sections = window.nierSections;
    const names = Object.keys(sections);
    const element = (id) => document.getElementById(id);
    const tabs = element("tabs");
    const stage = element("stage");
    const records = element("records");
    const reducedMotion = window.matchMedia("(prefers-reduced-motion: reduce)");

    const ICONS = {
        about: "M12 3l9 9-9 9-9-9zM12 8l-4 4 4 4 4-4z",
        experience: "M12 2l3.5 3.5L12 9 8.5 5.500zM6 7.500l3.500 3.500L6 14.500 2.500 11zM18 7.500l3.500 3.500-3.500 3.500-3.500-3.500zM12 11l3.500 5.500L12 22l-3.500-5.500z",
        projects: "M12 2l3 3-3 3-3-3zM12 8l5 4-5 4-5-4zM12 10.500L10 12l2 1.500 2-1.500zM7 17l5 5 5-5h-3l-2 2-2-2z",
        skills: "M12 2l4 5h-2.500v15h-3V7H8zM3 12c1-3 3-4.500 6-5v3c-2 .5-3.500 1.500-4 3.500zM21 12c-1-3-3-4.500-6-5v3c2 .5 3.500 1.500 4 3.500z",
        community: "M10.500 3h3v18h-3zM8.500 5v9L3 9.500zM15.500 5v9L21 9.500zM8.500 16v4L5.500 18zM15.500 16v4l3-2z",
        contact: "M3 5l9 8 9-8v6l-9 8-9-8zM12 4l3 3-3 3-3-3z",
        system: "M12 2l2.500 2.500L12 7 9.500 4.500zM7 5.500l2 2.300a6 6 0 1 0 6 0l2-2.300a9 9 0 1 1-10 0z"
    };

    let section = names[0];
    let record = 0;
    let level = "tabs";

    function button(className, label) {
        const node = document.createElement("button");
        node.type = "button";
        node.className = className;
        const text = document.createElement("span");
        text.textContent = label;
        node.append(text);
        return node;
    }

    function buildTabs() {
        names.forEach((name) => {
            const tab = button("tab", sections[name].title);
            tab.setAttribute("role", "tab");
            tab.setAttribute("aria-controls", "stage");
            tab.setAttribute("aria-label", sections[name].title);
            tab.insertAdjacentHTML("afterbegin", `<svg viewBox="0 0 24 24" aria-hidden="true"><path fill-rule="evenodd" d="${ICONS[name]}" /></svg>`);
            tab.addEventListener("click", () => {
                openSection(name);
                setLevel("tabs");
            });
            tabs.append(tab);
        });
        document.querySelector(".slots").append(...Array.from({ length: 11 }, () => document.createElement("span")));
    }

    function restart(node, className) {
        node.classList.remove(className);
        void node.offsetWidth;
        node.classList.add(className);
    }

    function openSection(name) {
        section = name;
        record = 0;
        element("title").textContent = sections[name].title;
        element("title").dataset.text = sections[name].title;
        [...tabs.children].forEach((tab, index) => {
            const isSelected = names[index] === name;
            tab.setAttribute("aria-selected", String(isSelected));
            tab.tabIndex = isSelected ? 0 : -1;
        });
        records.replaceChildren(...sections[name].items.map((item, index) => {
            const row = document.createElement("li");
            row.style.setProperty("--order", index);
            const choice = button("item", item.name);
            choice.addEventListener("click", () => {
                openRecord(index);
                setLevel("records");
                if (matchMedia("(max-width: 680px)").matches) {
                    document.querySelector(".info").scrollIntoView({ block: "nearest", behavior: reducedMotion.matches ? "auto" : "smooth" });
                }
            });
            row.append(choice);
            return row;
        }));
        restart(stage, "is-opening");
        openRecord(0);
    }

    function openRecord(index) {
        const items = sections[section].items;
        record = Math.max(0, Math.min(index, items.length - 1));
        const item = items[record];
        [...records.children].forEach((row, position) => {
            row.firstChild.setAttribute("aria-current", String(position === record));
        });
        const values = {
            infoName: item.name,
            infoRole: item.role,
            infoArea: item.area,
            infoStack: item.stack,
            infoCopy: item.copy,
            statusName: item.name,
            statusMeta: item.meta,
            statusExp: item.exp,
            statusFocus: `${item.focus}/100`,
            statusMobile: item.mobile,
            statusBackend: item.backend,
            statusCommunity: item.community
        };
        Object.entries(values).forEach(([id, value]) => {
            element(id).textContent = value;
        });
        element("statusMeter").style.scale = `${item.focus / 100} 1`;
        const link = element("infoLink");
        link.hidden = !item.url;
        if (item.url) {
            link.href = item.url;
            link.textContent = `Open ${item.name}`;
        }
    }

    function setLevel(next) {
        level = next;
        document.body.dataset.level = next;
        element("help").textContent = next === "tabs" ? "Select a section." : sections[section].help;
        const target = next === "tabs" ? tabs.children[names.indexOf(section)] : records.children[record].firstChild;
        target.focus({ preventScroll: matchMedia("(pointer: coarse)").matches });
    }

    function moveTab(step) {
        openSection(names[(names.indexOf(section) + step + names.length) % names.length]);
        setLevel("tabs");
    }

    function moveRecord(step) {
        if (record + step < 0) {
            setLevel("tabs");
            return;
        }
        openRecord(record + step);
        setLevel("records");
    }

    function mosaic(isCovering) {
        if (reducedMotion.matches) return Promise.resolve();
        const canvas = document.createElement("canvas");
        canvas.className = "mosaic";
        const cell = Math.max(28, Math.round(window.innerWidth / 36));
        const columns = Math.ceil(window.innerWidth / cell);
        const rows = Math.ceil(window.innerHeight / cell);
        canvas.width = columns;
        canvas.height = rows;
        canvas.style.width = `${columns * cell}px`;
        canvas.style.height = `${rows * cell}px`;
        const context = canvas.getContext("2d");
        const cells = Array.from({ length: columns * rows }, (_, index) => ({
            x: index % columns,
            y: Math.floor(index / columns),
            at: Math.random() * 0.55 + (index % columns) / columns * 0.3
        }));
        if (!isCovering) context.fillRect(0, 0, columns, rows);
        document.body.append(canvas);
        const duration = isCovering ? 420 : 640;
        return new Promise((resolve) => {
            let began;
            function frame(now) {
                began ??= now;
                const progress = (now - began) / duration;
                cells.forEach(({ x, y, at }) => {
                    context.clearRect(x, y, 1, 1);
                    const age = (progress - at) / 0.15;
                    const darkness = Math.min(1, Math.max(0, isCovering ? age : 1 - age));
                    if (!darkness) return;
                    context.fillStyle = `rgb(0 0 0 / ${Math.ceil(darkness * 3) / 3})`;
                    context.fillRect(x, y, 1, 1);
                });
                if (progress < 1) {
                    requestAnimationFrame(frame);
                    return;
                }
                if (!isCovering) canvas.remove();
                resolve();
            }
            requestAnimationFrame(frame);
        });
    }

    let isLeaving = false;

    async function leave() {
        if (isLeaving) return;
        isLeaving = true;
        await mosaic(true);
        sessionStorage.setItem("nierReturn", "1");
        location.assign("/");
    }

    function goBack() {
        if (level === "records") setLevel("tabs");
        else leave();
    }

    const KEYS = {
        tabs: {
            ArrowLeft: () => moveTab(-1),
            ArrowRight: () => moveTab(1),
            ArrowDown: () => setLevel("records"),
            Enter: () => setLevel("records")
        },
        records: {
            ArrowUp: () => moveRecord(-1),
            ArrowDown: () => moveRecord(1),
            ArrowLeft: () => moveTab(-1),
            ArrowRight: () => moveTab(1),
            Enter: () => {
                if (sections[section].items[record].url) element("infoLink").click();
            }
        }
    };
    const LETTERS = { w: "ArrowUp", a: "ArrowLeft", s: "ArrowDown", d: "ArrowRight" };

    window.addEventListener("keydown", (event) => {
        if (event.metaKey || event.ctrlKey || event.altKey) return;
        if (event.key === "Escape") {
            event.preventDefault();
            goBack();
            return;
        }
        if (event.key === "Enter" && event.target.closest("a")) return;
        const action = KEYS[level][LETTERS[event.key.toLowerCase()] ?? event.key];
        if (!action) return;
        event.preventDefault();
        action();
    });

    element("back").addEventListener("click", (event) => {
        if (event.metaKey || event.ctrlKey || event.shiftKey) return;
        event.preventDefault();
        leave();
    });

    window.addEventListener("pageshow", (event) => {
        if (!event.persisted) return;
        isLeaving = false;
        document.querySelectorAll(".mosaic").forEach((canvas) => canvas.remove());
    });

    buildTabs();
    openSection(section);
    setLevel("tabs");

    if ("arriving" in root.dataset) {
        sessionStorage.removeItem("nierArrival");
        document.fonts.load('16px "Rodin Pro"').catch(() => {}).then(() => {
            const opening = mosaic(false);
            delete root.dataset.arriving;
            restart(stage, "is-opening");
            return opening;
        });
    }
})();
