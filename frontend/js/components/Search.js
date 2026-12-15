// Reusable search input component

export function createSearchInput({ container, placeholder = "Search...", onSearch, delay = 0 }) {
    if (!container) return null;

    const input = document.createElement("input");
    input.type = "search";
    input.className = "search-control";
    input.placeholder = placeholder;
    input.setAttribute("aria-label", placeholder);

    let timer = null;

    input.addEventListener("input", () => {
        clearTimeout(timer);
        timer = setTimeout(
            () => onSearch(input.value.trim().toLowerCase()),
            delay
        );
    });

    container.replaceChildren(input);

    return {
        getValue: () => input.value,
        clear: () => {
            clearTimeout(timer);
            input.value = "";
            onSearch("");
        }
    };
}