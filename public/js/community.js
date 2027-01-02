(() => {
    const viewer = document.querySelector(".viewer");
    const picture = viewer.querySelector("img");
    const caption = viewer.querySelector("p");
    const reducedMotion = window.matchMedia("(prefers-reduced-motion: reduce)");
    let shots = [];
    let current = 0;

    function show(index) {
        current = (index + shots.length) % shots.length;
        const thumbnail = shots[current].querySelector("img");
        picture.src = shots[current].dataset.full;
        picture.width = thumbnail.getAttribute("width");
        picture.height = thumbnail.getAttribute("height");
        picture.alt = thumbnail.alt;
        caption.textContent = thumbnail.alt;
        return picture.decode().catch(() => {});
    }

    async function morph(from, to, update) {
        if (!document.startViewTransition || reducedMotion.matches) {
            await update();
            return;
        }
        from.style.viewTransitionName = "photo";
        const transition = document.startViewTransition(async () => {
            from.style.viewTransitionName = "";
            await update();
            to.style.viewTransitionName = "photo";
        });
        await transition.finished.catch(() => {});
        from.style.viewTransitionName = "";
        to.style.viewTransitionName = "";
    }

    function close() {
        const thumbnail = shots[current].querySelector("img");
        morph(picture, thumbnail, () => {
            viewer.close();
            shots[current].focus({ preventScroll: true });
        });
    }

    document.addEventListener("click", (event) => {
        const shot = event.target.closest(".shot");
        if (!shot) return;
        shots = [...shot.parentElement.children];
        morph(shot.querySelector("img"), picture, async () => {
            await show(shots.indexOf(shot));
            viewer.showModal();
        });
    });

    viewer.addEventListener("click", (event) => {
        const step = event.target.closest("[data-step]");
        if (step) show(current + Number(step.dataset.step));
        else if (event.target !== picture && event.target !== caption) close();
    });

    viewer.addEventListener("keydown", (event) => {
        if (event.key === "ArrowLeft") show(current - 1);
        if (event.key === "ArrowRight") show(current + 1);
    });

    viewer.addEventListener("cancel", (event) => {
        event.preventDefault();
        close();
    });
})();
