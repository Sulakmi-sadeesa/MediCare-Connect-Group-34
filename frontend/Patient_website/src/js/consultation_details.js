
/* MEDICARE CONNECT CONSULTATION DETAILS JAVASCRIPT */

document.addEventListener("DOMContentLoaded", () => {

    "use strict";

    /* BOOK APPOINTMENT */

    const bookAppointmentBtn =
        document.getElementById("bookAppointmentBtn");

    if (bookAppointmentBtn) {

        bookAppointmentBtn.addEventListener("click", () => {

            window.location.href = "book_appointment.html";

        });

    }

});
