
// BUS LINK - APPLICATION ENTRY POINT

const TOKEN_KEY = "buslink_admin_token";
const ADMIN_KEY = "buslink_admin";

function hasValidSession() {
    const token = localStorage.getItem(TOKEN_KEY);
    if (!token) return false;

    try {
        const payloadPart = token.split(".")[1];
        if (!payloadPart) return false;

        const normalized = payloadPart
            .replace(/-/g, "+")
            .replace(/_/g, "/");

        const payload = JSON.parse(atob(normalized));

        return (
            typeof payload.exp === "number" &&
            payload.exp * 1000 > Date.now()
        );
    } catch {
        return false;
    }
}

async function startApp() {
    if (!hasValidSession()) {
        localStorage.removeItem(TOKEN_KEY);
        localStorage.removeItem(ADMIN_KEY);
        window.location.replace("./login.html");
        return;
    }

    console.log("BUS LINK: Valid admin session detected.");

    try {
        const { initializePassengerPage } =
            await import("./pages/PassengerPage.js");

        console.log("BUS LINK: PassengerPage.js loaded.");

        initializePassengerPage();

        console.log("BUS LINK: Passenger page initialized.");

    } catch (error) {
        console.error(
            "BUS LINK: Failed to initialize passenger page:",
            error
        );
    }

    document.getElementById("logoutBtn")?.addEventListener("click", () => {
        localStorage.removeItem(TOKEN_KEY);
        localStorage.removeItem(ADMIN_KEY);
        window.location.replace("./login.html");
    });
}

if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", startApp, { once: true });
} else {
    startApp();
}
