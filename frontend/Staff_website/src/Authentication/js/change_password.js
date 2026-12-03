document.addEventListener("DOMContentLoaded", () => {
    const apiBaseUrl = window.MEDICARE_API_BASE_URL || "http://localhost:8080";

    // ELEMENTS
    const form = document.getElementById("changePasswordForm");

    const currentPassword =
        document.getElementById("currentPassword");

    const newPassword =
        document.getElementById("newPassword");

    const confirmPassword =
        document.getElementById("confirmPassword");

    const message = document.getElementById("message");
    const updateBtn = document.getElementById("updateBtn");

    const lengthRule = document.getElementById("lengthRule");
    const uppercaseRule = document.getElementById("uppercaseRule");
    const numberRule = document.getElementById("numberRule");

    // MOBILE NAVIGATION
    const menuToggle = document.getElementById("menuToggle");
    const topNav = document.getElementById("topNav");

    menuToggle.addEventListener("click", () => {
        topNav.classList.toggle("open");
    });

    // SHOW / HIDE PASSWORD
    document.querySelectorAll(".toggle-password")
        .forEach(button => {

            button.addEventListener("click", () => {

                const inputId = button.dataset.target;
                const input = document.getElementById(inputId);
                const icon = button.querySelector("i");

                const isHidden = input.type === "password";

                input.type = isHidden ? "text" : "password";

                icon.classList.toggle("fa-eye", !isHidden);
                icon.classList.toggle("fa-eye-slash", isHidden);

                button.setAttribute(
                    "aria-label",
                    isHidden ? "Hide password" : "Show password"
                );
            });
        });

    // PASSWORD RULES
    function checkPasswordRules(password) {

        const rules = {
            length: password.length >= 8,
            uppercase: /[A-Z]/.test(password),
            number: /[0-9]/.test(password)
        };

        lengthRule.classList.toggle("valid", rules.length);
        uppercaseRule.classList.toggle("valid", rules.uppercase);
        numberRule.classList.toggle("valid", rules.number);

        return Object.values(rules).every(Boolean);
    }

    // LIVE PASSWORD VALIDATION
    newPassword.addEventListener("input", () => {
        checkPasswordRules(newPassword.value);
        clearMessage();
    });

    // DISPLAY MESSAGE
    function showMessage(text, type) {
        message.textContent = text;
        message.className = "message " + type;
    }

    function clearMessage() {
        message.textContent = "";
        message.className = "message";
    }

    // CHANGE PASSWORD
    form.addEventListener("submit", async (event) => {

        event.preventDefault();
        clearMessage();

        const current = currentPassword.value;
        const newPass = newPassword.value;
        const confirm = confirmPassword.value;

        // CHECK EMPTY FIELDS
        if (!current || !newPass || !confirm) {
            showMessage("Please fill in all password fields.", "error");
            return;
        }

        // CHECK PASSWORD RULES
        if (!checkPasswordRules(newPass)) {
            showMessage(
                "New password does not meet the requirements.",
                "error"
            );
            return;
        }

        // CHECK MATCHING PASSWORDS
        if (newPass !== confirm) {
            showMessage(
                "New password and confirmation do not match.",
                "error"
            );
            return;
        }

        // CHECK OLD AND NEW PASSWORD
        if (current === newPass) {
            showMessage(
                "New password must be different from your current password.",
                "error"
            );
            return;
        }

        // BACKEND REQUEST
        // Requires an authenticated Spring Boot endpoint.
        // Never store passwords in localStorage.

        const token = sessionStorage.getItem("medicare_token") ||
            localStorage.getItem("medicare_token");
        if (!token) {
            showMessage("Please sign in again before changing your password.", "error");
            updateBtn.disabled = false;
            updateBtn.innerHTML =
                'Update Password <i class="fa-solid fa-arrow-right"></i>';
            return;
        }

        updateBtn.disabled = true;
        updateBtn.textContent = "Updating...";

        try {

            const response = await fetch(`${apiBaseUrl}/api/staff/change-password`, {
                method: "POST",
                headers: {
                    "Content-Type": "application/json",
                    Authorization: `Bearer ${token}`
                },
                body: JSON.stringify({
                    currentPassword: current,
                    newPassword: newPass
                })
            });

            let data = {};

            try {
                data = await response.json();
            } catch (error) {
                // Response may not contain JSON.
            }

            if (!response.ok) {
                throw new Error(
                    data.message || data.error || "Unable to update password."
                );
            }

            showMessage(
                "Password updated successfully!",
                "success"
            );

            form.reset();
            checkPasswordRules("");

        } catch (error) {

            showMessage(
                error.message || "Server error. Please try again.",
                "error"
            );

        } finally {

            updateBtn.disabled = false;
            updateBtn.innerHTML =
                'Update Password <i class="fa-solid fa-arrow-right"></i>';
        }

    });

});
