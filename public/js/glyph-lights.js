(() => {
    const SVG = "http://www.w3.org/2000/svg";
    const ARC = 24;
    const ease = (t) => (t < 0.5 ? 2 * t * t : 1 - (2 - 2 * t) ** 2 / 2);
    const clamp = (value) => Math.min(1, Math.max(0, value));
    const bell = (t, center, width) => Math.exp(-(((t - center) / width) ** 2));
    const fill = (level) => ({ arc: () => level, a: level, b: level });

    const patterns = {
        working: {
            duration: 2600,
            frame(t) {
                const head = ease(t) * (ARC + 9);
                const glow = 0.1 + 0.12 * Math.sin(t * Math.PI * 2) ** 2;
                return {
                    arc: (index) => (index > head ? 0 : clamp(1 - (head - index) / 9)),
                    a: glow,
                    b: glow
                };
            }
        },
        needs: {
            duration: 1500,
            frame: (t) => fill(clamp(bell(t, 0.14, 0.07) + 0.65 * bell(t, 0.36, 0.09)))
        },
        finished: {
            duration: 2600,
            frame(t) {
                const filled = clamp(t / 0.28);
                if (t < 0.28) return { arc: (index) => (index / ARC <= 1 - (1 - filled) ** 2 ? 0.8 : 0), a: 0, b: 0 };
                return fill(t < 0.78 ? Math.sin(((t - 0.28) / 0.5) * Math.PI) ** 0.8 : 0);
            }
        },
        passed: {
            duration: 2200,
            frame: (t) => ({
                arc: (index) => bell(index, (t / 0.42) * (ARC + 4) - 2, 3),
                a: 0,
                b: bell(t, 0.52, 0.13)
            })
        },
        failed: {
            duration: 2200,
            frame: (t) => fill(clamp(bell(t, 0.13, 0.075) + bell(t, 0.38, 0.075)))
        }
    };

    function arcPath(from, to) {
        const at = (degrees) => {
            const angle = (degrees * Math.PI) / 180;
            return `${(255 + 208 * Math.cos(angle)).toFixed(2)} ${(239 + 208 * Math.sin(angle)).toFixed(2)}`;
        };
        return `M${at(from)}A208 208 0 0 ${to > from ? 1 : 0} ${at(to)}`;
    }

    function light(host, d, round) {
        const path = document.createElementNS(SVG, "path");
        path.setAttribute("d", d);
        path.setAttribute("fill", "none");
        path.setAttribute("stroke", "#4c4c4f");
        path.setAttribute("stroke-width", "18");
        path.setAttribute("stroke-linecap", round ? "round" : "butt");
        host.append(path);
        return path;
    }

    const shade = (level) => {
        const value = Math.round(76 + (255 - 76) * clamp(level));
        return `rgb(${value} ${value} ${value})`;
    };

    function mount(host) {
        const segment = (243.1 - 196.9) / ARC;
        const arc = [];
        for (const index of [0, ARC - 1, ...Array.from({ length: ARC - 2 }, (_, i) => i + 1)]) {
            const start = 196.9 + index * segment;
            arc[index] = light(host, arcPath(start, start + segment), index === 0 || index === ARC - 1);
        }
        const b = light(host, "M463 166V312", true);
        const a = light(host, arcPath(134, 155.3), true);
        const still = window.matchMedia("(prefers-reduced-motion: reduce)");
        let pattern = patterns[host.dataset.pattern] ?? patterns.working;
        let started = performance.now();
        let visible = false;
        let request = 0;

        function paint(progress) {
            const levels = pattern.frame(progress);
            arc.forEach((path, index) => path.setAttribute("stroke", shade(levels.arc(index))));
            a.setAttribute("stroke", shade(levels.a));
            b.setAttribute("stroke", shade(levels.b));
        }

        function tick(now) {
            paint(((now - started) % pattern.duration) / pattern.duration);
            request = visible && !still.matches ? requestAnimationFrame(tick) : 0;
        }

        function resume() {
            if (still.matches) paint(0.5);
            else if (!request) request = requestAnimationFrame(tick);
        }

        new IntersectionObserver(([entry]) => {
            visible = entry.isIntersecting;
            if (visible) resume();
        }).observe(host);

        return (name) => {
            pattern = patterns[name];
            started = performance.now();
            resume();
        };
    }

    window.mountGlyphLights = mount;
})();
