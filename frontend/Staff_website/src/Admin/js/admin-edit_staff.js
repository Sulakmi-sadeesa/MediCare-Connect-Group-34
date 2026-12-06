"use strict";

document.addEventListener("DOMContentLoaded", async () => {

    const $ = id => document.getElementById(id);

    const form = $("editStaffForm");
    const roleSelect = $("role");
    const statusSelect = $("status");
    const emailInput = $("email");
    const loginEmail = $("loginEmail");

    const submitButton =
        form.querySelector('button[type="submit"]');

    const staffId =
        new URLSearchParams(
            window.location.search
        ).get("id");

    let currentStaff = null;

    const roles = {
        RECEPTIONIST: "Receptionist",
        DOCTOR: "Doctor",
        LAB: "Lab Technician",
        PHARMACIST: "Pharmacist",
        XRAY: "X-Ray Technician",
        SCAN: "Scan Technician",
        ADMIN: "Administrator"
    };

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
            "Administrative system access subject to separately approved permissions and audit controls."
    };

    // Load Admin API

    async function loadApiHelper() {

        if (window.AdminAPI) return;

        await new Promise((resolve, reject) => {

            const script =
                document.createElement("script");

            script.src = "js/admin-api.js";

            script.onload = resolve;

            script.onerror = () => {

                reject(
                    new Error("Unable to load Admin API.")
                );
            };

            document.head.appendChild(script);
        });
    }

    // Display form messages

    function showMessage(message, type) {

        const formMessage = $("formMessage");

        formMessage.textContent = message;

        formMessage.className =
            "form-message show " + type;

        formMessage.scrollIntoView({
            behavior: "smooth",
            block: "nearest"
        });
    }

    function value(id) {

        return $(id).value.trim();
    }

    // Set form field values

    function setValue(id, value) {

        const element = $(id);

        if (!element) return;

        const fieldValue = value ?? "";

        if (element.tagName === "SELECT") {

            const exists =
                Array.from(element.options).some(
                    option => option.value === fieldValue
                );

            if (!exists) {

                element.add(
                    new Option(
                        fieldValue || "Not specified",
                        fieldValue
                    )
                );
            }
        }

        element.value = fieldValue;
    }

    // Configure form

    function setupForm() {

        roleSelect.innerHTML = "";

        Object.entries(roles).forEach(([value, label]) => {

            roleSelect.add(
                new Option(label, value)
            );
        });

        statusSelect.innerHTML = "";

        statusSelect.add(
            new Option("Active", "Active")
        );

        statusSelect.add(
            new Option("Inactive", "Inactive")
        );

        $("employeeId").readOnly = true;

        loginEmail.readOnly = true;

        $("requireMfa").checked = false;

        $("requireMfa").disabled = true;

        $("requireMfa").title =
            "Staff MFA enforcement is not implemented.";
    }

    // Update permissions

    function updatePermissions() {

        const role = roleSelect.value;

        $("permissionTitle").textContent =
            (roles[role] || "Staff") + " permissions";

        $("permissionDescription").textContent =
            permissions[role] ||
            "Select a staff role to view its access description.";
    }

    // Update status badge

    function updateStatusBadge() {

        const badge = $("summaryStatus");

        const status = statusSelect.value;

        badge.textContent = "● " + status;

        badge.className = "status-badge";

        if (status === "Inactive") {

            badge.classList.add("inactive");
        }
    }

    // Update staff summary

    function updateSummary(staff) {

        const summary =
            document.querySelector(".staff-summary");

        if (!summary) return;

        const name =
            summary.querySelector("h2");

        const description =
            summary.querySelector(".summary-top p");

        const bottom =
            summary.querySelector(".summary-bottom");

        if (name) {

            name.textContent =
                staff.fullName || "Staff member";
        }

        if (description) {

            description.textContent =
                (staff.staffId || "No Staff ID") +
                " • " +
                (roles[staff.role] || staff.role || "");
        }

        if (bottom) {

            bottom.textContent =
                (staff.department || "") +
                " • " +
                (staff.email || "");
        }
    }

    // Populate existing staff details

    function populateStaff(staff) {

        currentStaff = staff;

        setValue("employeeId", staff.staffId);

        setValue("fullName", staff.fullName);

        setValue("email", staff.email);

        setValue("loginEmail", staff.email);

        setValue("phone", staff.phone);

        setValue("dob", staff.dateOfBirth);

        setValue("gender", staff.gender);

        setValue("address", staff.address);

        setValue(
            "emergencyName",
            staff.emergencyContactName
        );

        setValue(
            "emergencyPhone",
            staff.emergencyContactNumber
        );

        setValue("startDate", staff.startDate);

        setValue("role", staff.role);

        setValue("department", staff.department);

        setValue(
            "employmentType",
            staff.employmentType
        );

        setValue("shift", staff.shift);

        setValue(
            "status",
            staff.active ? "Active" : "Inactive"
        );

        $("accountEnabled").checked =
            staff.enabled !== false;

        updateSummary(staff);

        updatePermissions();

        updateStatusBadge();
    }

    // Load existing staff record

    async function loadStaff() {

        submitButton.disabled = true;

        if (!staffId) {

            showMessage(
                "No staff member selected.",
                "error"
            );

            return;
        }

        try {

            await loadApiHelper();

            const staff = await AdminAPI.request(
                `/api/admin/staff/${encodeURIComponent(staffId)}`
            );

            populateStaff(staff);

            submitButton.disabled = false;

        } catch (error) {

            showMessage(
                error.message ||
                "Unable to load staff details.",
                "error"
            );
        }
    }

    // Validate phone number

    function isValidSriLankanPhone(phone) {

        const cleaned =
            phone.replace(/[\s()-]/g, "");

        return /^(?:07\d{8}|\+947\d{8})$/.test(cleaned);
    }

    // Save staff changes

    form.addEventListener("submit", async event => {

        event.preventDefault();

        if (!currentStaff) {

            showMessage(
                "Staff details have not been loaded.",
                "error"
            );

            return;
        }

        if (!form.reportValidity()) return;

        const phone = value("phone");

        const emergencyPhone =
            value("emergencyPhone");

        if (!isValidSriLankanPhone(phone)) {

            showMessage(
                "Please enter a valid Sri Lankan mobile number.",
                "error"
            );

            return;
        }

        if (
            emergencyPhone &&
            !isValidSriLankanPhone(emergencyPhone)
        ) {

            showMessage(
                "Please enter a valid emergency contact number.",
                "error"
            );

            return;
        }

        const staffData = {

            fullName: value("fullName"),

            email: value("email"),

            phone: phone,

            dateOfBirth: value("dob") || null,

            gender: value("gender"),

            address: value("address"),

            emergencyContactName:
                value("emergencyName"),

            emergencyContactNumber:
                emergencyPhone,

            startDate:
                value("startDate") || null,

            role: value("role"),

            department: value("department"),

            employmentType:
                value("employmentType"),

            shift: value("shift"),

            active:
                value("status") === "Active",

            enabled:
                $("accountEnabled").checked
        };

        if (currentStaff.role !== staffData.role) {

            staffData.designation =
                roles[staffData.role];
        }

        const originalContent =
            submitButton.innerHTML;

        submitButton.disabled = true;

        submitButton.textContent = "Saving...";

        try {

            const updatedStaff =
                await AdminAPI.request(
                    `/api/admin/staff/${encodeURIComponent(staffId)}`,
                    {
                        method: "PUT",
                        body: JSON.stringify(staffData)
                    }
                );

            populateStaff(updatedStaff);

            showMessage(
                "Staff details updated successfully.",
                "success"
            );

            const footer =
                document.querySelector(".form-footer p");

            if (footer) {

                footer.textContent =
                    "Staff details saved successfully.";
            }

        } catch (error) {

            showMessage(
                error.message ||
                "Unable to update staff details.",
                "error"
            );

        } finally {

            submitButton.disabled = false;

            submitButton.innerHTML =
                originalContent;
        }
    });

    // Update login email

    emailInput.addEventListener("input", () => {

        loginEmail.value =
            emailInput.value.trim();
    });

    roleSelect.addEventListener(
        "change",
        updatePermissions
    );

    statusSelect.addEventListener(
        "change",
        updateStatusBadge
    );

    // Global search shortcut

    document.addEventListener("keydown", event => {

        if (
            (event.ctrlKey || event.metaKey) &&
            event.key.toLowerCase() === "k"
        ) {

            event.preventDefault();

            const globalSearch = $("globalSearch");

            if (
                globalSearch &&
                globalSearch.offsetParent !== null
            ) {

                globalSearch.focus();
            }
        }
    });

    setupForm();

    await loadStaff();

});