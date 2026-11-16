
/* =====================================
   MEDI HOUSE - STAFF LOGIN
===================================== */

document.addEventListener("DOMContentLoaded", () => {

    const loginForm = document.getElementById("loginForm");

    const staffIdInput = document.getElementById("staffId");

    const passwordInput = document.getElementById("password");

    const togglePassword = document.getElementById("togglePassword");

    const rememberMe = document.getElementById("rememberMe");

    const errorMessage = document.getElementById("errorMessage");

    const loginButton = document.getElementById("loginButton");

    const forgotPassword = document.getElementById("forgotPassword");


    /* =====================================
       SHOW / HIDE PASSWORD
    ===================================== */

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


    /* =====================================
       DISPLAY ERROR
    ===================================== */

    function showError(message) {

        errorMessage.textContent = message;

        errorMessage.classList.add("show");

    }


    function clearError() {

        errorMessage.textContent = "";

        errorMessage.classList.remove("show");

    }


    /* =====================================
       REMEMBER STAFF ID
    ===================================== */

    const savedStaffId = localStorage.getItem("rememberedStaffId");

    if (savedStaffId) {

        staffIdInput.value = savedStaffId;

        rememberMe.checked = true;

    }


    /* =====================================
       LOGIN FORM
    ===================================== */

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

            /* =====================================
               SPRING BOOT BACKEND LOGIN API
            ===================================== */

            const response = await fetch("/api/auth/staff/login", {

                method: "POST",

                headers: {
                    "Content-Type": "application/json"
                },

                credentials: "include",

                body: JSON.stringify({
                    staffId: staffId,
                    password: password
                })

            });


            let data = {};

            try {
                data = await response.json();
            } catch (error) {
                throw new Error("Invalid server response.");
            }


            if (!response.ok) {

                showError(
                    data.message || "Invalid Staff ID or password."
                );

                return;

            }


            /* =====================================
               SAVE REMEMBERED STAFF ID
            ===================================== */

            if (rememberMe.checked) {

                localStorage.setItem(
                    "rememberedStaffId",
                    staffId
                );

            } else {

                localStorage.removeItem("rememberedStaffId");

            }


            /* =====================================
               REDIRECT ACCORDING TO ROLE
            ===================================== */

            const role = String(data.role || "")
                .trim()
                .toUpperCase();


            if (role === "ADMIN") {

                window.location.href = "/admin/dashboard.html";

            }

            else if (role === "DOCTOR") {

                window.location.href = "/doctor/dashboard.html";

            }

            else if (role === "RECEPTIONIST") {

                window.location.href = "/reception/dashboard.html";

            }

            else {

                showError("Your account role is not supported.");

            }

        }

        catch (error) {

            console.error("Login error:", error);

            showError(
                "Unable to connect to the login server. Please try again."
            );

        }

        finally {

            loginButton.disabled = false;

            loginButton.querySelector("span").textContent = "Log In";

        }

    });


    /* =====================================
       FORGOT PASSWORD
    ===================================== */

    forgotPassword.addEventListener("click", (event) => {

        event.preventDefault();

        alert(
            "Please contact your system administrator to reset your password."
        );

    });

});
