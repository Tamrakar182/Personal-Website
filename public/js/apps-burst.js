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
    const RETURN_HEAD_START = 130;
    const TOUCH_RETURN_HEAD_START = 270;
    const OPEN_TIME = 820;
    const RETURN_TIME = 720;
    const SHAPE_RADIUS = 130;
    const SHAPE_PIXELS = 768;
    const STICKER_PIXELS = 224;
    const LARGE_STICKER_PIXELS = 352;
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

    function scaling({ x, y }, duration, speed, { from }) {
        const corner = Math.hypot(Math.max(x, innerWidth - x), Math.max(y, innerHeight - y));
        const radius = (corner / innerRadius(from)) * 1.04;
        const end = settle(duration / 1000, speed);
        return Array.from({ length: 41 }, (_, index) => {
            const progress = Math.min(1, settle(((index / 40) * duration) / 1000, speed) / end);
            const scale = (START_RADIUS + (radius - START_RADIUS) * progress) / SHAPE_RADIUS;
            return { transform: `translate(${(x - SHAPE_RADIUS).toFixed(1)}px, ${(y - SHAPE_RADIUS).toFixed(1)}px) rotate(${(progress * 1.9).toFixed(3)}rad) scale(${scale.toFixed(4)})` };
        });
    }

    function drawShape(shape, color, { from }) {
        const fill = color.startsWith("--") ? styles.getPropertyValue(color).trim() : color;
        if (shape.dataset.fill === fill) return;
        shape.dataset.fill = fill;
        const context = shape.getContext("2d");
        const radius = SHAPE_PIXELS / 2;
        context.clearRect(0, 0, SHAPE_PIXELS, SHAPE_PIXELS);
        context.fillStyle = fill;
        context.beginPath();
        from.forEach(([x, y]) => context.lineTo((x + 1) * radius, (y + 1) * radius));
        context.fill();
    }

    function addShape(color, morph) {
        const shape = document.createElement("canvas");
        shape.className = "apps-burst is-shape is-parked";
        shape.setAttribute("aria-hidden", "true");
        shape.width = shape.height = SHAPE_PIXELS;
        shape.style.width = shape.style.height = `${SHAPE_RADIUS * 2}px`;
        drawShape(shape, color, morph);
        document.body.append(shape);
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
        const sticker = new Image();
        sticker.className = "is-large";
        if (shape) sticker.style.clipPath = `var(--shape-${shape})`;
        sticker.alt = "";
        sticker.src = source;
        return sticker;
    }

    function traceShape(context, points, width, height) {
        context.beginPath();
        points.forEach(([x, y]) => context.lineTo(((x + 1) * width) / 2, ((y + 1) * height) / 2));
        context.closePath();
    }

    function glyphBitmap({ shape, width = 1, height = 1, fill, path }) {
        const bitmap = document.createElement("canvas");
        bitmap.height = STICKER_PIXELS;
        bitmap.width = Math.round((STICKER_PIXELS * width) / height);
        const context = bitmap.getContext("2d");
        context.fillStyle = fill;
        if (shape) {
            traceShape(context, pointsOf(shape), bitmap.width, bitmap.height);
            context.fill();
            return bitmap;
        }
        const outlinePath = new Path2D(path);
        context.scale(bitmap.width / width, bitmap.height / height);
        context.strokeStyle = "#1e1e1e";
        context.lineWidth = 6;
        context.lineJoin = "round";
        context.fill(outlinePath, "evenodd");
        context.stroke(outlinePath);
        return bitmap;
    }

    function imageBitmap({ source, shape }) {
        const bitmap = document.createElement("canvas");
        const image = new Image();
        bitmap.className = "is-large";
        bitmap.width = bitmap.height = LARGE_STICKER_PIXELS;
        image.src = source;
        image.decode().then(() => {
            bitmap.width = Math.round((LARGE_STICKER_PIXELS * image.naturalWidth) / image.naturalHeight);
            const context = bitmap.getContext("2d");
            if (shape) {
                traceShape(context, pointsOf(shape), bitmap.width, bitmap.height);
                context.clip();
            }
            context.drawImage(image, 0, 0, bitmap.width, bitmap.height);
        }, () => {});
        return bitmap;
    }

    function buildStickers({ glyphs, images }) {
        const sheet = document.createElement("div");
        sheet.className = "burst-stickers";
        sheet.setAttribute("aria-hidden", "true");
        const drawGlyph = isTouch ? glyphBitmap : (glyph) => (glyph.shape ? shapeSticker(glyph) : glyphSticker(glyph));
        const stickers = glyphs.map(drawGlyph);
        const spacing = Math.floor(glyphs.length / images.length) + 1;
        images.forEach((image, index) => stickers.splice(index * spacing, 0, isTouch ? imageBitmap(image) : imageSticker(image)));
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

    const opensElsewhere = (event) => event.metaKey || event.ctrlKey || event.shiftKey || event.altKey;

    function originOf(link) {
        const box = link.getBoundingClientRect();
        return { x: box.left + box.width / 2, y: box.top + box.height / 2 };
    }

    function skipTransitionsTo(link) {
        window.addEventListener("pageswap", (event) => {
            const target = event.activation?.entry?.url;
            if (!event.viewTransition || !target || !new URL(target).pathname.startsWith(link.pathname)) return;
            event.viewTransition.ready.catch(() => {});
            event.viewTransition.skipTransition();
        });
    }

    function loadPreview(link) {
        const frame = document.createElement("iframe");
        frame.className = "apps-preview";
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
        return { frame, ready };
    }

    function attachTouchBurst(link) {
        const name = link.dataset.burst;
        const kit = window.burstKits[name];
        const colors = link.dataset.rims.split(" ");
        const shapes = [
            ...colors.map((color, index) => ({ color, morph: morphOf(kit.symbols[index]), speed: SLOWEST_RIM + (colors.length - 1 - index) * RIM_SPEED_STEP })),
            { color: `--${name}-cover`, morph: morphOf(kit.pageSymbol), speed: PAGE_SPEED }
        ];
        const homeTitle = document.title;
        let layers = null;
        let stickers = null;
        let preview = null;
        let isLoaded = false;
        let isStarting = false;
        let isOpen = false;
        let shouldOpen = false;
        let isMoving = false;

        function prepareLayers() {
            if (layers) return;
            layers = shapes.map(({ color, morph }) => addShape(color, morph));
            stickers = buildStickers(kit);
            stickers.classList.add("is-parked");
            document.body.append(stickers);
        }

        function followLink(event) {
            const target = event.target.closest("a[href]");
            if (!target || target.target === "_blank" || opensElsewhere(event)) return;
            const { ownerDocument: page } = target;
            if (target.hash && target.pathname === page.location.pathname) return;
            event.preventDefault();
            event.stopPropagation();
            if (target.pathname === "/" && target.origin === location.origin) history.back();
            else location.assign(target.href);
        }

        function prepare() {
            if (reducedMotion.matches) return Promise.resolve();
            prepareLayers();
            if (!preview) {
                preview = loadPreview(link);
                preview.frame.classList.add("is-kept");
                preview.ready.then((loaded) => {
                    isLoaded = loaded;
                    if (loaded) preview.frame.contentDocument.addEventListener("click", followLink, true);
                });
                document.body.append(preview.frame);
            }
            return preview.ready;
        }

        function parkLayers() {
            [...layers, ...stickers.children].forEach((layer) => layer.getAnimations().forEach((animation) => animation.cancel()));
            [...layers, stickers].forEach((layer) => layer.classList.add("is-parked"));
        }

        function playLayers(duration, slowest, direct) {
            parkLayers();
            layers.forEach((layer, index) => drawShape(layer, shapes[index].color, shapes[index].morph));
            const center = originOf(link);
            const animations = [
                ...layers.map((layer, index) => layer.animate(direct(scaling(center, duration, shapes[index].speed, shapes[index].morph)), { duration, fill: "both" })),
                ...[...stickers.children].map((sticker, index, all) => sticker.animate(direct(flight(center, index, all.length, duration, slowest)), { duration, fill: "both" }))
            ];
            [...layers, stickers].forEach((layer) => layer.classList.remove("is-parked"));
            return animations;
        }

        function setCurrentPage(showsPage) {
            const { frame } = preview;
            root.classList.toggle("has-open-page", showsPage);
            document.querySelector("main").inert = showsPage;
            frame.inert = !showsPage;
            frame.tabIndex = showsPage ? 0 : -1;
            frame.setAttribute("aria-hidden", String(!showsPage));
            document.title = showsPage ? frame.contentDocument.title : homeTitle;
            if (showsPage) frame.focus({ preventScroll: true });
            else link.focus({ preventScroll: true });
        }

        async function openPage() {
            const { frame } = preview;
            const animations = playLayers(OPEN_TIME, undefined, (frames) => frames);
            const fade = frame.animate({ opacity: [0.001, 1] }, PAGE_FADE);
            await new Promise((resolve) => setTimeout(resolve, PAGE_FADE.delay / 2));
            frame.contentWindow.playEntrance(originOf(link));
            await fade.finished;
            frame.classList.add("is-open");
            fade.cancel();
            setCurrentPage(true);
            Promise.all(animations.map((animation) => animation.finished)).then(parkLayers, () => {});
        }

        async function shrinkLayers() {
            const animations = playLayers(RETURN_TIME, 9.5, (frames) => frames.reverse());
            animations.forEach((animation) => {
                animation.effect.updateTiming({ easing: RETURN_EASING });
                animation.currentTime = TOUCH_RETURN_HEAD_START;
            });
            await Promise.allSettled(animations.map((animation) => animation.finished));
            parkLayers();
        }

        async function closePage() {
            const { frame } = preview;
            setCurrentPage(false);
            const fade = frame.animate({ opacity: [1, 0.001] }, RETURN_FADE);
            await shrinkLayers();
            frame.classList.remove("is-open");
            fade.cancel();
            frame.contentWindow.resetEntrance();
        }

        async function move() {
            if (isMoving) return;
            isMoving = true;
            while (isOpen !== shouldOpen) {
                isOpen = shouldOpen;
                await (isOpen ? openPage() : closePage());
            }
            isMoving = false;
        }

        async function open(event) {
            if (opensElsewhere(event) || reducedMotion.matches) return;
            event.preventDefault();
            if (isStarting || shouldOpen) return;
            isStarting = true;
            const isReady = await Promise.race([prepare(), new Promise((resolve) => setTimeout(resolve, READY_TIMEOUT, false))]);
            isStarting = false;
            if (!isReady) {
                location.assign(link.href);
                return;
            }
            history.pushState(null, "", link.href);
            shouldOpen = true;
            move();
        }

        link.addEventListener("click", open);
        skipTransitionsTo(link);

        window.addEventListener("popstate", () => {
            const isHere = location.pathname === link.pathname;
            if (isHere && !isLoaded) {
                location.reload();
                return;
            }
            shouldOpen = isHere;
            move();
        });

        window.addEventListener("pageshow", () => {
            const isReturning = sessionStorage.getItem(`${name}Return`) === "1";
            sessionStorage.removeItem(`${name}Return`);
            if (!isReturning || isOpen) return;
            if (!reducedMotion.matches) {
                prepareLayers();
                shrinkLayers();
            }
            delete root.dataset.returningFrom;
        });

        return prepare;
    }

    function attachBurst(link) {
        const name = link.dataset.burst;
        const kit = window.burstKits[name];
        const pageMorph = morphOf(kit.pageSymbol);
        const colors = link.dataset.rims.split(" ");
        const rims = colors.map((color, index) => ({ color, morph: morphOf(kit.symbols[index]), speed: SLOWEST_RIM + (colors.length - 1 - index) * RIM_SPEED_STEP }));
        let preview = null;
        let burst = null;
        let stickers = null;

        function preparePreview() {
            if (preview || reducedMotion.matches) return;
            preview = loadPreview(link);
            stickers ??= buildStickers(kit);
            document.body.append(preview.frame);
        }

        function dropPreview() {
            preview?.frame.remove();
            preview = null;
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
            const center = originOf(link);
            const duration = OPEN_TIME;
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
            const surface = snapshot ? null : kept ?? addLayer(`var(--${name}-cover)`);
            delete root.dataset.returningFrom;
            surface?.getAnimations().forEach((animation) => animation.cancel());
            await pullBack(surface, snapshot);
            surface?.remove();
            if (kept) preview = null;
            preparePreview();
        }

        async function pullBack(surface, snapshot) {
            const center = originOf(link);
            const duration = RETURN_TIME;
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
            if (opensElsewhere(event) || reducedMotion.matches) return;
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

        skipTransitionsTo(link);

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

    const preparations = [...document.querySelectorAll("[data-burst]")].map(isTouch ? attachTouchBurst : attachBurst);

    window.addEventListener("load", () => {
        const whenIdle = window.requestIdleCallback ?? ((callback) => setTimeout(callback, 300));
        if (!isTouch) {
            preparations.forEach((prepare) => whenIdle(prepare));
            return;
        }
        whenIdle(async () => {
            for (const prepare of preparations) await prepare();
        });
    });
})();
