
/*  MEDICARE CONNECT - PATIENT LOGIN Shared Navbar and Mobile Navigation are handled by components.js.  */


/*  BACKEND API CONFIGURATION  */

const API_BASE_URL = "http://localhost:8080";


/*  SHOW / HIDE PASSWORD  */

const passwordInput =
    document.getElementById("password");

const togglePassword =
    document.getElementById("togglePassword");

if (passwordInput && togglePassword) {

    togglePassword.addEventListener(
        "click",
        function () {

            const isHidden =
                passwordInput.type === "password";

            passwordInput.type =
                isHidden ? "text" : "password";

            togglePassword.setAttribute(
                "aria-label",
                isHidden ? "Hide password" : "Show password"
            );

            togglePassword.setAttribute(
                "aria-pressed",
                String(isHidden)
            );

        }
    );

}


/*  LOGIN FORM  */

const loginForm =
    document.getElementById("loginForm");

const loginMessage =
    document.getElementById("loginMessage");


/*  SHOW LOGIN MESSAGE  */

function showLoginMessage(text, color = "red") {

    if (loginMessage) {

        loginMessage.style.color = color;
        loginMessage.textContent = text;

    }

}


/*  HANDLE LOGIN SUBMISSION  */

if (loginForm) {

    loginForm.addEventListener(
        "submit",
        async function (event) {

            event.preventDefault();

            const emailInput =
                document.getElementById("email");

            if (!emailInput || !passwordInput) {
                showLoginMessage(
                    "Login form is not configured correctly."
                );
                return;
            }

            const identifier =
                emailInput.value.trim();

            const password =
                passwordInput.value;

            const submitButton =
                loginForm.querySelector(
                    'button[type="submit"]'
                );

            // Clear previous message
            showLoginMessage("");


            /*  VALIDATE REQUIRED FIELDS  */

            if (!identifier || !password) {

                showLoginMessage(
                    "Please fill in all required fields."
                );

                return;
            }


            /*  VALIDATE PATIENT EMAIL  */

            const emailPattern =
                /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

            if (!emailPattern.test(identifier)) {

                showLoginMessage(
                    "Please enter your registered email address."
                );

                return;
            }


            /*  PREVENT MULTIPLE LOGIN REQUESTS  */

            if (submitButton) {

                submitButton.disabled = true;

                submitButton.textContent =
                    "Logging in...";

            }

            showLoginMessage(
                "Connecting to Medicare Connect...",
                "#2563eb"
            );


            /*  SEND LOGIN REQUEST TO BACKEND  */

            try {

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


                /*  READ BACKEND RESPONSE  */

                const responseText =
                    await response.text();

                let data = {};

                if (responseText) {

                    try {
                        data = JSON.parse(responseText);
                    } catch {
                        data = {};
                    }

                }


                /*  HANDLE FAILED LOGIN  */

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


                /*  CHECK PATIENT ROLE  */

                if (!data.token) {

                    throw new Error(
                        "Login response does not contain an authentication token."
                    );

                }

                if (data.role !== "PATIENT") {

                    throw new Error(
                        "This login page is for patients only."
                    );

                }


                /*  SAVE LOGIN SESSION  */

                // Clear previous login session
                sessionStorage.removeItem(
                    "medicare_token"
                );

                sessionStorage.removeItem(
                    "medicare_user"
                );

                // Save authentication token
                sessionStorage.setItem(
                    "medicare_token",
                    data.token
                );

                // Save patient details
                sessionStorage.setItem(
                    "medicare_user",
                    JSON.stringify({
                        userId: data.userId,
                        fullName: data.fullName,
                        role: data.role
                    })
                );


                /*  LOGIN SUCCESS  */

                showLoginMessage(
                    "Login successful! Redirecting...",
                    "green"
                );

                // Redirect to patient dashboard
                window.location.href =
                    "dashboard.html";


            } catch (error) {

                console.error(
                    "Patient login failed:",
                    error
                );

                if (error instanceof TypeError) {

                    showLoginMessage(
                        "Cannot connect to the server. Please check that the backend is running."
                    );

                } else {

                    showLoginMessage(
                        error.message ||
                        "Something went wrong."
                    );

                }

            } finally {

                if (submitButton) {

                    submitButton.disabled = false;

                    submitButton.innerHTML =
                        "Log In &nbsp; →";

                }

            }

        }
    );

}


/*  OTP LOGIN  */

function openOTP() {

    // OTP authentication is not yet
    // connected to the Spring Boot backend.

    alert(
        "OTP login is not available yet."
    );

}
