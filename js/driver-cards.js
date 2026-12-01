document.querySelectorAll(".showcase .f1-card").forEach((card) => {
    card.addEventListener("click", () => {
        const flipped = card.classList.toggle("is-flipped");
        card.setAttribute("aria-pressed", String(flipped));
        if (flipped) {
            card.setAttribute("aria-describedby", card.querySelector(".f1-back").id);
        } else {
            card.removeAttribute("aria-describedby");
        }
    });
});
