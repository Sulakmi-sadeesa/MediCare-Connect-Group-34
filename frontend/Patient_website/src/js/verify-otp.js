document.addEventListener("DOMContentLoaded", function () {

    const API_BASE = window.MEDICARE_API_BASE_URL;

    const form = document.getElementById("form");

    const message = document.getElementById("message");

    const submit = document.getElementById("submit");

    const resend = document.getElementById("resend");

    const expiry = document.getElementById("expiry");

    const digits = Array.from(
        document.querySelectorAll("#digits input")
    );

    const email = sessionStorage.getItem("resetEmail");

    let sending = false;

    let verifying = false;

    // Prevent access without a password reset request
    if (!email || !sessionStorage.getItem("otpStart")) {

        window.location.replace("forgot-password.html");

        return;
    }

    function showMessage(text, type = "") {

        message.textContent = text;

        message.className = `reset-message ${type}`;
    }

    // API REQUEST FUNCTION

    async function api(path, data) {

        const response = await fetch(
            `${API_BASE}/api/auth/${path}`,
            {
                method: "POST",

                headers: {
                    "Content-Type": "application/json"
                },

                body: JSON.stringify(data)
            }
        );

        if (!response.ok) {

            if (response.status === 503) {

                throw new Error(
                    "Email service unavailable. Try again later."
                );
            }

            throw new Error(
                "Invalid or expired verification code. Please try again."
            );
        }

        return response.json();
    }

    // OTP INPUT HANDLING

    digits.forEach((input, index) => {

        input.addEventListener("input", function () {

            input.value = input.value

                .replace(/[^0-9]/g, "")

                .slice(0, 1);

            if (input.value && index < digits.length - 1) {

                digits[index + 1].focus();
            }
        });

        // Backspace navigation

        input.addEventListener("keydown", function (event) {

            if (
                event.key === "Backspace" &&
                !input.value &&
                index > 0
            ) {

                digits[index - 1].focus();
            }

            if (
                event.key === "ArrowLeft" &&
                index > 0
            ) {

                digits[index - 1].focus();
            }

            if (
                event.key === "ArrowRight" &&
                index < digits.length - 1
            ) {

                digits[index + 1].focus();
            }
        });

        // Paste complete OTP

        input.addEventListener("paste", function (event) {

            const code = event.clipboardData

                .getData("text")

                .trim();

            if (/^\d{6}$/.test(code)) {

                event.preventDefault();

                digits.forEach((digit, position) => {

                    digit.value = code[position];
                });

                digits[5].focus();
            }
        });
    });

    // OTP COUNTDOWN TIMER

    function updateTimer() {

        const startTime = Number(
            sessionStorage.getItem("otpStart")
        );

        const elapsed = Math.max(
            0,
            Math.floor(
                (Date.now() - startTime) / 1000
            )
        );

        const remaining = Math.max(
            0,
            300 - elapsed
        );

        const resendRemaining = Math.max(
            0,
            60 - elapsed
        );

        const minutes = Math.floor(remaining / 60);

        const seconds = String(
            remaining % 60
        ).padStart(2, "0");

        if (remaining > 0) {

            expiry.textContent =
                `Code expires in ${minutes}:${seconds}`;

            expiry.style.color = "#687b99";

        } else {

            expiry.textContent =
                "Verification code has expired.";

            expiry.style.color = "#d62828";
        }

        submit.disabled =
            verifying || sending || remaining === 0;

        resend.disabled =
            sending || verifying || resendRemaining > 0;

        if (sending) {

            resend.textContent = "Sending...";

        } else if (resendRemaining > 0) {

            resend.textContent =
                `Resend OTP in ${resendRemaining}s`;

        } else {

            resend.textContent = "Resend OTP";
        }
    }

    updateTimer();

    setInterval(updateTimer, 1000);

    // RESEND OTP

    resend.addEventListener("click", async function () {

        if (sending || verifying || resend.disabled) {
            return;
        }

        sending = true;

        updateTimer();

        showMessage("Requesting a new verification code...");

        try {

            const data = await api(
                "forgot-password",
                {
                    email: email
                }
            );

            sessionStorage.setItem(
                "otpStart",
                String(Date.now())
            );

            sessionStorage.removeItem("resetToken");

            digits.forEach(input => {

                input.value = "";
            });

            digits[0].focus();

            showMessage(
                data.message ||
                "If registered, check your email for a code.",
                "success"
            );

        } catch (error) {

            showMessage(
                error.message,
                "error"
            );

        } finally {

            sending = false;

            updateTimer();
        }
    });

    // VERIFY OTP

    form.addEventListener("submit", async function (event) {

        event.preventDefault();

        if (verifying || sending || submit.disabled) {
            return;
        }

        const otp = digits.map(input => {

            return input.value;

        }).join("");

        if (!/^\d{6}$/.test(otp)) {

            showMessage(
                "Please enter all six digits.",
                "error"
            );

            return;
        }

        verifying = true;

        updateTimer();

        submit.textContent = "Verifying...";

        showMessage("Verifying your code...");

        try {

            const data = await api(
                "verify-reset-otp",
                {
                    email: email,
                    otp: otp
                }
            );

            if (!data.resetToken) {

                throw new Error(
                    "Reset authorization was not received."
                );
            }

            // Store short-lived reset authorization
            sessionStorage.setItem(
                "resetToken",
                data.resetToken
            );

            showMessage(
                "Email verified successfully!",
                "success"
            );

            // Navigate to Reset Password page
            window.location.replace("reset-password.html");

        } catch (error) {

            showMessage(
                error.message,
                "error"
            );

        } finally {

            verifying = false;

            submit.innerHTML = `
                Verify OTP
                <i class="fa-solid fa-arrow-right"></i>
            `;

            updateTimer();
        }
    });

    digits[0].focus();
});