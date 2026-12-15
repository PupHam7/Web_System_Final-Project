// Reusable search input component

export function createSearchInput({ container, placeholder = "Search...", onSearch }) {
    if (!container) return null;

    const input = document.createElement("input");
    input.type = "search";
    input.className = "search-control";
    input.placeholder = placeholder;
    input.setAttribute("aria-label", placeholder);

    input.addEventListener("input", () => {
        onSearch(input.value.trim().toLowerCase());
    });

    container.replaceChildren(input);

    return {
        getValue: () => input.value,
        clear: () => {
            input.value = "";
            onSearch("");
        }
    };
}
