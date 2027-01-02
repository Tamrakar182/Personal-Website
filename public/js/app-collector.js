(() => {
    const canvas = document.getElementById("canvas");

    document.querySelectorAll(".toolbar input").forEach((input) => {
        const apply = () => {
            if (input.checked) document.documentElement.dataset.theme = input.value;
        };
        apply();
        input.addEventListener("change", apply);
    });

    document.querySelectorAll(".sticker").forEach((sticker) => {
        let x = 0;
        let y = 0;
        let grab = null;

        function moveTo(nextX, nextY) {
            const area = canvas.getBoundingClientRect();
            const width = sticker.offsetWidth;
            const height = sticker.offsetHeight;
            x = Math.min(area.width - sticker.offsetLeft - width / 2, Math.max(-sticker.offsetLeft - width / 2, nextX));
            y = Math.min(area.height - sticker.offsetTop - height / 2, Math.max(-sticker.offsetTop - height / 2, nextY));
            sticker.style.setProperty("--dx", `${x}px`);
            sticker.style.setProperty("--dy", `${y}px`);
        }

        function raise() {
            sticker.parentElement.append(sticker);
        }

        sticker.addEventListener("pointerdown", (event) => {
            if (event.button !== 0) return;
            if (sticker !== sticker.parentElement.lastElementChild) raise();
            sticker.setPointerCapture(event.pointerId);
            grab = { x: event.clientX - x, y: event.clientY - y };
            sticker.classList.add("held");
        });

        sticker.addEventListener("pointermove", (event) => {
            if (grab) moveTo(event.clientX - grab.x, event.clientY - grab.y);
        });

        const release = () => {
            grab = null;
            sticker.classList.remove("held");
        };
        sticker.addEventListener("pointerup", release);
        sticker.addEventListener("pointercancel", release);

        sticker.addEventListener("keydown", (event) => {
            const step = { ArrowLeft: [-16, 0], ArrowRight: [16, 0], ArrowUp: [0, -16], ArrowDown: [0, 16] }[event.key];
            if (!step) return;
            event.preventDefault();
            moveTo(x + step[0], y + step[1]);
        });
    });
})();
