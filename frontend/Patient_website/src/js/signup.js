document.addEventListener("DOMContentLoaded", () => {
    const apiBaseUrl = window.MEDICARE_API_BASE_URL || "http://localhost:8080";
    const form = document.getElementById("signupForm");
    const message = document.getElementById("formMessage");
    const submitButton = form.querySelector('button[type="submit"]');

    function showMessage(text, color) {
        message.textContent = text;
        message.style.color = color || "";
    }

    form.addEventListener("submit", async event => {
        event.preventDefault();

        const name = document.getElementById("fullName").value.trim();
        const email = document.getElementById("email").value.trim();
        const phone = document.getElementById("phone").value.replace(/\s/g, "");
        const password = document.getElementById("password").value;
        const confirmPassword = document.getElementById("confirmPassword").value;

        if (!/^07[0-9]{8}$/.test(phone)) {
            showMessage("Enter a valid 10-digit Sri Lankan mobile number.", "red");
            return;
        }

        if (!/^(?=.*[A-Za-z])(?=.*\d).{8,}$/.test(password)) {
            showMessage("Password must have at least 8 characters, including a letter and a number.", "red");
            return;
        }

        if (password !== confirmPassword) {
            showMessage("Passwords do not match.", "red");
            return;
        }

        if (!document.getElementById("agreeTerms").checked) {
            showMessage("Please agree to the Terms of Service and Privacy Policy.", "red");
            return;
        }

        submitButton.disabled = true;
        submitButton.textContent = "Creating account...";
        showMessage("Connecting to server...", "#2563eb");

        try {
            const response = await fetch(`${apiBaseUrl}/api/auth/register`, {
                method: "POST",
                headers: { "Content-Type": "application/json" },
                body: JSON.stringify({ fullName: name, email, phone, password })
            });
            const body = await response.text();
            let data = {};
            if (body) {
                try {
                    data = JSON.parse(body);
                } catch {
                    throw new Error("The server returned an invalid response.");
                }
            }

            if (!response.ok) {
                throw new Error(data.message || data.error || `Registration failed (${response.status}).`);
            }

            showMessage("Account created successfully. Redirecting to login...", "green");
            window.setTimeout(() => {
                window.location.href = "login.html";
            }, 1200);
        } catch (error) {
            console.error("Signup failed:", error);
            showMessage(
                error instanceof TypeError
                    ? `Unable to reach the API at ${apiBaseUrl}. Check that the backend is running and that CORS allows this page's origin.`
                    : error.message || "Registration failed. Please try again.",
                "red"
            );
        } finally {
            submitButton.disabled = false;
            submitButton.textContent = "Create Account →";
        }
    });
});

function togglePassword(id, button) {
    const input = document.getElementById(id);
    const icon = button.querySelector("i");
    const isHidden = input.type === "password";
    input.type = isHidden ? "text" : "password";
    icon.className = isHidden ? "fa-regular fa-eye-slash" : "fa-regular fa-eye";
}
