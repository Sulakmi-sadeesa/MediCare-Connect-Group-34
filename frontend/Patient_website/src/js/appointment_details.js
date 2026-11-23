
document.addEventListener("DOMContentLoaded", () => {

    const calendarMonth =
        document.getElementById("calendarMonth");

    const calendarDays =
        document.getElementById("calendarDays");

    const prevMonth =
        document.getElementById("prevMonth");

    const nextMonth =
        document.getElementById("nextMonth");

    const selectedDateInput =
        document.getElementById("selectedDate");

    const selectedTimeInput =
        document.getElementById("selectedTime");

    const summaryDate =
        document.getElementById("summaryDate");

    const summaryTime =
        document.getElementById("summaryTime");

    const timeSlots =
        document.querySelectorAll(".time-slot");

    const appointmentForm =
        document.getElementById("appointmentForm");

    if (!calendarMonth || !calendarDays) {
        console.error("Calendar elements not found.");
        return;
    }

    const today = new Date();
    today.setHours(0, 0, 0, 0);

    let currentMonth = new Date(
        today.getFullYear(),
        today.getMonth(),
        1
    );

    let selectedDate = null;
    let selectedTime = null;

    function formatDate(date) {
        const year = date.getFullYear();
        const month = String(date.getMonth() + 1).padStart(2, "0");
        const day = String(date.getDate()).padStart(2, "0");

        return `${year}-${month}-${day}`;
    }

    function renderCalendar() {

        calendarDays.innerHTML = "";

        calendarMonth.textContent =
            currentMonth.toLocaleDateString("en-US", {
                month: "long",
                year: "numeric"
            });

        const year = currentMonth.getFullYear();
        const month = currentMonth.getMonth();

        const firstDay = new Date(year, month, 1);

        const daysInMonth =
            new Date(year, month + 1, 0).getDate();

        // Monday = 0, Sunday = 6
        const startingDay =
            (firstDay.getDay() + 6) % 7;

        for (let i = 0; i < startingDay; i++) {
            const empty = document.createElement("span");
            empty.className = "calendar-empty";
            calendarDays.appendChild(empty);
        }

        for (let day = 1; day <= daysInMonth; day++) {

            const date = new Date(year, month, day);

            const button = document.createElement("button");

            button.type = "button";
            button.textContent = day;

            if (date < today) {
                button.disabled = true;
            }

            if (
                selectedDate &&
                formatDate(date) === formatDate(selectedDate)
            ) {
                button.classList.add("selected");
            }

            button.addEventListener("click", () => {

                selectedDate = date;

                if (selectedDateInput) {
                    selectedDateInput.value = formatDate(date);
                }

                if (summaryDate) {
                    summaryDate.textContent =
                        date.toLocaleDateString("en-US", {
                            year: "numeric",
                            month: "long",
                            day: "numeric"
                        });
                }

                renderCalendar();
            });

            calendarDays.appendChild(button);
        }

        if (prevMonth) {
            prevMonth.disabled =
                year === today.getFullYear() &&
                month === today.getMonth();
        }
    }

    prevMonth?.addEventListener("click", () => {
        currentMonth.setMonth(currentMonth.getMonth() - 1);
        renderCalendar();
    });

    nextMonth?.addEventListener("click", () => {
        currentMonth.setMonth(currentMonth.getMonth() + 1);
        renderCalendar();
    });

    timeSlots.forEach(button => {

        button.addEventListener("click", () => {

            timeSlots.forEach(slot => {
                slot.classList.remove("selected");
            });

            button.classList.add("selected");

            selectedTime = button.dataset.time;

            if (selectedTimeInput) {
                selectedTimeInput.value = selectedTime;
            }

            if (summaryTime) {
                summaryTime.textContent =
                    button.textContent.trim();
            }
        });
    });

    appointmentForm?.addEventListener("submit", event => {

        event.preventDefault();

        if (!selectedDate || !selectedTime) {
            alert("Please select an appointment date and time.");
            return;
        }

        alert("Appointment details submitted (demo only).");
    });

    renderCalendar();
});