const API_BASE_URL = "http://localhost:8080";

// MOBILE MENU

const loginMenuBtn = document.getElementById("menuBtn");
const loginNavLinks = document.getElementById("navLinks");

if (loginMenuBtn && loginNavLinks) {
    loginMenuBtn.addEventListener("click", function () {
        const isOpen = loginNavLinks.classList.toggle("open");

        loginMenuBtn.textContent = isOpen ? "✕" : "☰";
        loginMenuBtn.setAttribute(
            "aria-expanded",
            String(isOpen)
        );
    });
}

// SHOW / HIDE PASSWORD

const passwordInput = document.getElementById("password");
const togglePassword = document.getElementById("togglePassword");

if (passwordInput && togglePassword) {
    togglePassword.addEventListener("click", function () {
        const isHidden = passwordInput.type === "password";

        passwordInput.type = isHidden ? "text" : "password";

        togglePassword.setAttribute(
            "aria-label",
            isHidden ? "Hide password" : "Show password"
        );
    });
}

// LOGIN FORM

const loginForm = document.getElementById("loginForm");
const loginMessage = document.getElementById("loginMessage");

function showLoginMessage(text, color = "red") {
    if (loginMessage) {
        loginMessage.style.color = color;
        loginMessage.textContent = text;
    }
}

if (loginForm) {
    loginForm.addEventListener("submit", async function (event) {
        event.preventDefault();

        const identifier = document
            .getElementById("email")
            .value
            .trim();

        const password = passwordInput.value;

        const submitButton = loginForm.querySelector(
            'button[type="submit"]'
        );

        // Clear old message
        showLoginMessage("");

        // Check empty fields
        if (!identifier || !password) {
            showLoginMessage(
                "Please fill in all required fields."
            );
            return;
        }

        // Backend currently supports email or staff ID.
        // Patient login uses email.
        const emailPattern = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

        if (!emailPattern.test(identifier)) {
            showLoginMessage(
                "Please enter your registered email address."
            );
            return;
        }

        // Prevent multiple requests
        if (submitButton) {
            submitButton.disabled = true;
            submitButton.textContent = "Logging in...";
        }

        showLoginMessage(
            "Connecting to Medicare Connect...",
            "#2563eb"
        );

        try {
            // SEND LOGIN REQUEST TO BACKEND

            const response = await fetch(
                `${API_BASE_URL}/api/auth/login`,
                {
                    method: "POST",
                    headers: {
                        "Content-Type": "application/json"
                    },
                    body: JSON.stringify({
                        identifier: identifier,
                        password: password
                    })
                }
            );

            const data = await response.json();

            // HANDLE FAILED LOGIN

            if (!response.ok) {
                if (response.status === 401) {
                    throw new Error(
                        "Invalid email or password."
                    );
                }

                if (response.status === 403) {
                    throw new Error(
                        "Your account does not have access."
                    );
                }

                throw new Error(
                    data.error ||
                    data.message ||
                    "Login failed. Please try again."
                );
            }

            // CHECK PATIENT ROLE

            if (!data.token || data.role !== "PATIENT") {
                throw new Error(
                    "This login page is for patients only."
                );
            }

            // SAVE LOGIN SESSION

            // Clear previous login data
            sessionStorage.removeItem("medicare_token");
            sessionStorage.removeItem("medicare_user");

            sessionStorage.setItem(
                "medicare_token",
                data.token
            );

            sessionStorage.setItem(
                "medicare_user",
                JSON.stringify({
                    userId: data.userId,
                    fullName: data.fullName,
                    role: data.role
                })
            );

            // --------------------------------------
            // 8. LOGIN SUCCESS
            // --------------------------------------

            showLoginMessage(
                "Login successful! Redirecting...",
                "green"
            );

            // Redirect to patient dashboard
            window.location.href = "dashboard.html";

        } catch (error) {
            console.error(
                "Patient login failed:",
                error.message
            );

            if (error instanceof TypeError) {
                showLoginMessage(
                    "Cannot connect to the server. Please check that the backend is running."
                );
            } else {
                showLoginMessage(
                    error.message || "Something went wrong."
                );
            }

        } finally {
            if (submitButton) {
                submitButton.disabled = false;
                submitButton.innerHTML = "Log In &nbsp; →";
            }
        }
    });
}

// OTP LOGIN

function openOTP() {
    // OTP authentication is not yet connected to the Spring Boot backend.
    alert("OTP login is not available yet.");
}
