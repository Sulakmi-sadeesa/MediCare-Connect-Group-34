document.addEventListener("DOMContentLoaded", function () {

    const API_BASE = window.MEDICARE_API_BASE_URL;

    const form = document.getElementById("form");

    const password = document.getElementById("password");

    const confirm = document.getElementById("confirm");

    const message = document.getElementById("message");

    const submit = document.getElementById("submit");

    const email = sessionStorage.getItem("resetEmail");

    const resetToken = sessionStorage.getItem("resetToken");

    // Prevent direct access without reset authorization

    if (!email || !resetToken) {

        window.location.replace("forgot-password.html");

        return;
    }

    function showMessage(text, type = "") {

        message.textContent = text;

        message.className = `reset-message ${type}`;
    }

    // SHOW / HIDE PASSWORD

    const toggleButtons = document.querySelectorAll(
        ".password-toggle"
    );

    toggleButtons.forEach(button => {

        button.addEventListener("click", function () {

            const target = document.getElementById(
                button.dataset.target
            );

            const isHidden =
                target.type === "password";

            target.type = isHidden
                ? "text"
                : "password";

            button.innerHTML = isHidden

                ? '<i class="fa-regular fa-eye-slash"></i>'

                : '<i class="fa-regular fa-eye"></i>';

            button.setAttribute(
                "aria-pressed",
                String(isHidden)
            );

            button.setAttribute(
                "aria-label",
                isHidden
                    ? "Hide password"
                    : "Show password"
            );
        });
    });

    // RESET PASSWORD

    form.addEventListener("submit", async function (event) {

        event.preventDefault();

        const newPassword = password.value;

        const confirmPassword = confirm.value;

        // Validate password

        if (newPassword.length < 8) {

            showMessage(
                "Password must contain at least 8 characters.",
                "error"
            );

            return;
        }

        if (
            new TextEncoder().encode(newPassword).length > 72
        ) {

            showMessage(
                "Password must not exceed 72 UTF-8 bytes.",
                "error"
            );

            return;
        }

        // Check password matching

        if (newPassword !== confirmPassword) {

            showMessage(
                "Passwords do not match.",
                "error"
            );

            return;
        }

        submit.disabled = true;

        submit.textContent = "Resetting Password...";

        showMessage("Please wait...");

        try {

            const response = await fetch(
                `${API_BASE}/api/auth/reset-password`,
                {
                    method: "POST",

                    headers: {
                        "Content-Type": "application/json"
                    },

                    body: JSON.stringify({
                        email: email,
                        resetToken: resetToken,
                        newPassword: newPassword
                    })
                }
            );

            if (!response.ok) {

                throw new Error(
                    "Unable to reset password. Your reset session may have expired."
                );
            }

            const data = await response.json();

            // Clear all password reset session information

            sessionStorage.removeItem("resetEmail");

            sessionStorage.removeItem("resetToken");

            sessionStorage.removeItem("otpStart");

            showMessage(
                data.message ||
                "Your password has been reset successfully!",
                "success"
            );

            alert(
                "Your password has been reset successfully!"
            );

            // Return to normal login page

            window.location.replace("login.html");

        } catch (error) {

            showMessage(
                error.message,
                "error"
            );

        } finally {

            submit.disabled = false;

            submit.innerHTML = `
                Reset Password
                <i class="fa-solid fa-arrow-right"></i>
            `;
        }
    });
});