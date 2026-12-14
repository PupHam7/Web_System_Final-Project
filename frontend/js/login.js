const API_BASE_URL = "https://buslinkapi.vercel.app/api";
const TOKEN_KEY = "buslink_admin_token";
const ADMIN_KEY = "buslink_admin";

const form = document.getElementById("loginForm");
const usernameInput = document.getElementById("username");
const passwordInput = document.getElementById("password");
const message = document.getElementById("loginMessage");
const submitButton = document.getElementById("loginButton");
const togglePassword = document.getElementById("togglePassword");

function hasValidSession() {
    const token = localStorage.getItem(TOKEN_KEY);
    if (!token) return false;
    try {
        const part = token.split(".")[1];
        const payload = JSON.parse(atob(part.replace(/-/g, "+").replace(/_/g, "/")));
        return typeof payload.exp === "number" && payload.exp * 1000 > Date.now();
    } catch { return false; }
}

if (hasValidSession()) window.location.replace("./index.html");
else { localStorage.removeItem(TOKEN_KEY); localStorage.removeItem(ADMIN_KEY); }

togglePassword.addEventListener("click", () => {
    const showing = passwordInput.type === "text";
    passwordInput.type = showing ? "password" : "text";
    togglePassword.textContent = showing ? "Show" : "Hide";
    togglePassword.setAttribute("aria-label", showing ? "Show password" : "Hide password");
});

form.addEventListener("submit", async (event) => {
    event.preventDefault();
    message.textContent = "";
    message.classList.remove("success");

    const username = usernameInput.value.trim();
    const password = passwordInput.value;
    if (!username || !password) {
        message.textContent = "Please enter both your username and password.";
        return;
    }

    submitButton.disabled = true;
    submitButton.innerHTML = 'Signing in <span aria-hidden="true">…</span>';

    try {
        const response = await fetch(`${API_BASE_URL}/auth/login`, {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({ username, password })
        });

        const result = await response.json().catch(() => ({}));
        if (!response.ok || !result.success || !result.token) {
            message.textContent = result.message || "Unable to sign in. Please check your credentials and try again.";
            return;
        }

        localStorage.setItem(TOKEN_KEY, result.token);
        localStorage.setItem(ADMIN_KEY, JSON.stringify(result.admin || {}));
        message.textContent = "Sign in successful. Opening your dashboard…";
        message.classList.add("success");
        window.location.replace("./index.html");
    } catch (error) {
        console.error("Admin login request failed:", error);
        message.textContent = "Cannot connect to the Bus Link server. Make sure the backend is running.";
    } finally {
        submitButton.disabled = false;
        submitButton.innerHTML = 'Sign In <span aria-hidden="true">→</span>';
    }
});
