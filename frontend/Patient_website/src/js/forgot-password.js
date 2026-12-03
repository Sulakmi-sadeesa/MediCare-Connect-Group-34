document.addEventListener("DOMContentLoaded", () => {
    const apiBaseUrl = window.MEDICARE_API_BASE_URL || "http://localhost:8080";
    const form = document.getElementById("forgotPasswordForm");
    const accountStep = document.getElementById("accountStep");
    const otpStep = document.getElementById("otpStep");
    const passwordStep = document.getElementById("passwordStep");
    const identifierInput = document.getElementById("identifier");
    const otpInput = document.getElementById("otpCode");
    const newPasswordInput = document.getElementById("newPassword");
    const confirmPasswordInput = document.getElementById("confirmPassword");
    const submitButton = document.getElementById("submitButton");
    const submitLabel = document.getElementById("submitLabel");
    const resendButton = document.getElementById("resendOtp");
    const message = document.getElementById("message");

    const labels = {
        account: "Send Verification Code",
        otp: "Verify Code",
        password: "Reset Password"
    };

    let challengeId = null;
    let resetToken = null;
    let step = "account";
    let completed = false;

    function showMessage(text, type = "") {
        message.textContent = text;
        message.className = `reset-message${type ? ` ${type}` : ""}`;
    }

    async function postJson(path, body) {
        const response = await fetch(`${apiBaseUrl}${path}`, {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify(body)
        });
        const data = await response.json().catch(() => ({}));

        if (!response.ok) {
            const error = new Error(data.message || data.error || "Request failed.");
            error.status = response.status;
            throw error;
        }

        return data;
    }

    function advance(nextStep) {
        step = nextStep;
        accountStep.hidden = step !== "account";
        otpStep.hidden = step !== "otp";
        passwordStep.hidden = step !== "password";
        identifierInput.disabled = step !== "account";
        otpInput.disabled = step !== "otp";
        newPasswordInput.disabled = step !== "password";
        confirmPasswordInput.disabled = step !== "password";
        submitLabel.textContent = labels[step];
        if (step === "otp") otpInput.focus();
        if (step === "password") newPasswordInput.focus();
    }

    function showRequestError(error, fallback) {
        if (error instanceof TypeError) {
            showMessage(
                "We could not reach the service. Check your connection and try again.",
                "error"
            );
        } else if (error.status === 503) {
            showMessage(
                "Password recovery is temporarily unavailable. Please contact the clinic for help.",
                "error"
            );
        } else {
            showMessage(error.message || fallback, "error");
        }
    }

    form.addEventListener("submit", async event => {
        event.preventDefault();
        showMessage("");

        if (step === "account" && !identifierInput.value.trim()) {
            showMessage("Enter the account details registered with the clinic.", "error");
            identifierInput.focus();
            return;
        }

        if (step === "otp" && !/^\d{6}$/.test(otpInput.value.trim())) {
            showMessage("Enter the 6-digit code sent to your mobile number.", "error");
            otpInput.focus();
            return;
        }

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

        submitButton.disabled = true;
        submitLabel.textContent = step === "account"
            ? "Sending..."
            : step === "otp" ? "Verifying..." : "Updating...";

        try {
            if (step === "account") {
                const result = await postJson("/api/auth/password-reset/request", {
                    identifier: identifierInput.value.trim()
                });
                challengeId = result.challengeId;
                showMessage(
                    result.message || "If the account is eligible, a code has been sent.",
                    "success"
                );
                advance("otp");
            } else if (step === "otp") {
                const result = await postJson("/api/auth/password-reset/verify", {
                    challengeId,
                    code: otpInput.value.trim()
                });
                resetToken = result.resetToken;
                showMessage("Code verified. Choose a new password.", "success");
                advance("password");
            } else {
                await postJson("/api/auth/password-reset/confirm", {
                    challengeId,
                    resetToken,
                    newPassword: newPasswordInput.value
                });
                completed = true;
                submitLabel.textContent = "Password updated";
                showMessage("Password reset successfully. Returning to login...", "success");
                window.setTimeout(() => {
                    window.location.href = "login.html";
                }, 1200);
            }
        } catch (error) {
            showRequestError(error, "Unable to reset your password. Please try again.");
        } finally {
            if (!completed) {
                submitButton.disabled = false;
                submitLabel.textContent = labels[step];
            }
        }
    });

    otpInput.addEventListener("input", () => {
        otpInput.value = otpInput.value.replace(/\D/g, "").slice(0, 6);
        showMessage("");
    });

    resendButton.addEventListener("click", async () => {
        if (!challengeId || resendButton.disabled) return;

        resendButton.disabled = true;
        showMessage("");
        try {
            const result = await postJson("/api/auth/password-reset/resend", {
                challengeId
            });
            showMessage(result.message || "If the account is eligible, a new code has been sent.", "success");
        } catch (error) {
            showRequestError(error, "Unable to resend the code. Please try again.");
        } finally {
            resendButton.disabled = false;
        }
    });

    advance("account");
});
