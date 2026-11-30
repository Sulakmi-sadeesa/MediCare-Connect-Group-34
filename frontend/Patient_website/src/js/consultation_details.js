/* MEDICARE CONNECT - AFTER LOGIN CONSULTATION DETAILS */

/*
    Shared Navbar and Sidebar are handled
    by components.js.
*/


document.addEventListener("DOMContentLoaded", () => {

    "use strict";


    /* BOOK APPOINTMENT */

    const bookAppointmentBtn =
        document.getElementById("bookAppointmentBtn");


    if (bookAppointmentBtn) {

        bookAppointmentBtn.addEventListener("click", () => {

            window.location.href =
                "book_appointment.html";

        });

    }

});