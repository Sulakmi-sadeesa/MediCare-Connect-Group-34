
/* SIDEBAR - DEFAULT CLOSED */

const sidebar =
    document.getElementById("sidebar");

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


/* CLICK LOGO */

logoToggle.addEventListener("click", toggleSidebar);


/* CLOSE BUTTON */

sidebarClose.addEventListener("click", closeSidebar);


/* MOBILE OVERLAY */

sidebarOverlay.addEventListener("click", closeSidebar);


/* ESCAPE KEY */

document.addEventListener("keydown", function (event) {

    if (event.key === "Escape") {

        closeSidebar();

    }

});


/* RESIZE */

window.addEventListener("resize", function () {

    if (window.innerWidth > 1050) {

        sidebarOverlay.classList.remove("show");

    } else if (sidebar.classList.contains("open")) {

        sidebarOverlay.classList.add("show");

    }

});


/* INITIAL STATE */

closeSidebar();



/*  TOAST NOTIFICATION */

const toast =
    document.getElementById("toast");

let toastTimer;


function showToast(message) {

    toast.textContent = message;

    toast.classList.add("show");

    clearTimeout(toastTimer);

    toastTimer = setTimeout(function () {

        toast.classList.remove("show");

    }, 3000);

}



/* COPY TEXT */

async function copyText(text) {

    try {

        await navigator.clipboard.writeText(text);

        showToast("Copied to clipboard!");

    } catch (error) {

        showToast(
            "Clipboard unavailable. Please copy the text manually."
        );

    }

}


/* COPY DOCTOR PHONE */

document.getElementById("copyPhoneBtn")
    .addEventListener("click", function () {

        const phone =
            document.getElementById("doctorPhone").textContent.trim();

        copyText(phone);

    });


/* COPY APPOINTMENT ID */

document.getElementById("copyAppointmentBtn")
    .addEventListener("click", function () {

        const appointmentId =
            document.getElementById("appointmentId").textContent.trim();

        copyText(appointmentId);

    });



/*  APPOINTMENT DATE */

/*
   Screenshot example:
   25 October 2026

   Date can later be loaded from a backend.
*/

const appointmentDate = new Date(2026, 9, 25);

const today = new Date();

today.setHours(0, 0, 0, 0);


const dateDifference =
    appointmentDate.getTime() - today.getTime();

const daysRemaining =
    Math.ceil(dateDifference / (1000 * 60 * 60 * 24));


const daysRemainingElement =
    document.getElementById("daysRemaining");


if (daysRemaining > 0) {

    daysRemainingElement.textContent =
        `Upcoming in ${daysRemaining} days`;

} else if (daysRemaining === 0) {

    daysRemainingElement.textContent =
        "Appointment is today";

} else {

    daysRemainingElement.textContent =
        "Appointment date has passed";

}



/*  RESCHEDULE APPOINTMENT */

const rescheduleBtn =
    document.getElementById("rescheduleBtn");


rescheduleBtn.addEventListener("click", function () {

    // Opens the appointment booking page.
    // A real reschedule must be processed by the backend.

    window.location.href = "book_appointment.html";

});



/* CANCEL APPOINTMENT */

const cancelAppointmentBtn =
    document.getElementById("cancelAppointmentBtn");

const appointmentStatus =
    document.getElementById("appointmentStatus");


cancelAppointmentBtn.addEventListener("click", function () {

    const confirmed = confirm(
        "Are you sure you want to cancel this appointment?\n\n" +
        "This is a frontend demo and will not cancel a real booking."
    );

    if (!confirmed) {

        return;

    }


    // Visual demo only
    appointmentStatus.innerHTML =
        '<i class="fa-solid fa-circle"></i> Cancelled (Demo)';

    appointmentStatus.classList.add("cancelled");


    // Disable action buttons
    cancelAppointmentBtn.disabled = true;

    rescheduleBtn.disabled = true;


    showToast(
        "Demo status changed. No real appointment was cancelled."
    );

});
