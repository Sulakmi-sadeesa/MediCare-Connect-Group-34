document.addEventListener("DOMContentLoaded", function () {

    const API_BASE_URL =
        window.MEDICARE_API_BASE_URL ||
        "http://localhost:8080";

    const greeting =
        document.getElementById("dashboardGreeting");

    const patientIdElement =
        document.getElementById("dashboardPatientId");

    const accountType =
        document.getElementById("dashboardAccountType");

    const patientPhoto =
        document.getElementById("dashboardPatientPhoto");

    const qrStatus =
        document.getElementById("dashboardQrStatus");

    const qrPatientId =
        document.getElementById("dashboardQrPatientId");

    const toast =
        document.getElementById("toast");

    let toastTimeout;


    /* GET AUTHENTICATION TOKEN */

    function getToken() {

        return sessionStorage.getItem("medicare_token") ||
               localStorage.getItem("medicare_token");

    }


    /* CLEAR PATIENT SESSION */

    function clearSession() {

        sessionStorage.removeItem("medicare_token");
        sessionStorage.removeItem("medicare_user");

        localStorage.removeItem("medicare_token");
        localStorage.removeItem("medicare_user");

    }


    /* SHOW TOAST MESSAGE */

    function showToast(message) {

        if (!toast) return;

        clearTimeout(toastTimeout);

        toast.textContent = message;

        toast.classList.add("show");

        toastTimeout = setTimeout(function () {

            toast.classList.remove("show");

        }, 3500);

    }


    /* UPDATE ELEMENT TEXT */

    function setText(element, value) {

        if (element) {

            element.textContent = value ?? "—";

        }

    }


    /* GENERATE PATIENT INITIALS */

    function getInitials(fullName) {

        if (!fullName) return "P";

        return fullName
            .trim()
            .split(/\s+/)
            .filter(Boolean)
            .slice(0, 2)
            .map(name => name.charAt(0).toUpperCase())
            .join("") || "P";

    }


    /* LOAD PATIENT DETAILS */

    async function loadPatientDashboard() {

        const token = getToken();

        if (!token) {

            showToast("Please log in to your account.");

            setText(qrStatus, "Unavailable");

            window.location.replace("login.html");

            return;

        }

        try {

            const response = await fetch(
                `${API_BASE_URL}/api/patients/me`,
                {
                    method: "GET",

                    headers: {
                        "Authorization": `Bearer ${token}`,
                        "Accept": "application/json"
                    },

                    cache: "no-store"
                }
            );


            /* HANDLE EXPIRED SESSION */

            if (response.status === 401) {

                clearSession();

                window.location.replace("login.html");

                return;

            }

            if (response.status === 403) {

                throw new Error(
                    "You do not have permission to access this profile."
                );

            }

            if (!response.ok) {

                throw new Error(
                    `Unable to load patient details (${response.status}).`
                );

            }


            /* READ PATIENT DATA */

            const data = await response.json();

            const patient = data.patient || data;

            const user = data.user || patient.user || {};

            const fullName =
                patient.fullName ||
                user.fullName ||
                data.fullName ||
                "";

            const patientId =
                patient.patientId ??
                data.patientId ??
                patient.id ??
                null;


            /* UPDATE WELCOME MESSAGE */

            setText(
                greeting,
                fullName
                    ? `Welcome, ${fullName}!`
                    : "Welcome to your dashboard"
            );


            /* UPDATE PATIENT ID */

            setText(patientIdElement, patientId);


            /* UPDATE ACCOUNT TYPE */

            setText(accountType, "Patient");


            /* UPDATE PROFILE INITIALS */

            if (patientPhoto) {

                patientPhoto.textContent =
                    getInitials(fullName);

                patientPhoto.style.display = "flex";

                patientPhoto.style.alignItems = "center";

                patientPhoto.style.justifyContent = "center";

                patientPhoto.style.background =
                    "linear-gradient(135deg, #2563eb, #0ea5e9)";

                patientPhoto.style.color = "#ffffff";

                patientPhoto.style.fontSize = "30px";

                patientPhoto.style.fontWeight = "700";

                patientPhoto.style.border = "none";

            }


            /* UPDATE PATIENT QR CARD */

            setText(qrPatientId, patientId);

            setText(
                qrStatus,
                patientId !== null
                    ? "View QR"
                    : "Unavailable"
            );

        } catch (error) {

            console.error(
                "Patient dashboard loading failed:",
                error
            );

            setText(qrStatus, "Unavailable");

            showToast(
                error instanceof TypeError
                    ? "Unable to connect to the backend."
                    : error.message
            );

        }

    }


    /* VIEW ALL REMINDERS */

    const viewReminders =
        document.getElementById("viewReminders");

    viewReminders?.addEventListener("click", function () {

        showToast("No upcoming reminders to display.");

    });


    /* INITIALIZE DASHBOARD */

    loadPatientDashboard();

});