document.addEventListener("DOMContentLoaded", () => {
    const apiBaseUrl = window.MEDICARE_API_BASE_URL || "http://localhost:8080";
    const token = sessionStorage.getItem("medicare_token") ||
        localStorage.getItem("medicare_token");
    const form = document.getElementById("appointmentForm");
    const doctorSelect = document.getElementById("doctorName");
    const calendarMonth = document.getElementById("calendarMonth");
    const calendarDays = document.getElementById("calendarDays");
    const previousMonth = document.getElementById("prevMonth");
    const nextMonth = document.getElementById("nextMonth");
    const selectedDateInput = document.getElementById("selectedDate");
    const selectedTimeInput = document.getElementById("selectedTime");
    const availableTimes = document.getElementById("availableTimes");
    const availabilityStatus = document.getElementById("availabilityStatus");
    const bookingMessage = document.getElementById("bookingMessage");
    const summaryDate = document.getElementById("summaryDate");
    const summaryTime = document.getElementById("summaryTime");

    if (!token) {
        window.location.replace("login.html");
        return;
    }

    const today = new Date();
    today.setHours(0, 0, 0, 0);
    let displayYear = today.getFullYear();
    let displayMonth = today.getMonth();
    let selectedDate = null;
    let selectedTime = null;
    let availableDoctorIds = new Set();
    const bookedDates = new Set();

    function showMessage(message, isError) {
        bookingMessage.textContent = message;
        bookingMessage.style.color = isError ? "#b42318" : "#18794e";
    }

    async function request(path, options = {}) {
        const headers = new Headers(options.headers || {});
        headers.set("Authorization", `Bearer ${token}`);
        if (options.body) {
            headers.set("Content-Type", "application/json");
        }

        const response = await fetch(`${apiBaseUrl}${path}`, {
            ...options,
            headers
        });
        const body = await response.text();
        let data = {};
        if (body) {
            try {
                data = JSON.parse(body);
            } catch {
                data = { message: body };
            }
        }
        if (!response.ok) {
            if (response.status === 401) {
                sessionStorage.removeItem("medicare_token");
                localStorage.removeItem("medicare_token");
                window.location.replace("login.html");
            }
            throw new Error(data.message || data.error || data.detail || `Request failed (${response.status})`);
        }
        return data;
    }

    function toIsoDate(date) {
        const month = String(date.getMonth() + 1).padStart(2, "0");
        const day = String(date.getDate()).padStart(2, "0");
        return `${date.getFullYear()}-${month}-${day}`;
    }

    function clearTimeSelection() {
        selectedTime = null;
        selectedTimeInput.value = "";
        summaryTime.textContent = "Not selected";
    }

    async function loadAvailableTimes() {
        availableTimes.replaceChildren();
        clearTimeSelection();

        if (!selectedDate || !doctorSelect.value) {
            availabilityStatus.textContent = "Select a doctor and date";
            availableTimes.textContent = "Select a doctor and date.";
            return;
        }

        availabilityStatus.textContent = "Loading...";
        availableTimes.textContent = "Loading available times...";
        const date = toIsoDate(selectedDate);
        if (bookedDates.has(date)) {
            availabilityStatus.textContent = "Daily limit reached";
            availableTimes.textContent =
                "You already have an appointment on this date. Only one appointment can be booked per day.";
            return;
        }

        try {
            const slots = await request(
                `/api/appointments/doctors/${encodeURIComponent(doctorSelect.value)}/availability?date=${encodeURIComponent(date)}`
            );
            availableTimes.replaceChildren();

            if (!slots.length) {
                availabilityStatus.textContent = "Unavailable";
                availableTimes.textContent = "No appointment times are available for this date.";
                return;
            }

            availabilityStatus.textContent = `${slots.length} available`;
            slots.forEach(({ time }) => {
                const button = document.createElement("button");
                button.type = "button";
                button.className = "time-slot";
                button.dataset.time = time;
                button.textContent = new Date(`2000-01-01T${time}`).toLocaleTimeString([], {
                    hour: "2-digit",
                    minute: "2-digit"
                });
                button.setAttribute("aria-pressed", "false");
                button.addEventListener("click", () => {
                    availableTimes.querySelectorAll(".time-slot").forEach(slot => {
                        slot.classList.remove("selected");
                        slot.setAttribute("aria-pressed", "false");
                    });
                    button.classList.add("selected");
                    button.setAttribute("aria-pressed", "true");
                    selectedTime = time;
                    selectedTimeInput.value = time;
                    summaryTime.textContent = button.textContent;
                });
                availableTimes.appendChild(button);
            });
        } catch (error) {
            availabilityStatus.textContent = "Unavailable";
            availableTimes.textContent = error.message;
        }
    }

    function renderCalendar() {
        calendarDays.replaceChildren();
        const firstOfMonth = new Date(displayYear, displayMonth, 1);
        const daysInMonth = new Date(displayYear, displayMonth + 1, 0).getDate();
        calendarMonth.textContent = firstOfMonth.toLocaleDateString("en-US", {
            month: "long",
            year: "numeric"
        });

        for (let blank = 0; blank < (firstOfMonth.getDay() + 6) % 7; blank++) {
            const empty = document.createElement("span");
            empty.className = "calendar-empty";
            calendarDays.appendChild(empty);
        }

        for (let day = 1; day <= daysInMonth; day++) {
            const date = new Date(displayYear, displayMonth, day);
            const button = document.createElement("button");
            button.type = "button";
            button.textContent = String(day);
            const dateKey = toIsoDate(date);
            const alreadyBooked = bookedDates.has(dateKey);
            button.disabled = date < today || alreadyBooked;
            if (alreadyBooked) {
                button.classList.add("date-booked");
                button.title = "An appointment is already booked for this day";
                button.setAttribute("aria-label", `${date.toDateString()}, appointment already booked`);
            }
            if (selectedDate && toIsoDate(date) === toIsoDate(selectedDate)) {
                button.classList.add("selected");
            }
            button.addEventListener("click", () => {
                selectedDate = date;
                selectedDateInput.value = toIsoDate(date);
                summaryDate.textContent = date.toLocaleDateString("en-US", {
                    year: "numeric",
                    month: "long",
                    day: "numeric"
                });
                renderCalendar();
                loadAvailableTimes();
            });
            calendarDays.appendChild(button);
        }

        previousMonth.disabled =
            displayYear === today.getFullYear() &&
            displayMonth === today.getMonth();
    }

    previousMonth.addEventListener("click", () => {
        if (displayMonth === 0) {
            displayYear--;
            displayMonth = 11;
        } else {
            displayMonth--;
        }
        renderCalendar();
    });

    nextMonth.addEventListener("click", () => {
        if (displayMonth === 11) {
            displayYear++;
            displayMonth = 0;
        } else {
            displayMonth++;
        }
        renderCalendar();
    });

    doctorSelect.addEventListener("change", loadAvailableTimes);
    form.addEventListener("submit", async event => {
        event.preventDefault();
        if (!form.reportValidity()) return;
        if (!doctorSelect.value || !selectedDate || !selectedTime) {
            showMessage("Select a doctor, date, and available time.", true);
            return;
        }
        if (!availableDoctorIds.has(doctorSelect.value)) {
            showMessage("Select an active doctor from the list.", true);
            return;
        }
        if (bookedDates.has(toIsoDate(selectedDate))) {
            showMessage(
                "You already have an appointment on this date. Only one appointment can be booked per day.",
                true
            );
            return;
        }

        const submitButton = form.querySelector('button[type="submit"]');
        submitButton.disabled = true;
        submitButton.textContent = "Booking...";
        showMessage("", false);
        try {
            const appointment = await request("/api/appointments", {
                method: "POST",
                body: JSON.stringify({
                    doctorId: Number(doctorSelect.value),
                    appointmentTime: `${toIsoDate(selectedDate)}T${selectedTime}`,
                    service: document.getElementById("appointmentType").value,
                    notes: document.getElementById("notes").value.trim()
                })
            });
            showMessage(`Appointment #${appointment.id} booked for ${summaryDate.textContent} at ${summaryTime.textContent}.`, false);
            bookedDates.add(toIsoDate(selectedDate));
            renderCalendar();
            await loadAvailableTimes();
        } catch (error) {
            showMessage(error.message, true);
            if (selectedDate) await loadAvailableTimes();
        } finally {
            submitButton.disabled = false;
            submitButton.textContent = "Book Appointment";
        }
    });

    async function initialize() {
        try {
            const [profile, doctors, appointments] = await Promise.all([
                request("/api/patients/me"),
                request("/api/doctors"),
                request("/api/appointments/me")
            ]);
            document.getElementById("patientName").value = profile.name || "";
            document.getElementById("email").value = profile.email || "";
            document.getElementById("phone").value = profile.phone || "";

            appointments
                .filter(appointment => appointment.status !== "CANCELLED")
                .forEach(appointment => {
                    if (appointment.appointmentTime) {
                        bookedDates.add(appointment.appointmentTime.slice(0, 10));
                    }
                });
            renderCalendar();
            if (selectedDate) await loadAvailableTimes();

            availableDoctorIds = new Set(doctors.map(doctor => String(doctor.id)));
            const requestedDoctor = new URLSearchParams(window.location.search).get("doctor") ||
                sessionStorage.getItem("selectedDoctor");
            doctors.forEach(doctor => {
                const option = document.createElement("option");
                option.value = String(doctor.id);
                option.textContent = `${doctor.name} - ${doctor.specialty}`;
                doctorSelect.appendChild(option);
            });
            if (requestedDoctor) {
                const match = doctors.find(doctor =>
                    String(doctor.id) === requestedDoctor ||
                    doctor.name.toLowerCase() === requestedDoctor.toLowerCase()
                );
                if (match) doctorSelect.value = String(match.id);
            }
            if (!doctors.length) showMessage("No active doctors are available to book.", true);
        } catch (error) {
            showMessage(error.message || "Unable to load booking information.", true);
        }
    }

    renderCalendar();
    initialize();
});
