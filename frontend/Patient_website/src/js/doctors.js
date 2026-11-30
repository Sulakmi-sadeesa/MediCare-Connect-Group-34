
/*  MEDICARE CONNECT - DOCTORS PAGE Page-specific functionality only. Shared Navbar, Login Button and Mobile Sidebar are handled by components.js  */


/*  BACK BUTTON  */

function goBack() {

    if (window.history.length > 1) {

        window.history.back();

    } else {

        window.location.href = "index.html";

    }
}


/*  VIEW DOCTOR PROFILE  */

function viewProfile(doctorName) {

    // Save selected doctor
    sessionStorage.setItem(
        "selectedDoctor",
        doctorName
    );

    // Redirect to doctor profile page
    window.location.href =
        "doctor-profile.html?doctor=" +
        encodeURIComponent(doctorName);
}


/*  BOOK APPOINTMENT  */

function bookAppointment(doctorName) {

    // Save selected doctor
    sessionStorage.setItem(
        "selectedDoctor",
        doctorName
    );

    // Redirect to appointment booking page
    window.location.href =
        "appointment.html?doctor=" +
        encodeURIComponent(doctorName);
}
