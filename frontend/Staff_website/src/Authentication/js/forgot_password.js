document.addEventListener("DOMContentLoaded", () => {
    const apiBaseUrl = window.MEDICARE_API_BASE_URL || "http://localhost:8080";
    const form = document.getElementById("forgotPasswordForm");
    const accountStep = document.getElementById("accountStep");
    const otpStep = document.getElementById("otpStep");
    const passwordStep = document.getElementById("passwordStep");
    const staffIdInput = document.getElementById("staffId");
    const otpInput = document.getElementById("otpCode");
    const newPasswordInput = document.getElementById("newPassword");
    const confirmPasswordInput = document.getElementById("confirmPassword");
    const submitButton = document.getElementById("resetButton");
    const submitLabel = document.getElementById("submitLabel");
    const resendButton = document.getElementById("resendOtp");
    const message = document.getElementById("message");

    let challengeId = null;
    let resetToken = null;
    let step = "account";

    function showMessage(text, type) {
        message.textContent = text;
        message.className = `message show ${type}`;
    }

    function setBusy(busy, label) {
        submitButton.disabled = busy;
        submitLabel.textContent = label;
    }

    async function postJson(path, body) {
        const response = await fetch(`${apiBaseUrl}${path}`, {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify(body)
        });
        const data = await response.json().catch(() => ({}));
        if (!response.ok) {
            throw new Error(data.message || data.error || "Request failed.");
        }
        return data;
    }

    function advance(nextStep) {
        step = nextStep;
        accountStep.hidden = step !== "account";
        otpStep.hidden = step !== "otp";
        passwordStep.hidden = step !== "password";
        staffIdInput.disabled = step !== "account";
        otpInput.disabled = step !== "otp";
        newPasswordInput.disabled = step !== "password";
        confirmPasswordInput.disabled = step !== "password";
        submitLabel.textContent = {
            account: "Send Verification Code",
            otp: "Verify Code",
            password: "Reset Password"
        }[step];
        if (step === "otp") otpInput.focus();
        if (step === "password") newPasswordInput.focus();
    }

    form.addEventListener("submit", async event => {
        event.preventDefault();
        message.textContent = "";
        message.className = "message";

        if (step === "password") {
            if (newPasswordInput.value.length < 6
                    || newPasswordInput.value.length > 72) {
                showMessage("Use a password between 6 and 72 characters.", "error");
                newPasswordInput.focus();
                return;
            }
            if (newPasswordInput.value !== confirmPasswordInput.value) {
                showMessage("The passwords do not match.", "error");
                confirmPasswordInput.focus();
                return;
            }
        }

        const initialLabel = submitLabel.textContent;
        setBusy(true, step === "account"
            ? "Sending..."
            : step === "otp" ? "Verifying..." : "Updating...");

        try {
            if (step === "account") {
                const result = await postJson(
                    "/api/auth/staff/password-reset/request",
                    { identifier: staffIdInput.value.trim() }
                );
                challengeId = result.challengeId;
                showMessage(result.message, "success");
                advance("otp");
            } else if (step === "otp") {
                const result = await postJson(
                    "/api/auth/password-reset/verify",
                    { challengeId, code: otpInput.value.trim() }
                );
                resetToken = result.resetToken;
                showMessage("Code verified. Choose a new password.", "success");
                advance("password");
            } else {
                await postJson("/api/auth/password-reset/confirm", {
                    challengeId,
                    resetToken,
                    newPassword: newPasswordInput.value
                });
                showMessage("Password reset successfully. Returning to login...", "success");
                setTimeout(() => {
                    window.location.href = "index.html";
                }, 1200);
            }
        } catch (error) {
            showMessage(error instanceof TypeError
                ? "Cannot reach the backend. Start it at http://localhost:8080 and make sure this page is served from an allowed website origin."
                : error.message || "Unable to contact the server.", "error");
        } finally {
            submitButton.disabled = false;
            if (step === "account") submitLabel.textContent = initialLabel;
        }
    });

    resendButton.addEventListener("click", async () => {
        if (!challengeId) return;
        resendButton.disabled = true;
        try {
            const result = await postJson("/api/auth/password-reset/resend", {
                challengeId
            });
            showMessage(result.message, "success");
        } catch (error) {
            showMessage(error instanceof TypeError
                ? "Cannot reach the backend at http://localhost:8080."
                : error.message || "Unable to resend the code.", "error");
        } finally {
            resendButton.disabled = false;
        }
    });
});
