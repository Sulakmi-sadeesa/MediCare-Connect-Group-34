
// ============================================
// MEDICARE CONNECT - EDIT STAFF
// ============================================

document.addEventListener("DOMContentLoaded", () => {

    // =====================================
    // SIDEBAR
    // =====================================

    const sidebar = document.getElementById("sidebar");
    const menuToggle = document.getElementById("menuToggle");
    const overlay = document.getElementById("sidebarOverlay");

    function closeSidebar() {
        sidebar.classList.remove("open");
        overlay.classList.remove("show");
    }

    menuToggle.addEventListener("click", () => {
        sidebar.classList.toggle("open");
        overlay.classList.toggle("show");
    });

    overlay.addEventListener("click", closeSidebar);

    document.addEventListener("keydown", event => {
        if (event.key === "Escape") closeSidebar();
    });

    // =====================================
    // CURRENT DATE
    // =====================================

    const now = new Date();

    document.getElementById("currentDate").textContent =
        new Intl.DateTimeFormat("en-GB", {
            weekday: "short",
            day: "2-digit",
            month: "short",
            year: "numeric",
            timeZone: "Asia/Colombo"
        }).format(now) + " • Asia/Colombo";

    // =====================================
    // ROLE PERMISSIONS
    // =====================================

    const roleSelect = document.getElementById("role");
    const permissionTitle = document.getElementById("permissionTitle");
    const permissionDescription =
        document.getElementById("permissionDescription");

    const permissions = {
        "Receptionist":
            "Register patients, manage appointments and queues. No clinical editing or account administration.",

        "Doctor":
            "Access assigned patient records, appointments and clinical documentation according to authorised clinical duties.",

        "Nurse":
            "Access assigned patient care information and nursing workflows within authorised departments.",

        "Lab Technician":
            "Manage authorised laboratory workflows and report preparation. No administrative account access.",

        "Pharmacist":
            "Manage authorised pharmacy inventory and prescription dispensing workflows.",

        "Administrator":
            "Administrative system access subject to separately approved permissions and audit controls.",

        "Other":
            "Permissions must be reviewed and assigned by an authorised administrator."
    };

    function updatePermissions() {
        const role = roleSelect.value;

        permissionTitle.textContent =
            (role || "Staff") + " permissions";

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
        loginEmail.value = emailInput.value.trim();
    });

    // =====================================
    // EMPLOYMENT STATUS BADGE
    // =====================================

    const statusSelect = document.getElementById("status");
    const statusBadge = document.getElementById("summaryStatus");

    function updateStatusBadge() {
        const status = statusSelect.value;

        statusBadge.textContent = "● " + status;

        statusBadge.className = "status-badge";

        if (status === "Inactive") {
            statusBadge.classList.add("inactive");
        } else if (status !== "Active") {
            statusBadge.classList.add("pending");
        }
    }

    statusSelect.addEventListener("change", updateStatusBadge);

    // =====================================
    // FORM VALIDATION
    // =====================================

    const form = document.getElementById("editStaffForm");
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
        return /^(?:\+94|0)7\d{8}$/.test(cleaned);
    }

    // =====================================
    // SAVE STAFF CHANGES
    // =====================================

    form.addEventListener("submit", event => {
        event.preventDefault();

        if (!form.reportValidity()) return;

        const phone =
            document.getElementById("phone").value.trim();

        const emergencyPhone =
            document.getElementById("emergencyPhone").value.trim();

        if (!isValidSriLankanPhone(phone)) {
            showMessage(
                "Please enter a valid Sri Lankan mobile number.",
                "error"
            );
            return;
        }

        if (emergencyPhone &&
            !isValidSriLankanPhone(emergencyPhone)) {
            showMessage(
                "Please enter a valid emergency contact number.",
                "error"
            );
            return;
        }

        const staffData = {
            employeeId:
                document.getElementById("employeeId").value,

            fullName:
                document.getElementById("fullName").value.trim(),

            email:
                document.getElementById("email").value.trim(),

            phone,

            dateOfBirth:
                document.getElementById("dob").value || null,

            gender:
                document.getElementById("gender").value,

            address:
                document.getElementById("address").value.trim(),

            emergencyContactName:
                document.getElementById("emergencyName").value.trim(),

            emergencyContactNumber: emergencyPhone,

            startDate:
                document.getElementById("startDate").value,

            role:
                document.getElementById("role").value,

            department:
                document.getElementById("department").value,

            employmentType:
                document.getElementById("employmentType").value,

            shift:
                document.getElementById("shift").value,

            employmentStatus:
                document.getElementById("status").value,

            accountEnabled:
                document.getElementById("accountEnabled").checked,

            requireMfa:
                document.getElementById("requireMfa").checked
        };

        // FRONTEND DEMO ONLY.
        // Backend integration should securely update the
        // existing staff record using its immutable employee ID.
        // Role, department and account access changes must
        // be authorised and audited on the server.

        console.log("Staff form validated (demo only).");

        showMessage(
            "Staff changes validated. Connect the backend to save these changes permanently.",
            "success"
        );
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
