
/*  SIDEBAR - DEFAULT CLOSED */

const sidebar = document.getElementById("sidebar");

const sidebarOverlay =
    document.getElementById("sidebarOverlay");

const logoToggle =
    document.getElementById("logoToggle");

const sidebarClose =
    document.getElementById("sidebarClose");


function openSidebar() {

    sidebar.classList.add("open");

    document.body.classList.add("sidebar-open");

    logoToggle.setAttribute("aria-expanded", "true");

    if (window.innerWidth <= 1050) {
        sidebarOverlay.classList.add("show");
    }

}


function closeSidebar() {

    sidebar.classList.remove("open");

    document.body.classList.remove("sidebar-open");

    sidebarOverlay.classList.remove("show");

    logoToggle.setAttribute("aria-expanded", "false");

}


function toggleSidebar() {

    if (sidebar.classList.contains("open")) {
        closeSidebar();
    } else {
        openSidebar();
    }

}


/* CLICK LOGO TO OPEN / CLOSE */

logoToggle.addEventListener("click", toggleSidebar);


/* CLOSE BUTTON */

sidebarClose.addEventListener("click", closeSidebar);


/* CLICK OUTSIDE ON MOBILE */

sidebarOverlay.addEventListener("click", closeSidebar);


/* ESCAPE KEY */

document.addEventListener("keydown", function (event) {

    if (event.key === "Escape") {
        closeSidebar();
    }

});


/* WINDOW RESIZE */

window.addEventListener("resize", function () {

    if (window.innerWidth > 1050) {
        sidebarOverlay.classList.remove("show");
    } else if (sidebar.classList.contains("open")) {
        sidebarOverlay.classList.add("show");
    }

});


/* SIDEBAR STARTS CLOSED */

closeSidebar();



/* CALENDAR */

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


const today = new Date();

today.setHours(0, 0, 0, 0);


let displayYear = today.getFullYear();

let displayMonth = today.getMonth();

let chosenDate = null;

let chosenTime = null;


/* FORMAT DATE */

function formatDate(date) {

    const day = String(date.getDate()).padStart(2, "0");

    const month =
        String(date.getMonth() + 1).padStart(2, "0");

    const year = date.getFullYear();

    return `${day}/${month}/${year}`;

}


/* DATE TO ISO */

function dateToISO(date) {

    const year = date.getFullYear();

    const month =
        String(date.getMonth() + 1).padStart(2, "0");

    const day =
        String(date.getDate()).padStart(2, "0");

    return `${year}-${month}-${day}`;

}


/* RENDER CALENDAR */

function renderCalendar() {

    calendarDays.innerHTML = "";

    const firstDay = new Date(
        displayYear,
        displayMonth,
        1
    );

    const daysInMonth = new Date(
        displayYear,
        displayMonth + 1,
        0
    ).getDate();


    calendarMonth.textContent =
        firstDay.toLocaleDateString("en-US", {
            month: "long",
            year: "numeric"
        });


    const startingDay =
        (firstDay.getDay() + 6) % 7;


    for (let i = 0; i < startingDay; i++) {

        const empty = document.createElement("span");

        empty.className = "calendar-empty";

        calendarDays.appendChild(empty);

    }


    for (let day = 1; day <= daysInMonth; day++) {

        const date = new Date(
            displayYear,
            displayMonth,
            day
        );

        const button = document.createElement("button");

        button.type = "button";

        button.textContent = day;


        if (date < today) {
            button.disabled = true;
        }


        if (
            chosenDate &&
            dateToISO(date) === dateToISO(chosenDate)
        ) {

            button.classList.add("selected");

        }


        button.addEventListener("click", function () {

            chosenDate = date;

            selectedDateInput.value = dateToISO(date);

            summaryDate.textContent = formatDate(date);

            renderCalendar();

        });


        calendarDays.appendChild(button);

    }


    prevMonth.disabled =
        displayYear === today.getFullYear() &&
        displayMonth === today.getMonth();

}


/* PREVIOUS MONTH */

prevMonth.addEventListener("click", function () {

    const previous = new Date(
        displayYear,
        displayMonth - 1,
        1
    );

    if (
        previous.getFullYear() < today.getFullYear() ||
        (
            previous.getFullYear() === today.getFullYear() &&
            previous.getMonth() < today.getMonth()
        )
    ) {
        return;
    }

    displayYear = previous.getFullYear();

    displayMonth = previous.getMonth();

    renderCalendar();

});


/* NEXT MONTH */

nextMonth.addEventListener("click", function () {

    const next = new Date(
        displayYear,
        displayMonth + 1,
        1
    );

    displayYear = next.getFullYear();

    displayMonth = next.getMonth();

    renderCalendar();

});


/*  TIME SELECTION */

const timeButtons =
    document.querySelectorAll(".time-slot");


function formatTime(time) {

    const [hours, minutes] =
        time.split(":").map(Number);

    const period =
        hours >= 12 ? "p.m." : "a.m.";

    const hour12 =
        hours % 12 || 12;

    return (
        `${String(hour12).padStart(2, "0")}.` +
        `${String(minutes).padStart(2, "0")} ${period}`
    );

}


timeButtons.forEach(function (button) {

    button.addEventListener("click", function () {

        timeButtons.forEach(function (item) {

            item.classList.remove("selected");

            item.setAttribute("aria-pressed", "false");

        });


        button.classList.add("selected");

        button.setAttribute("aria-pressed", "true");


        chosenTime = button.dataset.time;

        selectedTimeInput.value = chosenTime;

        summaryTime.textContent = formatTime(chosenTime);

    });

});


/* FORM SUBMISSION */

const appointmentForm =
    document.getElementById("appointmentForm");


appointmentForm.addEventListener("submit", function (event) {

    event.preventDefault();


    if (!appointmentForm.checkValidity()) {

        appointmentForm.reportValidity();

        return;

    }


    if (!chosenDate) {

        alert("Please select an appointment date.");

        return;

    }


    if (!chosenTime) {

        alert("Please select an appointment time.");

        return;

    }


    const appointment = {

        patientName:
            document.getElementById("patientName").value.trim(),

        email:
            document.getElementById("email").value.trim(),

        phone:
            document.getElementById("phone").value.trim(),

        age:
            document.getElementById("age").value,

        appointmentType:
            document.getElementById("appointmentType").value,

        doctorName:
            document.getElementById("doctorName").value,

        date:
            selectedDateInput.value,

        time:
            selectedTimeInput.value,

        notes:
            document.getElementById("notes").value.trim()

    };


    alert(
        "Appointment details entered successfully!\n\n" +
        "Patient: " + appointment.patientName + "\n" +
        "Doctor: " + appointment.doctorName + "\n" +
        "Date: " + formatDate(chosenDate) + "\n" +
        "Time: " + formatTime(chosenTime) + "\n\n" +
        "Demo only: Your appointment has not been confirmed."
    );

});


/* INITIALIZE */

renderCalendar();
