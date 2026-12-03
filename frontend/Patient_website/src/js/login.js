const API_BASE_URL =
    window.MEDICARE_API_BASE_URL || "http://localhost:8080";


/* SHOW / HIDE PASSWORD */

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

const passwordInput =
    document.getElementById("password");

const loginMessage =
    document.getElementById("loginMessage");

function completePatientLogin(data) {
    if (!data.token) {
        throw new Error("Login response does not contain an authentication token.");
    }
    if (data.role !== "PATIENT") {
        throw new Error("This login page is for patients only.");
    }

    clearStoredPatientSession();
    const storage = document.getElementById("remember")?.checked
        ? localStorage
        : sessionStorage;
    storage.setItem("medicare_token", data.token);
    storage.setItem(
        "medicare_user",
        JSON.stringify({
            userId: data.userId,
            fullName: data.fullName,
            role: data.role
        })
    );
    showLoginMessage("Login successful! Redirecting...", "green");
    window.location.href = "dashboard.html";
}

function storedPatientToken() {
    return sessionStorage.getItem("medicare_token") ||
        localStorage.getItem("medicare_token");
}

function clearStoredPatientSession() {
    ["medicare_token", "medicare_user"].forEach(key => {
        sessionStorage.removeItem(key);
        localStorage.removeItem(key);
    });
}

async function redirectIfAlreadyAuthenticated() {
    const token = storedPatientToken();
    if (!token) return;

    try {
        const response = await fetch(
            `${API_BASE_URL}/api/patients/me`,
            {
                headers: {
                    Authorization: `Bearer ${token}`,
                    Accept: "application/json"
                },
                cache: "no-store"
            }
        );

        if (response.ok) {
            window.location.replace("dashboard.html");
            return;
        }

        if (response.status === 401 || response.status === 403) {
            clearStoredPatientSession();
        }
    } catch (error) {
        console.error("Could not validate the saved patient session:", error);
        showLoginMessage(
            "Unable to validate your saved session. Check your connection and log in again."
        );
    }
}

redirectIfAlreadyAuthenticated();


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

            const submitButton =
                loginForm.querySelector('button[type="submit"]');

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
            const loginIdentifier =
                /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(identifier)
                    ? identifier
                    : identifier.replace(/\s/g, "");

            const password =
                passwordInput.value;

            // Clear previous message
            showLoginMessage("");


            /*  VALIDATE REQUIRED FIELDS  */

            if (!identifier || !password) {

                showLoginMessage(
                    "Please fill in all required fields."
                );

                return;
            }


            /*  ACCEPT THE EMAIL OR PHONE USED DURING REGISTRATION  */

            const isEmail = /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(identifier);
            const isPhone = /^\+?[0-9\s()-]{8,20}$/.test(identifier);

            if (!isEmail && !isPhone) {

                showLoginMessage(
                    "Enter your registered email address or mobile number."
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
                            identifier: loginIdentifier,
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

                completePatientLogin(data);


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

                    submitButton.textContent = "Log In →";

                }

            }

        }
    );

}

