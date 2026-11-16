
document.addEventListener("DOMContentLoaded", () => {

    // GET ELEMENTS
    const form = document.getElementById("resetPasswordForm");

    const newPassword = document.getElementById("newPassword");
    const confirmPassword = document.getElementById("confirmPassword");

    const lengthRule = document.getElementById("lengthRule");
    const uppercaseRule = document.getElementById("uppercaseRule");
    const numberRule = document.getElementById("numberRule");

    const message = document.getElementById("message");
    const resetBtn = document.getElementById("resetBtn");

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

                const input = document.getElementById(
                    button.dataset.target
                );

                const icon = button.querySelector("i");

                const show = input.type === "password";

                input.type = show ? "text" : "password";

                icon.classList.toggle("fa-eye", !show);
                icon.classList.toggle("fa-eye-slash", show);

                button.setAttribute(
                    "aria-label",
                    show ? "Hide password" : "Show password"
                );
            });

        });

    // CHECK PASSWORD RULES
    function checkRules(password) {

        const validLength = password.length >= 8;
        const validUppercase = /[A-Z]/.test(password);
        const validNumber = /[0-9]/.test(password);

        lengthRule.classList.toggle("valid", validLength);
        uppercaseRule.classList.toggle("valid", validUppercase);
        numberRule.classList.toggle("valid", validNumber);

        return validLength && validUppercase && validNumber;
    }

    // LIVE VALIDATION
    newPassword.addEventListener("input", () => {
        checkRules(newPassword.value);
        clearMessage();
    });

    confirmPassword.addEventListener("input", clearMessage);

    // DISPLAY MESSAGES
    function showMessage(text, type) {
        message.textContent = text;
        message.className = "message " + type;
    }

    function clearMessage() {
        message.textContent = "";
        message.className = "message";
    }

    // RESET PASSWORD
    form.addEventListener("submit", async (event) => {

        event.preventDefault();
        clearMessage();

        const password = newPassword.value;
        const confirm = confirmPassword.value;

        if (!password || !confirm) {
            showMessage("Please fill in all fields.", "error");
            return;
        }

        if (!checkRules(password)) {
            showMessage(
                "Password does not meet the requirements.",
                "error"
            );
            return;
        }

        if (password !== confirm) {
            showMessage(
                "Passwords do not match.",
                "error"
            );
            return;
        }

        // This endpoint must require a valid server-side
        // password reset authorization or verified reset token.
        // Being logged in alone must not bypass re-verification.

        resetBtn.disabled = true;
        resetBtn.textContent = "Resetting...";

        try {

            const response = await fetch("/api/staff/reset-password", {
                method: "POST",
                credentials: "same-origin",
                headers: {
                    "Content-Type": "application/json"
                },
                body: JSON.stringify({
                    newPassword: password
                })
            });

            let data = {};

            try {
                data = await response.json();
            } catch (error) {
                // Handle responses without JSON.
            }

            if (!response.ok) {
                throw new Error(
                    data.message || "Password reset failed."
                );
            }

            showMessage(
                "Password reset successfully!",
                "success"
            );

            form.reset();
            checkRules("");

        } catch (error) {

            showMessage(
                error.message || "Unable to connect to server.",
                "error"
            );

        } finally {

            resetBtn.disabled = false;

            resetBtn.innerHTML =
                'Reset Password <i class="fa-solid fa-arrow-right"></i>';
        }

    });

});
