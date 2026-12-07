document.addEventListener("DOMContentLoaded", function () {

    const API_BASE_URL = (
        window.MEDICARE_API_BASE_URL ||
        "http://localhost:8080"
    ).replace(/\/+$/, "");

    const $ = id => document.getElementById(id);

    let toastTimeout;
    let loading = false;

    // Get authentication token

    function getToken() {

        return sessionStorage.getItem("medicare_token") ||
               localStorage.getItem("medicare_token");
    }

    // Clear patient session

    function clearSession() {

        sessionStorage.removeItem("medicare_token");
        sessionStorage.removeItem("medicare_user");

        localStorage.removeItem("medicare_token");
        localStorage.removeItem("medicare_user");
    }

    // Show toast message

    function showToast(message) {

        const toast = $("toast");

        if (!toast) return;

        clearTimeout(toastTimeout);

        toast.textContent = message;

        toast.classList.add("show");

        toastTimeout = setTimeout(() => {

            toast.classList.remove("show");

        }, 3500);
    }

    // Update element text

    function setText(id, value) {

        const element = $(id);

        if (element) {

            element.textContent = value ?? "—";
        }
    }

    // Send authenticated API request

    async function request(path) {

        const token = getToken();

        if (!token) {

            window.location.replace("login.html");

            throw new Error("Please login again.");
        }

        const response = await fetch(
            `${API_BASE_URL}${path}`,
            {
                method: "GET",

                headers: {
                    "Authorization": `Bearer ${token}`,
                    "Accept": "application/json"
                },

                cache: "no-store"
            }
        );

        if (response.status === 401) {

            clearSession();

            window.location.replace("login.html");

            throw new Error("Your session has expired.");
        }

        if (!response.ok) {

            throw new Error(
                `Unable to load information (${response.status}).`
            );
        }

        return response.json();
    }

    // Generate patient initials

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

    // Load patient details

    async function loadPatientDashboard() {

        try {

            const data = await request("/api/patients/me");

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

            setText(
                "dashboardGreeting",
                fullName
                    ? `Welcome, ${fullName}!`
                    : "Welcome to your dashboard"
            );

            setText("dashboardPatientId", patientId);

            setText("dashboardAccountType", "Patient");

            const patientPhoto =
                $("dashboardPatientPhoto");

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

            setText(
                "dashboardQrPatientId",
                patientId
            );

            setText(
                "dashboardQrStatus",
                patientId !== null
                    ? "View QR"
                    : "Unavailable"
            );

        } catch (error) {

            console.error(
                "Patient dashboard loading failed:",
                error
            );

            setText(
                "dashboardQrStatus",
                "Unavailable"
            );

            showToast(error.message);
        }
    }

    // Format appointment date

    function formatDate(value) {

        const date = new Date(value);

        if (Number.isNaN(date.getTime())) {

            return "Not available";
        }

        return date.toLocaleDateString("en-GB", {

            day: "numeric",
            month: "short",
            year: "numeric"
        });
    }

    // Format appointment time

    function formatTime(value) {

        const date = new Date(value);

        if (Number.isNaN(date.getTime())) {

            return "Not available";
        }

        return date.toLocaleTimeString("en-GB", {

            hour: "2-digit",
            minute: "2-digit",
            hour12: true
        });
    }

    // Update appointment details link

    function updateAppointmentLink(appointment) {

        const link = document.querySelector(
            ".appointment-card .card-bottom a"
        );

        if (!link) return;

        if (appointment) {

            link.href =
                "appointments_details.html?appointmentId=" +
                encodeURIComponent(appointment.id);

            link.textContent = "View Details";

        } else {

            link.href = "appointments.html";

            link.textContent = "Book Appointment";
        }
    }

    // Display empty appointment state

    function showNoAppointments() {

        setText(
            "upcomingDoctor",
            "No upcoming appointments"
        );

        setText(
            "upcomingService",
            "Book an appointment to get started."
        );

        setText("upcomingDate", "—");

        setText("upcomingTime", "—");

        setText("upcomingChannel", "—");

        updateAppointmentLink(null);
    }

    // Display appointment information

    function renderUpcomingAppointment(appointment) {

        setText(
            "upcomingDoctor",
            appointment.doctorName ||
            "Not available"
        );

        setText(
            "upcomingService",
            appointment.service ||
            "Not available"
        );

        setText(
            "upcomingDate",
            formatDate(appointment.appointmentTime)
        );

        setText(
            "upcomingTime",
            formatTime(appointment.appointmentTime)
        );

        setText(
            "upcomingChannel",
            appointment.id != null
                ? `#${appointment.id}`
                : "Not available"
        );

        updateAppointmentLink(appointment);
    }

    // Load upcoming appointments

    async function loadUpcomingAppointment() {

        if (loading) return;

        loading = true;

        try {

            const appointments = await request(
                "/api/appointments/me"
            );

            if (!Array.isArray(appointments)) {

                throw new Error(
                    "Invalid appointment response."
                );
            }

            const now = Date.now();

            const upcomingAppointments = appointments
                .filter(appointment => {

                    const status = String(
                        appointment.status || ""
                    ).toUpperCase();

                    const date = new Date(
                        appointment.appointmentTime
                    ).getTime();

                    return (
                        ["BOOKED", "CONFIRMED"].includes(status) &&
                        Number.isFinite(date) &&
                        date >= now
                    );
                })
                .sort((first, second) => {

                    return new Date(first.appointmentTime) -
                           new Date(second.appointmentTime);
                });

            if (upcomingAppointments.length === 0) {

                showNoAppointments();

                return;
            }

            renderUpcomingAppointment(
                upcomingAppointments[0]
            );

        } catch (error) {

            console.error(
                "Unable to load appointments:",
                error
            );

            setText(
                "upcomingDoctor",
                "Unable to load appointments"
            );

            setText(
                "upcomingService",
                "Please try again."
            );

            setText("upcomingDate", "—");

            setText("upcomingTime", "—");

            setText("upcomingChannel", "—");

            const link = document.querySelector(
                ".appointment-card .card-bottom a"
            );

            if (link) {

                link.href = "appointments_details.html";

                link.textContent = "View Appointments";
            }

        } finally {

            loading = false;
        }
    }

    // Configure patient care links

    function initializePatientCare() {

        const links = document.querySelectorAll(
            ".care-card .care-links a"
        );

        const pages = [
            "appointments_details.html",
            "prescriptions.html",
            "my_qr.html",
            "mediAI_assistant_afterlogin.html"
        ];

        links.forEach((link, index) => {

            if (pages[index]) {

                link.href = pages[index];
            }
        });
    }

    // View reminders

    $("viewReminders")?.addEventListener(
        "click",
        function () {

            showToast(
                "No upcoming reminders to display."
            );
        }
    );

    // Refresh appointment information

    window.addEventListener("focus", function () {

        loadUpcomingAppointment();
    });

    window.addEventListener("pageshow", function (event) {

        if (event.persisted) {

            loadUpcomingAppointment();
        }
    });

    document.addEventListener(
        "visibilitychange",
        function () {

            if (!document.hidden) {

                loadUpcomingAppointment();
            }
        }
    );

    setInterval(function () {

        if (!document.hidden && getToken()) {

            loadUpcomingAppointment();
        }

    }, 15000);

    // Initialize dashboard

    initializePatientCare();

    loadPatientDashboard();

    loadUpcomingAppointment();

});