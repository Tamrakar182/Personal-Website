(() => {
    const flight = document.getElementById("flight");
    const button = document.getElementById("send");
    const status = document.getElementById("status");
    const svg = flight.querySelector(".progress");
    const rest = svg.querySelector(".rest");
    const done = svg.querySelector(".done");
    const bird = flight.querySelector(".bird");
    const path = flight.querySelector(".path");
    const still = window.matchMedia("(prefers-reduced-motion: reduce)");

    const DURATION = 5200;
    const SIZE = 180;
    let progress = 0;
    let state = "idle";
    let swell = 0;
    let phase = 0;
    let previous = 0;
    let request = 0;

    function wave(width, amplitude) {
        let d = `M0 ${(16 + Math.sin(phase) * amplitude).toFixed(1)}`;
        for (let x = 3; x < width; x += 3) d += `L${x} ${(16 + Math.sin(x / 7 + phase) * amplitude).toFixed(1)}`;
        return d;
    }

    function draw() {
        const width = path.clientWidth;
        const reached = width * progress;
        const start = Math.min(width, progress > 0 ? reached + 12 : 0);
        rest.setAttribute("d", start < width ? `M${start} 16H${width}` : "");
        done.setAttribute("d", progress > 0 ? wave(Math.max(3, reached), 5 * swell) : "");
        const lift = Math.sin(progress * Math.PI) * 26;
        const flap = Math.sin(phase * 1.4) * 4 * swell;
        bird.style.transform = `translate(${reached}px, ${-lift + flap}px) rotate(${(progress - 0.5) * 16 * swell}deg)`;
    }

    function describe() {
        if (state === "sending") status.textContent = `${Math.round(progress * SIZE)} MB of ${SIZE} MB`;
        if (state === "paused") status.textContent = `Paused at ${Math.round(progress * SIZE)} MB`;
        if (state === "done") status.textContent = "Arrived. Nothing in between.";
    }

    function enter(next) {
        state = next;
        flight.dataset.state = next;
        button.textContent = { sending: "Pause", paused: "Resume", done: "Send it again" }[next];
        describe();
    }

    function tick(now) {
        const elapsed = Math.min(48, now - previous);
        previous = now;
        const wanted = state === "sending" ? 1 : 0;
        swell += (wanted - swell) * Math.min(1, elapsed / 140);
        phase -= elapsed * 0.006 * swell;
        if (state === "sending") {
            progress = Math.min(1, progress + elapsed / DURATION);
            describe();
            if (progress === 1) enter("done");
        }
        draw();
        request = state === "sending" || swell > 0.01 ? requestAnimationFrame(tick) : 0;
    }

    button.addEventListener("click", () => {
        if (state === "sending") {
            enter("paused");
            return;
        }
        if (state !== "paused") progress = 0;
        if (still.matches) {
            progress = 1;
            enter("done");
            draw();
            return;
        }
        enter("sending");
        previous = performance.now();
        if (!request) request = requestAnimationFrame(tick);
    });

    window.addEventListener("resize", draw);
    draw();
})();
