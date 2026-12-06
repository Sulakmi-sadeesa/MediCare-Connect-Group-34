document.addEventListener("DOMContentLoaded", function () {

    const form = document.getElementById("form");

    const emailInput = document.getElementById("email");

    const message = document.getElementById("message");

    const submit = document.getElementById("submit");

    const API_BASE = window.MEDICARE_API_BASE_URL;

    function showMessage(text, type = "") {

        message.textContent = text;

        message.className = `reset-message ${type}`;
    }

    form.addEventListener("submit", async function (event) {

        event.preventDefault();

        const email = emailInput.value.trim();

        if (!email) {

            showMessage(
                "Please enter your registered email address.",
                "error"
            );

            return;
        }

        submit.disabled = true;

        submit.textContent = "Sending OTP...";

        showMessage("Please wait...");

        try {

            const response = await fetch(
                `${API_BASE}/api/auth/forgot-password`,
                {
                    method: "POST",

                    headers: {
                        "Content-Type": "application/json"
                    },

                    body: JSON.stringify({
                        email: email
                    })
                }
            );

            if (!response.ok) {

                if (response.status === 503) {

                    throw new Error(
                        "Email service unavailable. Please try again later."
                    );
                }

                throw new Error(
                    "Unable to process your request."
                );
            }

            const data = await response.json();

            // Clear previous reset authorization
            sessionStorage.removeItem("resetToken");

            sessionStorage.setItem(
                "resetEmail",
                email
            );

            sessionStorage.setItem(
                "otpStart",
                String(Date.now())
            );

            showMessage(
                data.message ||
                "Please check your email for a verification code.",
                "success"
            );

            // Navigate to OTP verification page
            window.location.href = "verify-otp.html";

        } catch (error) {

            showMessage(
                error.message,
                "error"
            );

        } finally {

            submit.disabled = false;

            submit.innerHTML = `
                Send OTP
                <i class="fa-solid fa-arrow-right"></i>
            `;
        }
    });
});