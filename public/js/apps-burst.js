(() => {
    const root = document.documentElement;
    const reducedMotion = window.matchMedia("(prefers-reduced-motion: reduce)");
    const isTouch = window.matchMedia("(pointer: coarse)").matches;
    const styles = getComputedStyle(root);
    const START_RADIUS = 12;
    const READY_TIMEOUT = 700;
    const SLOWEST_RIM = 10.5;
    const RIM_SPEED_STEP = 2.5;
    const PAGE_SPEED = 8.5;
    const RETURN_EASING = "cubic-bezier(0.15, 0.3, 0.6, 0.9)";
    const RETURN_HEAD_START = isTouch ? 270 : 130;
    const SHAPE_RADIUS = 200;
    const PAGE_FADE = { delay: 170, duration: 170, easing: "linear", fill: "both" };
    const RETURN_FADE = { duration: 130, easing: "linear", fill: "both" };

    const pointsOf = (shape) =>
        [...styles.getPropertyValue(`--shape-${shape}`).matchAll(/([\d.]+)% ([\d.]+)%/g)].map(([, x, y]) => [x / 50 - 1, y / 50 - 1]);
    const round = pointsOf("cookie9");

    const quarterTurns = (corner) => [0, 1, 2, 3].flatMap((turns) => corner.map(([x, y]) => [[x, y], [-y, x], [-x, -y], [y, -x]][turns]));
    const plus = quarterTurns([[-0.21, -1], [0.21, -1], [0.21, -0.21]]);
    const hash = quarterTurns([[-0.7, -1], [-0.14, -1], [-0.14, -0.7], [0.14, -0.7], [0.14, -1], [0.7, -1], [0.7, -0.7]]);
    const cross = plus.map(([x, y]) => [(x - y) * Math.SQRT1_2, (x + y) * Math.SQRT1_2]);
    const symbolMorphs = Object.fromEntries(Object.entries({ plus, hash, cross }).map(([name, from]) => [name, {
        from,
        to: from.map(([x, y]) => [x / Math.hypot(x, y), y / Math.hypot(x, y)]),
        roundnessAt: (progress) => Math.min(1, Math.max(0, progress - 0.5) * 2.2)
    }]));

    const morphOf = (symbol) => symbolMorphs[symbol] ?? { from: pointsOf(symbol), to: round, roundnessAt: (progress) => Math.min(1, Math.max(0, progress - 0.2) * 1.5) };

    function coverRadius({ x, y }) {
        return Math.hypot(Math.max(x, innerWidth - x), Math.max(y, innerHeight - y)) / 0.78;
    }

    function outline({ x, y }, { from, to }, radius, roundness, turn) {
        const sin = Math.sin(turn) * radius;
        const cos = Math.cos(turn) * radius;
        return `polygon(${to.map(([rx, ry], index) => {
            const px = from[index][0] + (rx - from[index][0]) * roundness;
            const py = from[index][1] + (ry - from[index][1]) * roundness;
            return `${(x + px * cos - py * sin).toFixed(1)}px ${(y + px * sin + py * cos).toFixed(1)}px`;
        }).join(",")})`;
    }

    const settle = (seconds, speed) => 1 - Math.exp(-speed * seconds) * (1 + speed * seconds);

    function growth(center, duration, speed, morph) {
        const radius = coverRadius(center);
        const end = settle(duration / 1000, speed);
        return Array.from({ length: 41 }, (_, index) => {
            const seconds = ((index / 40) * duration) / 1000;
            const progress = Math.min(1, settle(seconds, speed) / end);
            return { clipPath: outline(center, morph, START_RADIUS + (radius - START_RADIUS) * progress, morph.roundnessAt(progress), progress * 1.9) };
        });
    }

    function innerRadius(points) {
        return Math.min(...points.map(([x, y], index) => {
            const [nextX, nextY] = points[(index + 1) % points.length];
            const along = Math.min(1, Math.max(0, (x * (x - nextX) + y * (y - nextY)) / ((nextX - x) ** 2 + (nextY - y) ** 2)));
            return Math.hypot(x + (nextX - x) * along, y + (nextY - y) * along);
        }));
    }

    function scaling(center, duration, speed, { from }) {
        const corner = Math.hypot(Math.max(center.x, innerWidth - center.x), Math.max(center.y, innerHeight - center.y));
        const radius = (corner / innerRadius(from)) * 1.04;
        const end = settle(duration / 1000, speed);
        return Array.from({ length: 41 }, (_, index) => {
            const progress = Math.min(1, settle(((index / 40) * duration) / 1000, speed) / end);
            const scale = (START_RADIUS + (radius - START_RADIUS) * progress) / SHAPE_RADIUS;
            return { transform: `rotate(${(progress * 1.9).toFixed(3)}rad) scale(${scale.toFixed(4)})` };
        });
    }

    function addShape(color, { x, y }, { from }) {
        const shape = addLayer(color);
        shape.classList.add("is-shape");
        Object.assign(shape.style, {
            left: `${x - SHAPE_RADIUS}px`,
            top: `${y - SHAPE_RADIUS}px`,
            width: `${SHAPE_RADIUS * 2}px`,
            height: `${SHAPE_RADIUS * 2}px`,
            clipPath: `polygon(${from.map(([px, py]) => `${((px + 1) * 50).toFixed(2)}% ${((py + 1) * 50).toFixed(2)}%`).join(",")})`
        });
        return shape;
    }

    function addLayer(color) {
        const layer = document.createElement("i");
        layer.className = "apps-burst";
        layer.style.background = color;
        layer.setAttribute("aria-hidden", "true");
        document.body.append(layer);
        return layer;
    }

    function glyphSticker({ width, height, fill, path }) {
        const namespace = "http://www.w3.org/2000/svg";
        const sticker = document.createElementNS(namespace, "svg");
        const shape = document.createElementNS(namespace, "path");
        sticker.setAttribute("viewBox", `0 0 ${width} ${height}`);
        sticker.style.aspectRatio = `${width} / ${height}`;
        shape.setAttribute("d", path);
        shape.setAttribute("fill", fill);
        shape.setAttribute("fill-rule", "evenodd");
        sticker.append(shape);
        return sticker;
    }

    function shapeSticker({ shape, fill }) {
        const sticker = document.createElement("i");
        sticker.style.aspectRatio = "1";
        sticker.style.background = fill;
        sticker.style.clipPath = `var(--shape-${shape})`;
        return sticker;
    }

    function imageSticker({ source, shape }) {
        const sticker = document.createElement("i");
        const image = new Image();
        sticker.className = "is-large";
        if (shape) image.style.clipPath = `var(--shape-${shape})`;
        image.alt = "";
        image.src = source;
        image.decode().catch(() => {});
        sticker.append(image);
        return sticker;
    }

    function buildStickers({ glyphs, images }) {
        const sheet = document.createElement("div");
        sheet.className = "burst-stickers";
        sheet.setAttribute("aria-hidden", "true");
        const stickers = glyphs.map((glyph) => (glyph.shape ? shapeSticker(glyph) : glyphSticker(glyph)));
        const spacing = Math.floor(glyphs.length / images.length) + 1;
        images.forEach((image, index) => stickers.splice(index * spacing, 0, imageSticker(image)));
        sheet.append(...stickers);
        return sheet;
    }

    function flight(center, index, count, duration, slowest = 2.4) {
        const angle = (index / count) * Math.PI * 2 - 0.5;
        const distance = coverRadius(center) * 1.1;
        const speed = slowest + (index % 3) * 0.9;
        const spin = index % 2 ? 150 : -150;
        const end = settle(duration / 1000, speed);
        return Array.from({ length: 25 }, (_, step) => {
            const progress = settle(((step / 24) * duration) / 1000, speed) / end;
            const x = center.x + Math.cos(angle) * distance * progress;
            const y = center.y + Math.sin(angle) * distance * progress;
            return { transform: `translate(${x.toFixed(1)}px, ${y.toFixed(1)}px) translate(-50%, -50%) rotate(${(spin * (progress - 0.35)).toFixed(1)}deg) scale(${Math.min(1, 0.05 + progress * 7).toFixed(3)})` };
        });
    }

    async function pageSnapshot() {
        await new Promise((resolve) => requestAnimationFrame(() => requestAnimationFrame(resolve)));
        const transition = window.returnTransition;
        return transition?.ready.then(() => transition, () => null) ?? null;
    }

    function attachBurst(link) {
        const name = link.dataset.burst;
        const kit = window.burstKits[name];
        const pageMorph = morphOf(kit.pageSymbol);
        const colors = link.dataset.rims.split(" ");
        const rims = colors.map((color, index) => ({ color, morph: morphOf(kit.symbols[index]), speed: SLOWEST_RIM + (colors.length - 1 - index) * RIM_SPEED_STEP }));
        const shapes = [...rims, { color: `var(--${name}-cover)`, morph: pageMorph, speed: PAGE_SPEED }];
        let preview = null;
        let burst = null;
        let stickers = null;

        function preparePreview() {
            if (preview || reducedMotion.matches) return;
            const frame = document.createElement("iframe");
            frame.className = isTouch ? "apps-preview is-faded" : "apps-preview";
            frame.src = `${link.getAttribute("href")}?preview`;
            frame.tabIndex = -1;
            frame.inert = true;
            frame.setAttribute("aria-hidden", "true");
            const ready = new Promise((resolve) => {
                frame.addEventListener("load", async () => {
                    const { document: page } = frame.contentWindow;
                    await Promise.allSettled([page.fonts.ready, ...[...page.images].filter((image) => image.loading !== "lazy").map((image) => image.decode())]);
                    resolve(typeof frame.contentWindow.playEntrance === "function");
                }, { once: true });
            });
            preview = { frame, ready };
            stickers ??= buildStickers(kit);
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

        function throwStickers(center, duration) {
            document.body.append(stickers);
            [...stickers.children].forEach((sticker, index, all) => {
                sticker.animate(flight(center, index, all.length, duration), { duration, fill: "both" });
            });
        }

        async function openBurst() {
            preparePreview();
            const { frame, ready } = preview;
            const isReady = await Promise.race([ready, new Promise((resolve) => setTimeout(resolve, READY_TIMEOUT, false))]);
            if (!isReady) return;
            const center = origin();
            const duration = 820;
            if (isTouch) {
                burst.push(...shapes.map(({ color, morph }) => addShape(color, center, morph)));
                burst.forEach((shape, index) => shape.animate(scaling(center, duration, shapes[index].speed, shapes[index].morph), { duration, fill: "both" }));
                throwStickers(center, duration);
                frame.classList.add("is-open");
                const fade = frame.animate({ opacity: [0, 1] }, PAGE_FADE);
                await new Promise((resolve) => setTimeout(resolve, PAGE_FADE.delay / 2));
                await Promise.all([fade.finished, frame.contentWindow.playEntrance(center)]);
                sessionStorage.setItem(`${name}Arrived`, "1");
                return;
            }
            rims.forEach(({ color, speed, morph }) => {
                const layer = addLayer(color);
                burst.push(layer);
                layer.animate(growth(center, duration, speed, morph), { duration, fill: "both" });
            });
            document.body.append(...burst);
            frame.classList.add("is-open");
            throwStickers(center, duration);
            const reveal = frame.animate(growth(center, duration, PAGE_SPEED, pageMorph), { duration, fill: "both" });
            await Promise.all([reveal.finished, frame.contentWindow.playEntrance(center)]);
            sessionStorage.setItem(`${name}Arrived`, "1");
        }

        async function closeBurst() {
            const kept = burst && preview?.frame.classList.contains("is-open") ? preview.frame : null;
            burst?.forEach((layer) => layer.remove());
            burst = null;
            stickers?.remove();
            if (reducedMotion.matches) {
                delete root.dataset.returningFrom;
                dropPreview();
                return;
            }
            const snapshot = await pageSnapshot();
            if (snapshot && kept) dropPreview();
            if (isTouch) {
                delete root.dataset.returningFrom;
                await shrinkShapes(snapshot, kept);
                if (kept) dropPreview();
                preparePreview();
                return;
            }
            const surface = snapshot ? null : kept ?? addLayer(`var(--${name}-cover)`);
            delete root.dataset.returningFrom;
            surface?.getAnimations().forEach((animation) => animation.cancel());
            await pullBack(surface, snapshot);
            surface?.remove();
            if (kept) preview = null;
            preparePreview();
        }

        async function shrinkShapes(snapshot, page) {
            const center = origin();
            const duration = 720;
            const timing = { duration, easing: RETURN_EASING, fill: "both" };
            const trail = shapes.map(({ color, morph }) => addShape(color, center, morph));
            const animations = trail.map((shape, index) => shape.animate(scaling(center, duration, shapes[index].speed, shapes[index].morph).reverse(), timing));
            stickers ??= buildStickers(kit);
            document.body.append(stickers);
            [...stickers.children].forEach((sticker, index, all) => {
                animations.push(sticker.animate(flight(center, index, all.length, duration, 9.5).reverse(), timing));
            });
            if (snapshot) {
                root.animate({ opacity: [1, 0] }, { ...RETURN_FADE, pseudoElement: "::view-transition-old(root)" })
                    .finished.then(() => snapshot.skipTransition(), () => {});
            } else if (page) page.animate({ opacity: [1, 0] }, RETURN_FADE);
            await Promise.allSettled(animations.map((animation) => animation.finished));
            trail.forEach((shape) => shape.remove());
            stickers.remove();
        }

        async function pullBack(surface, snapshot) {
            const center = origin();
            const duration = 720;
            const shape = (speed, morph) => growth(center, duration, speed, morph).reverse();
            const timing = { duration, easing: RETURN_EASING, fill: "both" };
            const trail = rims.map(({ color }) => addLayer(color));
            if (surface && surface !== preview?.frame) document.body.append(surface);
            const animations = trail.map((layer, index) => layer.animate(shape(rims[index].speed, rims[index].morph), timing));
            const pageShape = shape(PAGE_SPEED, pageMorph);
            if (snapshot) animations.push(root.animate(pageShape, { ...timing, pseudoElement: "::view-transition-old(root)" }));
            else animations.push(surface.animate(pageShape, timing));
            stickers ??= buildStickers(kit);
            document.body.append(stickers);
            [...stickers.children].forEach((sticker, index, all) => {
                animations.push(sticker.animate(flight(center, index, all.length, duration, snapshot ? 9.5 : undefined).reverse(), timing));
            });
            animations.forEach((animation) => {
                animation.currentTime = RETURN_HEAD_START;
            });
            await Promise.allSettled(animations.map((animation) => animation.finished));
            snapshot?.skipTransition();
            trail.forEach((layer) => layer.remove());
            stickers.remove();
        }

        async function open(event) {
            const opensElsewhere = event.metaKey || event.ctrlKey || event.shiftKey || event.altKey;
            if (opensElsewhere || reducedMotion.matches) return;
            event.preventDefault();
            if (burst) return;
            burst = [];
            try {
                await openBurst();
            } finally {
                location.assign(link.href);
            }
        }

        link.addEventListener("pointerenter", preparePreview);
        link.addEventListener("focus", preparePreview);
        link.addEventListener("click", open);

        window.addEventListener("pageswap", (event) => {
            const target = event.activation?.entry?.url;
            if (!event.viewTransition || !target || !new URL(target).pathname.startsWith(link.pathname)) return;
            event.viewTransition.ready.catch(() => {});
            event.viewTransition.skipTransition();
        });

        window.addEventListener("pageshow", ({ persisted }) => {
            const returning = sessionStorage.getItem(`${name}Return`) === "1";
            sessionStorage.removeItem(`${name}Return`);
            if (burst && !persisted) {
                delete root.dataset.returningFrom;
                return;
            }
            if (returning || burst) closeBurst();
        });

        return preparePreview;
    }

    const preparations = [...document.querySelectorAll("[data-burst]")].map(attachBurst);

    window.addEventListener("load", () => {
        const whenIdle = window.requestIdleCallback ?? ((callback) => setTimeout(callback, 300));
        preparations.forEach((prepare) => whenIdle(prepare));
    });
})();
