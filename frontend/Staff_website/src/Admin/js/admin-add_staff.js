document.addEventListener("DOMContentLoaded", () => {

    // =====================================
    // DATE
    // =====================================

    const now = new Date();

    // Default employment start date: today
    const startDate = document.getElementById("startDate");

    const dateParts = new Intl.DateTimeFormat("en-CA", {
        year: "numeric",
        month: "2-digit",
        day: "2-digit",
        timeZone: "Asia/Colombo"
    }).formatToParts(now);

    const datePart = type =>
        dateParts.find(part => part.type === type).value;

    startDate.value =
        `${datePart("year")}-${datePart("month")}-${datePart("day")}`;

    // =====================================
    // ROLE PERMISSIONS DESCRIPTION
    // =====================================

    const roleSelect = document.getElementById("role");
    const permissionTitle = document.getElementById("permissionTitle");
    const permissionDescription =
        document.getElementById("permissionDescription");

    const permissions = {
        RECEPTIONIST:
            "Register patients, manage appointments and queues. No clinical editing or account administration.",

        DOCTOR:
            "Access assigned patient records, appointments and clinical documentation according to authorised clinical duties.",

        LAB:
            "Manage authorised laboratory workflows and report preparation. No administrative account access.",

        PHARMACIST:
            "Manage authorised pharmacy inventory and prescription dispensing workflows.",

        XRAY:
            "Manage authorised X-ray workflows and diagnostic report preparation.",

        SCAN:
            "Manage authorised scan workflows and diagnostic report preparation.",

        ADMIN:
            "Administrative system access subject to separately approved permissions and audit controls.",
    };

    function updatePermissions() {
        const role = roleSelect.value;

        const roleLabel =
            roleSelect.options[roleSelect.selectedIndex]?.text || "Staff";
        permissionTitle.textContent = roleLabel + " permissions";

        permissionDescription.textContent =
            permissions[role] ||
            "Select a staff role to view its access description.";
    }

    roleSelect.addEventListener("change", updatePermissions);
    updatePermissions();

    // =====================================
    // LOGIN EMAIL
    // =====================================

    const emailInput = document.getElementById("email");
    const loginEmail = document.getElementById("loginEmail");

    emailInput.addEventListener("input", () => {
        loginEmail.value =
            emailInput.value.trim() || "Use staff email address";
    });

    // =====================================
    // FORM VALIDATION
    // =====================================

    const form = document.getElementById("addStaffForm");
    const formMessage = document.getElementById("formMessage");

    function showMessage(message, type) {
        formMessage.textContent = message;
        formMessage.className = "form-message show " + type;
        formMessage.scrollIntoView({
            behavior: "smooth",
            block: "nearest"
        });
    }

    function isValidSriLankanPhone(phone) {
    const cleaned = phone.replace(/[\s()-]/g, "");
    return /^(?:\+947|07)\d{8}$/.test(cleaned);
}

    // =====================================
    // CREATE STAFF
    // =====================================

    form.addEventListener("submit", async event => {
        event.preventDefault();

        if (!form.reportValidity()) return;

        const fullName =
            document.getElementById("fullName").value.trim();

        const email =
            document.getElementById("email").value.trim();

        const phone =
            document.getElementById("phone").value.trim();

        const emergencyPhone =
            document.getElementById("emergencyPhone").value.trim();

        if (!isValidSriLankanPhone(phone)) {
            showMessage(
                "Please enter a valid Sri Lankan mobile number, such as 0771234567 or +94771234567.",
                "error"
            );
            return;
        }

        if (emergencyPhone &&
            !isValidSriLankanPhone(emergencyPhone)) {
            showMessage(
                "Please enter a valid emergency mobile number.",
                "error"
            );
            return;
        }

        const role = document.getElementById("role").value;
        const staffData = {
            fullName,
            email,
            phone,
            role,
            department:
                document.getElementById("department").value,
            designation:
                roleSelect.options[roleSelect.selectedIndex].text,
            active:
                document.getElementById("status").value === "Active"
        };

        const submitButton = form.querySelector('button[type="submit"]');
        submitButton.disabled = true;

        try {
            const created = await AdminAPI.createStaff(staffData);
            showMessage(
                "Staff account created. Copy the generated password from the one-time dialog.",
                "success"
            );
            AdminAPI.showGeneratedCredential(created);
            form.reset();
            startDate.value =
                `${datePart("year")}-${datePart("month")}-${datePart("day")}`;
            loginEmail.value = "Use staff email address";
            updatePermissions();
        } catch (error) {
            showMessage(
                error.message || "Unable to create the staff account.",
                "error"
            );
        } finally {
            submitButton.disabled = false;
        }
    });

    // =====================================
    // GLOBAL SEARCH SHORTCUT
    // =====================================

    const globalSearch = document.getElementById("globalSearch");

    document.addEventListener("keydown", event => {
        if ((event.ctrlKey || event.metaKey) &&
            event.key.toLowerCase() === "k") {

            event.preventDefault();

            if (globalSearch.offsetParent !== null) {
                globalSearch.focus();
            }
        }
    });

});
