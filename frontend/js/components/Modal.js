// Reusable helper for showing and hiding the passenger modal.

function setText(element, value) {
    if (element) element.textContent = value == null || value === "" ? "N/A" : String(value);
}

function addDetail(container, label, value, valueClass = "") {
    const item = document.createElement("div");
    item.className = "detail-item";

    const labelElement = document.createElement("span");
    labelElement.className = "detail-label";
    labelElement.textContent = label;

    const valueElement = document.createElement("span");
    valueElement.className = `detail-value ${valueClass}`.trim();
    setText(valueElement, value);

    item.append(labelElement, valueElement);
    container.append(item);
}

export function openModal(title) {
    const modal = document.getElementById("passengerModal");
    const titleElement = document.getElementById("modalTitle");
    const message = document.getElementById("formMessage");
    const description = document.getElementById("modalDescription");
    const form = document.getElementById("passengerForm");
    const details = document.getElementById("passengerDetails");

    if (titleElement) titleElement.textContent = title;
    if (description) description.textContent = "Enter the passenger information below.";
    if (message) message.textContent = "";
    if (details) {
        details.replaceChildren();
        details.classList.add("hidden");
    }
    if (form) form.classList.remove("hidden");
    if (modal) modal.classList.remove("hidden");

    document.getElementById("fullName")?.focus();
}

export function openDetailsModal(passenger, formatPeso) {
    if (!passenger) return;

    const modal = document.getElementById("passengerModal");
    const titleElement = document.getElementById("modalTitle");
    const description = document.getElementById("modalDescription");
    const form = document.getElementById("passengerForm");
    const details = document.getElementById("passengerDetails");

    if (!modal || !details) return;

    if (titleElement) titleElement.textContent = "Passenger Details";
    if (description) description.textContent = "Review the selected passenger's saved information.";
    if (form) form.classList.add("hidden");
    details.replaceChildren();

    const type = String(passenger.passenger_type || "").toUpperCase();
    const isStudent = type === "STUDENT";

    const summary = document.createElement("div");
    summary.className = "details-summary";

    const name = document.createElement("h3");
    name.className = "details-name";
    setText(name, passenger.full_name);

    const typeBadge = document.createElement("span");
    typeBadge.className = `type-tag ${isStudent ? "type-student" : "type-regular"}`;
    setText(typeBadge, type || "UNKNOWN");
    summary.append(name, typeBadge);
    details.append(summary);

    const grid = document.createElement("div");
    grid.className = "details-grid";

    addDetail(grid, "Passenger ID", passenger.passenger_id);
    addDetail(grid, "Contact Number", passenger.contact_no);
    addDetail(grid, "Passenger Type", type || "N/A");

    if (isStudent) {
        addDetail(grid, "Student ID", passenger.student_id);
        addDetail(grid, "Enrollment Status", passenger.enrollment_status);
    }

    // System-generated values use the same muted look as the disabled form fields.
    addDetail(grid, "QR Code", passenger.qr_code, "is-generated");
    addDetail(grid, "Card Number", passenger.card_number, "is-generated");
    addDetail(
        grid,
        "Balance",
        typeof formatPeso === "function" ? formatPeso(passenger.balance) : passenger.balance
    );
    addDetail(grid, "Account Status", passenger.status);

    let createdAt = "N/A";
    if (passenger.created_at) {
        const date = new Date(passenger.created_at);
        createdAt = Number.isNaN(date.getTime())
            ? String(passenger.created_at)
            : date.toLocaleString("en-PH");
    }
    addDetail(grid, "Date Created", createdAt);

    details.append(grid);
    details.classList.remove("hidden");
    modal.classList.remove("hidden");
    document.getElementById("closeModalBtn")?.focus();
}

export function closeModal() {
    document.getElementById("passengerModal")?.classList.add("hidden");

    const form = document.getElementById("passengerForm");
    if (form) {
        form.reset();
        form.classList.remove("hidden");
    }

    const details = document.getElementById("passengerDetails");
    if (details) {
        details.replaceChildren();
        details.classList.add("hidden");
    }

    const editingId = document.getElementById("editingId");
    if (editingId) editingId.value = "";

    const studentFields = document.querySelectorAll(".student-field");
    studentFields.forEach(field => field.classList.add("hidden"));

    const studentId = document.getElementById("studentId");
    const enrollmentStatus = document.getElementById("enrollmentStatus");

    if (studentId) studentId.required = false;
    if (enrollmentStatus) enrollmentStatus.required = false;
}