document.addEventListener("DOMContentLoaded", () => {

    const apiBaseUrl =
        window.MEDICARE_API_BASE_URL ||
        "http://localhost:8080";

    const token =
        sessionStorage.getItem("medicare_token") ||
        localStorage.getItem("medicare_token");

    const statusMessage =
        document.getElementById("appointmentDataMessage");

    const supportButton =
        document.getElementById("supportBtn");

    let loading = false;

    if (!token) {
        window.location.replace("login.html");
        return;
    }

    supportButton?.addEventListener("click", () => {
        window.location.href = "index.html#contact";
    });

    // Update text

    function setText(id, value) {
        const element = document.getElementById(id);

        if (element) {
            element.textContent = value ?? "—";
        }
    }

    // Format date

    function dateKey(value) {
        return String(value || "").slice(0, 10);
    }

    function formatDateTime(value) {

        const date = new Date(value);

        if (Number.isNaN(date.getTime())) {
            return "Not available";
        }

        return date.toLocaleString([], {
            dateStyle: "medium",
            timeStyle: "short"
        });
    }

    // API request

    async function request(path) {

        const response = await fetch(
            `${apiBaseUrl}${path}`,
            {
                headers: {
                    Authorization: `Bearer ${token}`,
                    Accept: "application/json"
                },
                cache: "no-store"
            }
        );

        const text = await response.text();

        let body = {};

        if (text) {
            try {
                body = JSON.parse(text);
            } catch {
                throw new Error(
                    "The server returned an invalid response."
                );
            }
        }

        if (!response.ok) {

            if (response.status === 401) {

                ["medicare_token", "medicare_user"]
                    .forEach(key => {

                        sessionStorage.removeItem(key);
                        localStorage.removeItem(key);

                    });

                window.location.replace("login.html");
            }

            throw new Error(
                body.message ||
                body.error ||
                body.detail ||
                `Request failed (${response.status}).`
            );
        }

        return body;
    }

    // Load appointment status

    async function loadAppointmentStatus() {

        if (loading) return;

        loading = true;

        try {

            const appointments = await request(
                "/api/appointments/me"
            );

            if (!Array.isArray(appointments)) {

                throw new Error(
                    "Invalid appointment information."
                );
            }

            const activeAppointments = appointments.filter(
                appointment => {

                    const status = String(
                        appointment.status || ""
                    ).toUpperCase();

                    return ![
                        "CANCELLED",
                        "COMPLETED"
                    ].includes(status);
                }
            );

            const now = new Date();

            const todayKey = [
                now.getFullYear(),
                String(now.getMonth() + 1).padStart(2, "0"),
                String(now.getDate()).padStart(2, "0")
            ].join("-");

            const todayAppointment = activeAppointments
                .filter(appointment =>
                    dateKey(appointment.appointmentTime) === todayKey
                )
                .sort((left, right) =>
                    new Date(left.appointmentTime) -
                    new Date(right.appointmentTime)
                )[0];

            const upcomingAppointment = activeAppointments
                .filter(appointment =>
                    new Date(appointment.appointmentTime) >= now
                )
                .sort((left, right) =>
                    new Date(left.appointmentTime) -
                    new Date(right.appointmentTime)
                )[0];

            const completedAppointments = appointments.filter(
                appointment => appointment.status === "COMPLETED"
            );

            const lastCompleted = completedAppointments
                .sort((left, right) =>
                    new Date(right.appointmentTime) -
                    new Date(left.appointmentTime)
                )[0];

            setText(
                "completedAppointments",
                String(completedAppointments.length)
            );

            setText(
                "lastAppointment",
                lastCompleted
                    ? formatDateTime(lastCompleted.appointmentTime)
                    : "—"
            );

            setText(
                "upcomingAppointment",
                upcomingAppointment
                    ? `${formatDateTime(upcomingAppointment.appointmentTime)} · ${upcomingAppointment.doctorName || "Not available"}`
                    : "No upcoming appointment"
            );

            const selectedAppointment =
                todayAppointment || upcomingAppointment;

            setText(
                "todayAppointmentStatus",
                todayAppointment
                    ? String(todayAppointment.status || "")
                        .replaceAll("_", " ")
                    : "No appointment today"
            );

            if (!selectedAppointment) {

                setText("appointmentNumber", "—");
                setText("queueNumber", "—");
                setText("yourNumber", "—");
                setText("patientsAhead", "—");
                setText("estimatedTime", "—");

                statusMessage.textContent =
                    "No active appointments found.";

                return;
            }

            // Display appointment number

            setText(
                "appointmentNumber",
                `APT-${selectedAppointment.id}`
            );

            // Display patient channel number

            setText(
                "yourNumber",
                selectedAppointment.channelNumber ?? "Not available"
            );

            setText("queueNumber", "—");
            setText("patientsAhead", "—");
            setText("estimatedTime", "Not available");

            if (!todayAppointment) {

                statusMessage.textContent =
                    "Showing your upcoming appointment. Live queue status will be available on the appointment date.";

                return;
            }

            // Load live channel information

            try {

                const channel = await request(
                    `/api/appointments/${selectedAppointment.id}/channel`
                );

                setText(
                    "queueNumber",
                    channel.lastCompletedChannel ?? "—"
                );

                setText(
                    "yourNumber",
                    channel.yourChannel ??
                    selectedAppointment.channelNumber ??
                    "Not available"
                );

                setText(
                    "patientsAhead",
                    channel.patientsAhead ?? "—"
                );

                statusMessage.textContent =
                    channel.statusSummary ||
                    "Your appointment status is up to date.";

            } catch (error) {

                setText("queueNumber", "—");
                setText("patientsAhead", "—");

                statusMessage.textContent =
                    "Appointment loaded, but live queue status is unavailable.";
            }

        } catch (error) {

            console.error(
                "Could not load appointment status:",
                error
            );

            statusMessage.textContent =
                error.message ||
                "Unable to load appointment information.";

        } finally {

            loading = false;
        }
    }

    // Refresh when returning to the page

    window.addEventListener("focus", () => {
        loadAppointmentStatus();
    });

    document.addEventListener("visibilitychange", () => {

        if (!document.hidden) {
            loadAppointmentStatus();
        }
    });

    // Refresh every 10 seconds

    setInterval(() => {

        if (!document.hidden) {
            loadAppointmentStatus();
        }

    }, 10000);

    // Initial load

    loadAppointmentStatus();

});