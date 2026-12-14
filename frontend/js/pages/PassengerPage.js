// ==========================================
// PASSENGER MANAGEMENT PAGE
// ==========================================

import { createSearchInput } from "../components/Search.js";
import { createStatusBadge } from "../components/StatusBadge.js";
import { createActionButton } from "../components/ActionButton.js";
import { showToast } from "../components/Toast.js";
import { openModal, openDetailsModal, closeModal } from "../components/Modal.js";
import { formatPeso } from "../utils/format.js";


const API_BASE_URL = "https://buslinkapi.vercel.app/api";
const TOKEN_KEY = "buslink_admin_token";

let passengers = [];
let searchTerm = "";
let initialized = false;
let hasLoaded = false;

const STAT_IDS = ["totalCount", "activeCount", "studentCount", "regularCount"];
const SKELETON_ROW_COUNT = 6;
const TABLE_COLUMN_COUNT = 6;


async function apiRequest(endpoint, options = {}) {
    const token = localStorage.getItem(TOKEN_KEY);

    if (!token) {
        window.location.replace("./login.html");
        throw new Error("Your session has expired. Please sign in again.");
    }

    const response = await fetch(`${API_BASE_URL}${endpoint}`, {
        ...options,
        headers: {
            "Content-Type": "application/json",
            Authorization: `Bearer ${token}`,
            ...options.headers
        }
    });

    const result = await response.json().catch(() => ({}));

    if (response.status === 401) {
        localStorage.removeItem(TOKEN_KEY);
        localStorage.removeItem("buslink_admin");
        window.location.replace("./login.html");
        throw new Error("Your session has expired. Please sign in again.");
    }

    if (!response.ok) {
        const message = result.errors?.join(" ") ||
            result.error ||
            result.message ||
            "The request failed.";

        throw new Error(message);
    }

    return result;
}


async function loadPassengers() {
    const refreshButton = getElement("refreshBtn");

    if (refreshButton) refreshButton.disabled = true;

    setLoading(true);

    try {
        const limit = 200;
        let offset = 0;
        let allPassengers = [];
        let totalCount = 0;

        // Fetch records in pages of 200
        do {
            const result = await apiRequest(
                `/passengers?limit=${limit}&offset=${offset}`
            );

            const pageData = Array.isArray(result.data)
                ? result.data
                : [];

            allPassengers = allPassengers.concat(pageData);
            totalCount = Number(result.count ?? allPassengers.length);

            offset += pageData.length;

            if (pageData.length === 0) break;

        } while (offset < totalCount);

        passengers = allPassengers;
        hasLoaded = true;

        renderPage();

    } catch (error) {
        console.error("Failed to load passengers:", error);
        showToast(error.message || "Unable to load passenger records.");

        // Keep the last good data if we have it; otherwise show a failure state.
        if (hasLoaded) {
            renderPage();
        } else {
            renderLoadFailure();
        }

    } finally {
        setLoading(false);
        if (refreshButton) refreshButton.disabled = false;
    }
}



const getElement = id => document.getElementById(id);

function toggleStudentFields() {
    const isStudent = getElement("passengerType")?.value === "STUDENT";

    document.querySelectorAll(".student-field").forEach(field => {
        field.classList.toggle("hidden", !isStudent);
    });

    const studentId = getElement("studentId");
    const enrollmentStatus = getElement("enrollmentStatus");

    if (studentId) studentId.required = isStudent;
    if (enrollmentStatus) enrollmentStatus.required = isStudent;
}

// ==========================================
// LOADING / FAILURE STATES
// ==========================================

function renderTableSkeleton() {
    const tableBody = getElement("passengerTableBody");
    if (!tableBody) return;

    tableBody.replaceChildren();

    for (let i = 0; i < SKELETON_ROW_COUNT; i++) {
        const row = document.createElement("tr");
        row.className = "skeleton-row";

        for (let j = 0; j < TABLE_COLUMN_COUNT; j++) {
            const cell = document.createElement("td");
            const bar = document.createElement("span");
            bar.className = "skeleton-bar";
            cell.append(bar);
            row.append(cell);
        }

        tableBody.append(row);
    }
}

function setLoading(isLoading) {
    [...STAT_IDS, "recordCount", "tableSummary"].forEach(id => {
        const element = getElement(id);
        if (!element) return;

        element.classList.toggle("is-loading", isLoading);
        if (isLoading) element.textContent = "";
    });

    getElement("passengerTableBody")
        ?.closest(".table-wrap")
        ?.setAttribute("aria-busy", String(isLoading));

    if (isLoading) {
        getElement("emptyState")?.classList.add("hidden");
        renderTableSkeleton();
    }
}

function renderLoadFailure() {
    STAT_IDS.forEach(id => {
        const element = getElement(id);
        if (element) element.textContent = "—";
    });

    getElement("passengerTableBody")?.replaceChildren();

    if (getElement("recordCount")) {
        getElement("recordCount").textContent = "Unavailable";
    }

    if (getElement("tableSummary")) {
        getElement("tableSummary").textContent =
            "Could not load passenger records. Use Refresh to try again.";
    }
}

function renderStats() {
    if (getElement("totalCount")) {
        getElement("totalCount").textContent = passengers.length;
    }

    if (getElement("activeCount")) {
        getElement("activeCount").textContent =
            passengers.filter(p => p.status === "ACTIVE").length;
    }

    if (getElement("studentCount")) {
        getElement("studentCount").textContent =
            passengers.filter(p => p.passenger_type === "STUDENT").length;
    }

    if (getElement("regularCount")) {
        getElement("regularCount").textContent =
            passengers.filter(p => p.passenger_type === "REGULAR").length;
    }
}

function renderTable() {
    const tableBody = getElement("passengerTableBody");
    if (!tableBody) return;

    const type = getElement("typeFilter")?.value || "ALL";
    const status = getElement("statusFilter")?.value || "ALL";

    const filtered = passengers.filter(passenger => {
        const searchableText = [
            passenger.full_name,
            passenger.qr_code,
            passenger.card_number,
            passenger.student_id,
            passenger.contact_no
        ].join(" ").toLowerCase();

        return searchableText.includes(searchTerm) &&
            (type === "ALL" || passenger.passenger_type === type) &&
            (status === "ALL" || passenger.status === status);
    });

    tableBody.replaceChildren();

    const recentPassengers = filtered.slice(0, 10);

    if (getElement("recordCount")) {
        getElement("recordCount").textContent =
            `Showing ${recentPassengers.length} record${recentPassengers.length === 1 ? "" : "s"}`;
    }

    if (getElement("tableSummary")) {
        getElement("tableSummary").textContent =
            `Showing ${recentPassengers.length} of ${filtered.length} matching records (latest 10)`;
    }

    getElement("emptyState")?.classList.toggle("hidden", recentPassengers.length !== 0);

    recentPassengers.forEach(passenger => {
        const row = document.createElement("tr");

        const cardCell = document.createElement("td");
        cardCell.textContent = passenger.card_number;
        cardCell.className = "uid";
        row.append(cardCell);

        const typeCell = document.createElement("td");
        const typeBadge = document.createElement("span");
        typeBadge.className = `type-tag ${
            passenger.passenger_type === "STUDENT" ? "type-student" : "type-regular"
        }`;
        typeBadge.textContent = passenger.passenger_type;
        typeCell.append(typeBadge);
        row.append(typeCell);

        const nameCell = document.createElement("td");
        nameCell.textContent = passenger.full_name;
        row.append(nameCell);

        const balanceCell = document.createElement("td");
        balanceCell.textContent = formatPeso(passenger.balance);
        balanceCell.className = "balance";
        row.append(balanceCell);

        const statusCell = document.createElement("td");
        statusCell.append(createStatusBadge(passenger.status));
        row.append(statusCell);

        const actionsCell = document.createElement("td");
        const actionGroup = document.createElement("div");
        actionGroup.className = "action-group";

        actionGroup.append(
            createActionButton("View", viewPassenger, passenger.passenger_id),
            createActionButton("Edit", editPassenger, passenger.passenger_id),
            createActionButton("Delete", deletePassenger, passenger.passenger_id, "danger")
        );

        actionsCell.append(actionGroup);
        row.append(actionsCell);

        tableBody.append(row);
    });
}

function renderPage() {
    renderStats();
    renderTable();
}

function addPassenger() {
    getElement("passengerForm")?.reset();

    if (getElement("editingId")) {
        getElement("editingId").value = "";
    }

    if (getElement("balance")) {
        getElement("balance").value = "0.00";
    }

    // Allow identifier entry when adding a passenger.
    getElement("qrCode").readOnly = false;
    getElement("cardNumber").readOnly = false;

    toggleStudentFields();
    openModal("Add New Passenger");
}

function editPassenger(id) {
    const passenger = passengers.find(
        item => String(item.passenger_id) === String(id)
    );

    if (!passenger) return;

    getElement("editingId").value = passenger.passenger_id;
    getElement("fullName").value = passenger.full_name;
    getElement("contactNo").value = passenger.contact_no;
    getElement("passengerType").value = passenger.passenger_type;

    getElement("qrCode").value = passenger.qr_code;
    getElement("cardNumber").value = passenger.card_number;

    // Identifiers cannot be modified when editing.
    getElement("qrCode").readOnly = true;
    getElement("cardNumber").readOnly = true;

    getElement("studentId").value = passenger.student_id || "";
    getElement("enrollmentStatus").value =
        passenger.enrollment_status || "";

    getElement("balance").value = passenger.balance;
    getElement("passengerStatus").value = passenger.status;

    toggleStudentFields();
    openModal("Edit Passenger");
}

function viewPassenger(id) {
    const passenger = passengers.find(item => item.passenger_id === id);
    if (!passenger) return;

    openDetailsModal(passenger, formatPeso);
}


async function deletePassenger(id) {
    const passenger = passengers.find(
        item => String(item.passenger_id) === String(id)
    );

    if (!passenger) return;

    const confirmed = confirm(
        `Delete passenger record for ${passenger.full_name}? This cannot be undone.`
    );

    if (!confirmed) return;

    try {
        await apiRequest(`/passengers/${id}`, {
            method: "DELETE"
        });

        await loadPassengers();

        showToast("Passenger successfully deleted.");

    } catch (error) {
        console.error("Failed to delete passenger:", error);

        showToast(error.message || "Unable to delete passenger.");
    }
}

async function savePassenger(event) {
    event.preventDefault();

    const formMessage = getElement("formMessage");
    const submitButton = getElement("passengerForm")
        ?.querySelector('[type="submit"]');

    const type = getElement("passengerType").value;
    const editingId = getElement("editingId").value;

    // Build the passenger information.
    const record = {
        full_name: getElement("fullName").value.trim(),
        contact_no: getElement("contactNo").value.trim(),
        passenger_type: type,

        student_id: type === "STUDENT"
            ? getElement("studentId").value.trim()
            : null,

        enrollment_status: type === "STUDENT"
            ? getElement("enrollmentStatus").value
            : null,

        balance: Number(getElement("balance").value),
        status: getElement("passengerStatus").value
    };

    // Validate required fields.
    if (
        !record.full_name ||
        !record.contact_no ||
        !Number.isFinite(record.balance) ||
        record.balance < 0
    ) {
        formMessage.textContent =
            "Please complete all required fields and enter a non-negative balance.";
        return;
    }

    if (!["REGULAR", "STUDENT"].includes(type)) {
        formMessage.textContent = "Invalid passenger type.";
        return;
    }

    if (
        type === "STUDENT" &&
        (!record.student_id || !record.enrollment_status)
    ) {
        formMessage.textContent =
            "Student ID and enrollment status are required for student passengers.";
        return;
    }

    if (submitButton) submitButton.disabled = true;

    formMessage.textContent = "";

    try {

        // =====================================
        // UPDATE EXISTING PASSENGER (PATCH)
        // =====================================

        if (editingId) {

            await apiRequest(`/passengers/${editingId}`, {
                method: "PATCH",
                body: JSON.stringify(record)
            });

            closeModal();

            await loadPassengers();

            showToast("Passenger successfully updated.");

            return;
        }

        // =====================================
        // ADD NEW PASSENGER (POST)
        // =====================================

        const newRecord = {
            ...record,
            qr_code: getElement("qrCode").value.trim(),
            card_number: getElement("cardNumber").value.trim()
        };

        if (!newRecord.qr_code || !newRecord.card_number) {
            formMessage.textContent =
                "QR code and card number are required.";
            return;
        }

        // Prevent duplicate values among loaded records.
        const duplicate = passengers.some(passenger =>
            passenger.qr_code === newRecord.qr_code ||
            passenger.card_number === newRecord.card_number ||
            (
                newRecord.student_id &&
                passenger.student_id === newRecord.student_id
            )
        );

        if (duplicate) {
            formMessage.textContent =
                "QR code, card number, or student ID already exists.";
            return;
        }

        await apiRequest("/passengers", {
            method: "POST",
            body: JSON.stringify(newRecord)
        });

        closeModal();

        await loadPassengers();

        showToast("Passenger successfully added.");

    } catch (error) {

        console.error("Failed to save passenger:", error);

        formMessage.textContent =
            error.message || "Unable to save passenger.";

    } finally {

        if (submitButton) submitButton.disabled = false;

    }
}

function attachEventListeners() {
    createSearchInput({
        container: getElement("searchMount"),
        placeholder: "⌕ Search name, QR code, card number...",
        onSearch: value => {
            searchTerm = value;
            renderTable();
        }
    });

    getElement("typeFilter")?.addEventListener("change", renderTable);
    getElement("statusFilter")?.addEventListener("change", renderTable);
    getElement("passengerType")?.addEventListener("change", toggleStudentFields);

    getElement("addPassengerBtn")?.addEventListener("click", addPassenger);
    getElement("closeModalBtn")?.addEventListener("click", closeModal);
    getElement("cancelBtn")?.addEventListener("click", closeModal);
    getElement("refreshBtn")?.addEventListener("click", loadPassengers);

    getElement("passengerForm")?.addEventListener("submit", savePassenger);

    getElement("passengerModal")?.addEventListener("click", event => {
        if (event.target === getElement("passengerModal")) closeModal();
    });

    document.addEventListener("keydown", event => {
        if (event.key === "Escape") {
            const modal = getElement("passengerModal");
            if (modal && !modal.classList.contains("hidden")) closeModal();
        }
    });
}

export function initializePassengerPage() {
    if (initialized) return;

    attachEventListeners();
    toggleStudentFields();

    initialized = true;
    loadPassengers();
}