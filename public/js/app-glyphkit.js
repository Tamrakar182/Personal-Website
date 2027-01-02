(() => {
    const play = window.mountGlyphLights(document.getElementById("lights"));
    const phone = document.querySelector(".phone");
    const narrow = window.matchMedia("(max-width: 839px)");

    const crop = () => phone.setAttribute("viewBox", narrow.matches ? "-4 -4 518 500" : "-4 -4 518 1093");
    crop();
    narrow.addEventListener("change", crop);

    document.querySelectorAll('input[name="event"]').forEach((input) => {
        input.addEventListener("change", () => play(input.value));
        if (input.checked) play(input.value);
    });
})();
