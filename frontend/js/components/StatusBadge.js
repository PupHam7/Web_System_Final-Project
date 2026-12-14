// Reusable passenger status badge

export function createStatusBadge(status) {
    const badge = document.createElement("span");
    const safeStatus = String(status || "").toLowerCase();

    badge.className = `status-tag status-${safeStatus}`;
    badge.textContent = status || "UNKNOWN";

    return badge;
}
