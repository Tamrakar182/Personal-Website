(() => {
    const root = document.documentElement;
    const link = document.getElementById("appsLink");
    const reducedMotion = window.matchMedia("(prefers-reduced-motion: reduce)");
    const styles = getComputedStyle(root);
    const START_RADIUS = 12;
    const READY_TIMEOUT = 700;
    const rims = [
        { color: "#ffca42", speed: 13 },
        { color: "#ff5c9d", speed: 10.5 }
    ];

    const pointsOf = (shape) =>
        [...styles.getPropertyValue(`--shape-${shape}`).matchAll(/([\d.]+)% ([\d.]+)%/g)].map(([, x, y]) => [x / 50 - 1, y / 50 - 1]);
    const spiky = pointsOf("softburst");
    const round = pointsOf("cookie9");

    let preview = null;
    let burst = null;

    function preparePreview() {
        if (preview || reducedMotion.matches) return;
        const frame = document.createElement("iframe");
        frame.className = "apps-preview";
        frame.src = `${link.getAttribute("href")}?preview`;
        frame.tabIndex = -1;
        frame.inert = true;
        frame.setAttribute("aria-hidden", "true");
        const ready = new Promise((resolve) => {
            frame.addEventListener("load", async () => {
                const { document: page } = frame.contentWindow;
                await Promise.allSettled([page.fonts.ready, ...[...page.images].map((image) => image.decode())]);
                resolve(typeof frame.contentWindow.playEntrance === "function");
            }, { once: true });
        });
        preview = { frame, ready };
        document.body.append(frame);
    }

    function dropPreview() {
        preview?.frame.remove();
        preview = null;
    }

    function origin() {
        const box = link.getBoundingClientRect();
        return { x: box.left + box.width / 2, y: box.top + box.height / 2 };
    }

    function coverRadius({ x, y }) {
        return Math.hypot(Math.max(x, innerWidth - x), Math.max(y, innerHeight - y)) / 0.78;
    }

    function outline({ x, y }, radius, roundness, turn) {
        const sin = Math.sin(turn) * radius;
        const cos = Math.cos(turn) * radius;
        return `polygon(${round.map(([rx, ry], index) => {
            const px = spiky[index][0] + (rx - spiky[index][0]) * roundness;
            const py = spiky[index][1] + (ry - spiky[index][1]) * roundness;
            return `${(x + px * cos - py * sin).toFixed(1)}px ${(y + px * sin + py * cos).toFixed(1)}px`;
        }).join(",")})`;
    }

    const settle = (seconds, speed) => 1 - Math.exp(-speed * seconds) * (1 + speed * seconds);

    function growth(center, duration, speed = 8.5) {
        const radius = coverRadius(center);
        const end = settle(duration / 1000, speed);
        return Array.from({ length: 41 }, (_, index) => {
            const seconds = ((index / 40) * duration) / 1000;
            const progress = Math.min(1, settle(seconds, speed) / end);
            return { clipPath: outline(center, START_RADIUS + (radius - START_RADIUS) * progress, Math.min(1, progress * 1.6), progress * 1.9) };
        });
    }

    function addLayer(color) {
        const layer = document.createElement("i");
        layer.className = "apps-burst";
        layer.style.background = color;
        layer.setAttribute("aria-hidden", "true");
        document.body.append(layer);
        return layer;
    }

    async function openBurst() {
        preparePreview();
        const { frame, ready } = preview;
        const isReady = await Promise.race([ready, new Promise((resolve) => setTimeout(resolve, READY_TIMEOUT, false))]);
        if (!isReady) return;
        const center = origin();
        const duration = 820;
        rims.forEach(({ color, speed }) => {
            const layer = addLayer(color);
            burst.push(layer);
            layer.animate(growth(center, duration, speed), { duration, fill: "both" });
        });
        document.body.append(...burst);
        frame.classList.add("is-open");
        const reveal = frame.animate(growth(center, duration), { duration, fill: "both" });
        await Promise.all([reveal.finished, frame.contentWindow.playEntrance(center)]);
        sessionStorage.setItem("appsArrived", "1");
    }

    async function closeBurst() {
        const kept = burst && preview?.frame.classList.contains("is-open") ? preview.frame : null;
        burst?.forEach((layer) => layer.remove());
        burst = null;
        if (reducedMotion.matches) {
            root.classList.remove("is-returning-from-apps");
            dropPreview();
            return;
        }
        const surface = kept ?? addLayer("var(--apps-cover)");
        root.classList.remove("is-returning-from-apps");
        surface.getAnimations().forEach((animation) => animation.cancel());
        const shrink = surface.animate(growth(origin(), 560).reverse(), {
            duration: 460,
            easing: "cubic-bezier(0.2, 0, 0.3, 1)",
            fill: "both"
        });
        await shrink.finished;
        if (kept) dropPreview();
        else surface.remove();
        preparePreview();
    }

    async function open(event) {
        const opensElsewhere = event.metaKey || event.ctrlKey || event.shiftKey || event.altKey;
        if (opensElsewhere || reducedMotion.matches) return;
        event.preventDefault();
        if (burst) return;
        burst = [];
        await openBurst();
        location.assign(link.href);
    }

    link.addEventListener("pointerenter", preparePreview);
    link.addEventListener("focus", preparePreview);
    link.addEventListener("click", open);

    window.addEventListener("pageswap", (event) => {
        const target = event.activation?.entry?.url;
        if (!event.viewTransition || !target || !new URL(target).pathname.startsWith("/apps/")) return;
        event.viewTransition.ready.catch(() => {});
        event.viewTransition.skipTransition();
    });

    window.addEventListener("pageshow", () => {
        const returning = sessionStorage.getItem("appsReturn") === "1";
        sessionStorage.removeItem("appsReturn");
        if (returning || burst) closeBurst();
    });

    window.addEventListener("load", () => {
        const whenIdle = window.requestIdleCallback ?? ((callback) => setTimeout(callback, 300));
        whenIdle(preparePreview);
    });
})();
