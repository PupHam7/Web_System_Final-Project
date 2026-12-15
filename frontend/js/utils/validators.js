// Passenger field rules and input restrictions (shared by the add/edit form)

export const FULL_NAME_PATTERN = /^\p{L}[\p{L}\s.'’-]*$/u;
export const CONTACT_NO_PATTERN = /^\d{11}$/;
export const STUDENT_ID_PATTERN = /^PSU-\d{4}-\d{4}$/;

export const MESSAGES = {
    fullName: "Full name may only contain letters, spaces, apostrophes, periods, and hyphens.",
    contactNo: "Contact number must be exactly 11 digits (numbers only).",
    studentId: "Student ID must follow the format PSU-YYYY-NNNN (e.g. PSU-2026-0001)."
};

// Input restrictions: remove characters that can never be valid while typing or pasting.
export const sanitizeFullName = value => value.replace(/[^\p{L}\s.'’-]/gu, "");
export const sanitizeContactNo = value => value.replace(/\D/g, "").slice(0, 11);
export const sanitizeStudentId = value =>
    value.toUpperCase().replace(/[^A-Z0-9-]/g, "").slice(0, 13);

// Returns an error message, or "" when valid.
// Only new or changed values are checked, so existing records saved in an
// older format can still be edited without touching those fields.
export function validatePassengerFields(record, original = {}) {
    const changed = key => record[key] !== original[key];

    if (changed("full_name") && !FULL_NAME_PATTERN.test(record.full_name)) {
        return MESSAGES.fullName;
    }

    if (changed("contact_no") && !CONTACT_NO_PATTERN.test(record.contact_no)) {
        return MESSAGES.contactNo;
    }

    if (
        record.passenger_type === "STUDENT" &&
        changed("student_id") &&
        !STUDENT_ID_PATTERN.test(record.student_id)
    ) {
        return MESSAGES.studentId;
    }

    return "";
}