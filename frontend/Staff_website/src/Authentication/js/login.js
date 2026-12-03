document.addEventListener("DOMContentLoaded", () => {
    const apiBaseUrl = window.MEDICARE_API_BASE_URL || "http://localhost:8080";

    const loginForm = document.getElementById("loginForm");

    const staffIdInput = document.getElementById("staffId");

    const passwordInput = document.getElementById("password");

    const togglePassword = document.getElementById("togglePassword");

    const rememberMe = document.getElementById("rememberMe");

    const errorMessage = document.getElementById("errorMessage");

    const loginButton = document.getElementById("loginButton");

    const forgotPassword = document.getElementById("forgotPassword");


    /*  SHOW / HIDE PASSWORD  */

    togglePassword.addEventListener("click", () => {

        const isHidden = passwordInput.type === "password";

        passwordInput.type = isHidden ? "text" : "password";

        togglePassword.setAttribute(
            "aria-label",
            isHidden ? "Hide password" : "Show password"
        );

        togglePassword.setAttribute(
            "aria-pressed",
            String(isHidden)
        );

    });


    /*  DISPLAY ERROR  */

    function showError(message) {

        errorMessage.textContent = message;

        errorMessage.classList.add("show");

    }


    function clearError() {

        errorMessage.textContent = "";

        errorMessage.classList.remove("show");

    }

    function finishStaffLogin(data) {
        if (!data.token) {
            throw new Error("The server did not return an authentication token.");
        }

        const role = String(data.role || "").trim().toUpperCase();
        const dashboardByRole = {
            ADMIN: "../Admin/dashboard.html",
            DOCTOR: "../Doctors/dashboard.html",
            RECEPTIONIST: "../Reception/dashboard.html",
            PHARMACIST: "../Pharmacy/dashboard.html",
            XRAY: "../X-ray/dashboard.html",
            SCAN: "../Scan/dashboard.html"
        };
        let destination = dashboardByRole[role];
        if (!destination) {
            throw new Error("Your account role is not supported.");
        }

        const returnTo = new URLSearchParams(window.location.search)
            .get("returnTo");
        if (role === "ADMIN" && returnTo) {
            try {
                const target = new URL(returnTo, window.location.origin);
                const adminPath = new URL(
                    "../Admin/",
                    window.location.href
                ).pathname.toLowerCase();
                if (target.origin === window.location.origin &&
                    target.pathname.toLowerCase().startsWith(adminPath)) {
                    destination = target.href;
                }
            } catch (_) {
                // Ignore invalid return destinations and use the role dashboard.
            }
        }

        if (rememberMe.checked) {
            localStorage.setItem("rememberedStaffId", staffIdInput.value.trim());
        } else {
            localStorage.removeItem("rememberedStaffId");
        }

        ["medicare_token", "medicare_user"].forEach(key => {
            sessionStorage.removeItem(key);
            localStorage.removeItem(key);
        });
        const storage = rememberMe.checked ? localStorage : sessionStorage;
        storage.setItem("medicare_token", data.token);
        storage.setItem("medicare_user", JSON.stringify({
            userId: data.userId,
            fullName: data.fullName,
            role: data.role,
            staffId: data.staffId
        }));
        window.location.href = destination;
    }


    /*  REMEMBER STAFF ID  */

    const savedStaffId = localStorage.getItem("rememberedStaffId");

    if (savedStaffId) {

        staffIdInput.value = savedStaffId;

        rememberMe.checked = true;

    }


    /*  LOGIN FORM  */

    loginForm.addEventListener("submit", async (event) => {

        event.preventDefault();

        clearError();

        const staffId = staffIdInput.value.trim();

        const password = passwordInput.value;


        // Validate Staff ID
        if (!staffId) {

            showError("Please enter your Staff ID.");

            staffIdInput.focus();

            return;

        }


        // Validate Password
        if (!password) {

            showError("Please enter your password.");

            passwordInput.focus();

            return;

        }


        // Disable button while logging in
        loginButton.disabled = true;

        loginButton.querySelector("span").textContent = "Logging in...";


        try {

            /*  SPRING BOOT BACKEND LOGIN API  */

            const response = await fetch(`${apiBaseUrl}/api/auth/staff/login`, {

                method: "POST",

                headers: {
                    "Content-Type": "application/json"
                },

                body: JSON.stringify({
                    staffId: staffId,
                    password: password
                })

            });


            const data = await response.json().catch(() => ({}));


            if (!response.ok) {

                showError(
                    data.message || data.error || "Invalid Staff ID or password."
                );

                return;

            }


            finishStaffLogin(data);

        }

        catch (error) {

            console.error("Login error:", error);

            showError(error instanceof TypeError
                ? "Unable to connect to the login server. Please try again."
                : error.message || "Login failed. Please try again.");

        }

        finally {

            loginButton.disabled = false;

            loginButton.querySelector("span").textContent =
                "Log In";

        }

    });


    /*  FORGOT PASSWORD  */

    forgotPassword.href = "forgot_password.html";

});
