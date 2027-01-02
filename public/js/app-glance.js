(() => {
    const clock = document.querySelector("[data-clock]");
    const date = document.querySelector("[data-date]");
    const dial = document.getElementById("dial");
    const line = dial.querySelector("line");
    const links = [...dial.querySelectorAll("a")];
    const HOLD = 180;
    const REACH = 0.1;

    function showTime() {
        const now = new Date();
        clock.textContent = `${now.getHours() % 12 || 12}:${String(now.getMinutes()).padStart(2, "0")}`;
        date.textContent = now.toLocaleDateString("en", { weekday: "long", month: "long", day: "numeric" });
    }

    showTime();
    setInterval(showTime, 5000);

    let timer = 0;
    let aimed = null;
    let pointer = null;
    let dragged = false;

    function aim(event) {
        const box = dial.getBoundingClientRect();
        const x = (event.clientX - box.left) / box.width - 0.5;
        const y = (event.clientY - box.top) / box.height - 0.5;
        const distance = Math.hypot(x, y);
        links.forEach((link) => link.classList.remove("aimed"));
        aimed = null;
        if (distance > REACH) {
            const turn = (Math.atan2(y, x) + Math.PI / 2 + Math.PI * 2) % (Math.PI * 2);
            aimed = links[Math.round((turn / (Math.PI * 2)) * links.length) % links.length];
            aimed.classList.add("aimed");
            const length = Math.min(distance * 400, 110);
            line.setAttribute("x2", (x / distance) * length);
            line.setAttribute("y2", (y / distance) * length);
        }
        dial.classList.toggle("aimed", Boolean(aimed));
    }

    function close() {
        clearTimeout(timer);
        dial.classList.remove("open", "aimed");
        links.forEach((link) => link.classList.remove("aimed"));
        aimed = null;
        pointer = null;
    }

    dial.addEventListener("pointerdown", (event) => {
        if (event.button !== 0 || event.target.closest("a")) return;
        dragged = false;
        pointer = event.pointerId;
        dial.setPointerCapture(pointer);
        timer = setTimeout(() => dial.classList.add("open"), HOLD);
    });

    dial.addEventListener("pointermove", (event) => {
        if (event.pointerId !== pointer) return;
        aim(event);
        if (aimed) {
            dragged = true;
            dial.classList.add("open");
        }
    });

    dial.addEventListener("pointerup", (event) => {
        if (event.pointerId !== pointer) return;
        const target = dragged && aimed;
        close();
        if (target) location.assign(target.href);
    });

    dial.addEventListener("pointercancel", close);
    dial.addEventListener("contextmenu", (event) => event.preventDefault());
})();
