// Reusable table action button

export function createActionButton(label, onClick, id, extraClass = "") {
    const button = document.createElement("button");

    button.type = "button";
    button.className = `small-btn ${extraClass}`.trim();
    button.textContent = label;
    button.addEventListener("click", () => onClick(id));

    return button;
}
