const APPOINTMENTS_API =
    window.MEDICARE_API_BASE_URL || "http://localhost:8080";

document.addEventListener("DOMContentLoaded", () => {
    const token =
        sessionStorage.getItem("medicare_token") ||
        localStorage.getItem("medicare_token");
    const appointmentList = document.getElementById("appointmentList");
    const appointmentMessage = document.getElementById("appointmentMessage");
    const rescheduleModal = document.getElementById("rescheduleModal");
    const rescheduleForm = document.getElementById("rescheduleForm");
    const rescheduleDate = document.getElementById("rescheduleDate");
    const rescheduleTime = document.getElementById("rescheduleTime");
    const rescheduleMessage = document.getElementById("rescheduleMessage");
    const confirmReschedule = document.getElementById("confirmReschedule");
    const cancelModal = document.getElementById("cancelModal");
    const cancelButton = document.getElementById("cancelBtn");
    const rescheduleButton = document.getElementById("rescheduleBtn");
    let appointments = [];
    let selectedAppointment = null;
    let toastTimer;

    if (!token) {
        window.location.replace("login.html");
        return;
    }

    function showToast(message) {
        const toast = document.getElementById("toast");
        toast.textContent = message;
        toast.classList.add("show");
        clearTimeout(toastTimer);
        toastTimer = setTimeout(() => toast.classList.remove("show"), 3500);
    }

    function setModalVisible(modal, visible) {
        modal.classList.toggle("show", visible);
        modal.setAttribute("aria-hidden", String(!visible));
    }

    async function request(url, options = {}) {
        const response = await fetch(`${APPOINTMENTS_API}${url}`, {
            ...options,
            headers: {
                Authorization: `Bearer ${token}`,
                Accept: "application/json",
                ...(options.body ? { "Content-Type": "application/json" } : {}),
                ...options.headers
            },
            cache: "no-store"
        });

        if (response.status === 401) {
            ["medicare_token", "medicare_user"].forEach(key => {
                sessionStorage.removeItem(key);
                localStorage.removeItem(key);
            });
            window.location.replace("login.html");
            throw new Error("Your session expired. Please log in again.");
        }

        if (!response.ok) {
            let message = `Request failed (HTTP ${response.status}).`;
            try {
                const body = await response.json();
                message = body.message || body.error || message;
            } catch {
                // Keep the HTTP status message when the server has no JSON body.
            }
            throw new Error(message);
        }

        return response.status === 204 ? null : response.json();
    }

    function formatDateTime(value) {
        const date = new Date(value);
        if (Number.isNaN(date.getTime())) return "Unavailable";
        return date;
    }

    function displayDate(date) {
        return date.toLocaleDateString(undefined, {
            weekday: "long",
            year: "numeric",
            month: "long",
            day: "numeric"
        });
    }

    function displayTime(date) {
        return date.toLocaleTimeString(undefined, {
            hour: "2-digit",
            minute: "2-digit"
        });
    }

    function setText(element, value) {
        if (element) {
            element.textContent = value == null || value === ""
                ? "Unavailable"
                : String(value);
        }
    }

    function localDateString(date) {
        return [
            date.getFullYear(),
            String(date.getMonth() + 1).padStart(2, "0"),
            String(date.getDate()).padStart(2, "0")
        ].join("-");
    }

    function renderAppointment(appointment) {
        selectedAppointment = appointment;
        appointmentList.querySelectorAll("[data-appointment-id]").forEach(item => {
            const isSelected = item.dataset.appointmentId === String(appointment.id);
            item.classList.toggle("selected", isSelected);
            item.setAttribute("aria-pressed", String(isSelected));
        });
        const appointmentDate = formatDateTime(appointment.appointmentTime);
        const doctorHeading = document.querySelector(".doctor-name-line h2");
        const specialty = document.querySelector(".specialty");
        const overview = document.querySelectorAll(".overview-info");
        const cards = document.querySelectorAll(".detail-card");
        const doctor = appointment.doctorId
            ? request(`/api/doctors/${encodeURIComponent(appointment.doctorId)}`)
                .catch(error => {
                    console.warn("Could not load doctor details:", error);
                    return null;
                })
            : Promise.resolve(null);

        setText(doctorHeading, appointment.doctorName);
        setText(specialty, appointment.service);
        const status = document.querySelector(".status-confirmed");
        if (status?.lastChild) status.lastChild.textContent = ` ${appointment.status}`;
        if (appointmentDate instanceof Date) {
            setText(overview[0]?.querySelector("strong"), displayDate(appointmentDate));
            setText(overview[0]?.querySelector("small"), "Appointment date");
            setText(overview[1]?.querySelector("strong"), displayTime(appointmentDate));
            setText(overview[1]?.querySelector("small"), `Channel ${appointment.channelNumber ?? "not assigned"}`);
        } else {
            setText(overview[0]?.querySelector("strong"), "Unavailable");
            setText(overview[1]?.querySelector("strong"), "Unavailable");
        }
        setText(overview[2]?.querySelector("strong"), "Clinic");
        setText(overview[2]?.querySelector("small"), appointment.notes);

        const doctorRows = cards[0]?.querySelectorAll(".detail-row");
        setText(doctorRows?.[0]?.querySelector("strong"), "Not provided");
        setText(doctorRows?.[1]?.querySelector("strong"), "Not provided");
        setText(doctorRows?.[2]?.querySelector("strong"), "Wadduwa Clinic");
        setText(doctorRows?.[3]?.querySelector("strong"), "Not provided");
        setText(cards[0]?.querySelector(".card-bottom strong"), appointment.notes);

        const detailRows = cards[1]?.querySelectorAll(".detail-row");
        const idStrong = detailRows?.[0]?.querySelector("strong");
        if (idStrong) {
            idStrong.firstChild.textContent = `#${appointment.id} `;
            const copyButton = idStrong.querySelector(".copy-btn");
            if (copyButton) {
                copyButton.dataset.copy = String(appointment.id);
                copyButton.disabled = false;
            }
        }
        setText(detailRows?.[1]?.querySelector("strong"), appointment.service);
        setText(detailRows?.[1]?.querySelector("small"), appointment.status);
        setText(detailRows?.[2]?.querySelector("strong"), "Not provided by the API");
        setText(detailRows?.[3]?.querySelector("strong"), "30 minutes");
        setText(cards[1]?.querySelector(".fee"), "Fee not available");
        setText(cards[1]?.querySelector(".verified-tag"), `● ${appointment.status}`);
        setText(cards[1]?.querySelector(".card-bottom strong"), "Contact the clinic");

        const canManage =
            ["BOOKED", "CONFIRMED"].includes(appointment.status) &&
            appointmentDate instanceof Date &&
            appointmentDate > new Date();
        cancelButton.disabled = !canManage;
        rescheduleButton.disabled = !canManage;
        document.querySelector(".reminder-info p").textContent =
            "Appointment reminder delivery is not configured.";

        doctor.then(data => {
            if (!data || selectedAppointment?.id !== appointment.id) return;
            setText(specialty, data.specialty || appointment.service);
            setText(overview[2]?.querySelector("strong"), data.department || "Clinic");
            setText(doctorRows?.[0]?.querySelector("strong"), "Not provided by the API");
            setText(doctorRows?.[1]?.querySelector("strong"), "Not provided by the API");
            setText(doctorRows?.[3]?.querySelector("strong"), data.room);
            setText(cards[0]?.querySelector(".card-heading small"), data.schedule);
            setText(cards[1]?.querySelector(".fee"), data.consultationFee
                ? `${data.consultationFee} LKR`
                : "Fee not available");
        });
    }

    function renderAppointmentOptions() {
        appointmentList.replaceChildren();
        if (appointments.length === 0) {
            const empty = document.createElement("p");
            empty.className = "appointment-list-empty";
            empty.textContent = "You have no appointments yet.";
            appointmentList.append(empty);
            appointmentMessage.textContent = "Your appointment history is empty.";
            cancelButton.disabled = true;
            rescheduleButton.disabled = true;
            return;
        }

        appointments.forEach(appointment => {
            const item = document.createElement("button");
            item.type = "button";
            item.className = "appointment-list-item";
            item.dataset.appointmentId = String(appointment.id);
            item.setAttribute("aria-pressed", "false");

            const date = formatDateTime(appointment.appointmentTime);
            const dateLabel = date instanceof Date ? displayDate(date) : "Date unavailable";
            const timeLabel = date instanceof Date ? displayTime(date) : "Time unavailable";

            const icon = document.createElement("span");
            icon.className = "appointment-list-icon";
            icon.innerHTML = '<i class="fa-regular fa-calendar-check" aria-hidden="true"></i>';

            const content = document.createElement("span");
            content.className = "appointment-list-content";
            const doctor = document.createElement("strong");
            doctor.className = "appointment-list-doctor";
            doctor.textContent = appointment.doctorName || "Doctor";
            const details = document.createElement("span");
            details.className = "appointment-list-details";
            details.textContent = `${dateLabel} ? ${timeLabel}`;
            const service = document.createElement("span");
            service.className = "appointment-list-service";
            service.textContent = appointment.service || "Clinic appointment";
            content.append(doctor, details, service);

            const status = document.createElement("span");
            status.className = `appointment-list-status ${String(appointment.status || "").toLowerCase()}`;
            status.textContent = String(appointment.status || "BOOKED").replaceAll("_", " ");

            const arrow = document.createElement("span");
            arrow.className = "appointment-list-arrow";
            arrow.innerHTML = '<i class="fa-solid fa-chevron-right" aria-hidden="true"></i>';

            item.append(icon, content, status, arrow);
            item.addEventListener("click", () => renderAppointment(appointment));
            appointmentList.append(item);
        });

        const requestedId =
            new URLSearchParams(window.location.search).get("appointmentId");
        const selected = appointments.find(item =>
            String(item.id) === requestedId
        ) || appointments.find(item => {
            const date = formatDateTime(item.appointmentTime);
            return date instanceof Date &&
                date >= new Date() &&
                ["BOOKED", "CONFIRMED"].includes(item.status);
        }) || appointments[0];

        appointmentMessage.textContent =
            `${appointments.length} appointment${appointments.length === 1 ? "" : "s"} found.`;
        renderAppointment(selected);
    }

    async function loadAppointments() {
        appointmentMessage.textContent = "Loading your appointments...";
        try {
            appointments = await request("/api/appointments/me");
            renderAppointmentOptions();
        } catch (error) {
            console.error("Could not load appointments:", error);
            appointmentMessage.textContent = error.message;
            appointmentList.replaceChildren();
            const empty = document.createElement("p");
            empty.className = "appointment-list-empty error";
            empty.textContent = "Unable to load your appointments. Please try again.";
            appointmentList.append(empty);
        }
    }

    async function loadAvailableTimes() {
        rescheduleTime.replaceChildren();
        const selectedDate = rescheduleDate.value;
        if (!selectedAppointment || !selectedDate) return;

        rescheduleTime.disabled = true;
        confirmReschedule.disabled = true;
        rescheduleMessage.textContent = "Checking available times...";
        const option = document.createElement("option");
        option.value = "";
        option.textContent = "Loading available times...";
        rescheduleTime.append(option);

        try {
            const slots = await request(
                `/api/appointments/doctors/${encodeURIComponent(selectedAppointment.doctorId)}/availability?date=${encodeURIComponent(selectedDate)}`
            );
            rescheduleTime.replaceChildren();
            const placeholder = document.createElement("option");
            placeholder.value = "";
            placeholder.textContent = slots.length
                ? "Choose an available time"
                : "No available times";
            rescheduleTime.append(placeholder);

            slots.forEach(slot => {
                const item = document.createElement("option");
                item.value = slot.time;
                item.textContent = slot.time;
                rescheduleTime.append(item);
            });
            rescheduleTime.disabled = slots.length === 0;
            rescheduleMessage.textContent = slots.length
                ? `${slots.length} time${slots.length === 1 ? "" : "s"} available.`
                : "There are no available times on this date.";
        } catch (error) {
            rescheduleTime.replaceChildren();
            const errorOption = document.createElement("option");
            errorOption.value = "";
            errorOption.textContent = "Unable to load available times";
            rescheduleTime.append(errorOption);
            rescheduleMessage.textContent = error.message;
        }
    }

    document.querySelectorAll(".copy-btn").forEach(button => {
        button.addEventListener("click", async () => {
            if (!button.dataset.copy) return;
            try {
                await navigator.clipboard.writeText(button.dataset.copy);
                showToast("Copied to clipboard.");
            } catch (error) {
                console.warn("Clipboard access failed:", error);
                showToast("Unable to copy.");
            }
        });
    });

    cancelButton.addEventListener("click", () => setModalVisible(cancelModal, true));
    document.getElementById("keepAppointment")
        .addEventListener("click", () => setModalVisible(cancelModal, false));
    document.getElementById("confirmCancel").addEventListener("click", async () => {
        if (!selectedAppointment) return;
        const button = document.getElementById("confirmCancel");
        button.disabled = true;
        try {
            await request(
                `/api/appointments/${encodeURIComponent(selectedAppointment.id)}/cancel`,
                { method: "PATCH" }
            );
            setModalVisible(cancelModal, false);
            showToast("Appointment cancelled.");
            await loadAppointments();
        } catch (error) {
            showToast(error.message);
        } finally {
            button.disabled = false;
        }
    });

    rescheduleButton.addEventListener("click", () => {
        if (!selectedAppointment) return;
        rescheduleDate.min = localDateString(new Date());
        rescheduleDate.value = "";
        rescheduleTime.replaceChildren();
        const option = document.createElement("option");
        option.value = "";
        option.textContent = "Select a date first";
        rescheduleTime.append(option);
        rescheduleMessage.textContent = "";
        confirmReschedule.disabled = true;
        setModalVisible(rescheduleModal, true);
    });
    document.getElementById("keepReschedule")
        .addEventListener("click", () => setModalVisible(rescheduleModal, false));
    rescheduleDate.addEventListener("change", loadAvailableTimes);
    rescheduleTime.addEventListener("change", () => {
        confirmReschedule.disabled = !rescheduleTime.value;
    });
    rescheduleForm.addEventListener("submit", async event => {
        event.preventDefault();
        if (!selectedAppointment || !rescheduleDate.value || !rescheduleTime.value) {
            rescheduleMessage.textContent = "Select an available date and time.";
            return;
        }

        confirmReschedule.disabled = true;
        rescheduleMessage.textContent = "Updating appointment...";
        try {
            await request(
                `/api/appointments/${encodeURIComponent(selectedAppointment.id)}/reschedule`,
                {
                    method: "PATCH",
                    body: JSON.stringify({
                        appointmentTime: `${rescheduleDate.value}T${rescheduleTime.value}:00`
                    })
                }
            );
            setModalVisible(rescheduleModal, false);
            showToast("Appointment rescheduled.");
            await loadAppointments();
        } catch (error) {
            rescheduleMessage.textContent = error.message;
            confirmReschedule.disabled = false;
        }
    });

    [cancelModal, rescheduleModal].forEach(modal => {
        modal.addEventListener("click", event => {
            if (event.target === modal) setModalVisible(modal, false);
        });
    });
    document.addEventListener("keydown", event => {
        if (event.key === "Escape") {
            setModalVisible(cancelModal, false);
            setModalVisible(rescheduleModal, false);
        }
    });

    loadAppointments();
});
