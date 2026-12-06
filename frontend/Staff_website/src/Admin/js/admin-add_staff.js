"use strict";

document.addEventListener("DOMContentLoaded", () => {

    const $ = id => document.getElementById(id);

    const form = $("addStaffForm");
    const startDate = $("startDate");
    const roleSelect = $("role");
    const emailInput = $("email");
    const loginEmail = $("loginEmail");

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

    // Set default employment start date

    function setStartDate() {

        const dateParts = new Intl.DateTimeFormat("en-CA", {
            year: "numeric",
            month: "2-digit",
            day: "2-digit",
            timeZone: "Asia/Colombo"
        }).formatToParts(new Date());

        const datePart = type =>
            dateParts.find(part => part.type === type).value;

        startDate.value =
            `${datePart("year")}-${datePart("month")}-${datePart("day")}`;
    }

    // Update role permissions

    function updatePermissions() {

        const role = roleSelect.value;

        const roleLabel =
            roleSelect.options[roleSelect.selectedIndex]?.text ||
            "Staff";

        $("permissionTitle").textContent =
            roleLabel + " permissions";

        $("permissionDescription").textContent =
            permissions[role] ||
            "Select a staff role to view its access description.";
    }

    roleSelect.addEventListener(
        "change",
        updatePermissions
    );

    // Update login email

    emailInput.addEventListener("input", () => {

        loginEmail.value =
            emailInput.value.trim() ||
            "Use staff email address";
    });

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

    function isValidSriLankanPhone(phone) {

        const cleaned =
            phone.replace(/[\s()-]/g, "");

        return /^(?:\+947|07)\d{8}$/.test(cleaned);
    }

    // Create staff account

    form.addEventListener("submit", async event => {

        event.preventDefault();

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
                "Please enter a valid emergency mobile number.",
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

            designation:
                roleSelect.options[
                    roleSelect.selectedIndex
                ].text,

            employmentType:
                value("employmentType"),

            shift: value("shift"),

            active:
                value("status") === "Active"
        };

        const submitButton =
            form.querySelector('button[type="submit"]');

        const originalContent =
            submitButton.innerHTML;

        submitButton.disabled = true;

        submitButton.textContent = "Creating...";

        try {

            const created =
                await AdminAPI.createStaff(staffData);

            showMessage(
                `Staff account created successfully. Staff ID: ${created.staffId}`,
                "success"
            );

            AdminAPI.showGeneratedCredential(created);

            form.reset();

            setStartDate();

            loginEmail.value =
                "Use staff email address";

            updatePermissions();

        } catch (error) {

            showMessage(
                error.message ||
                "Unable to create the staff account.",
                "error"
            );

        } finally {

            submitButton.disabled = false;

            submitButton.innerHTML =
                originalContent;
        }
    });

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

    setStartDate();

    updatePermissions();

});