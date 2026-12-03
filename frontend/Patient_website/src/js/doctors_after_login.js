/* MEDICARE CONNECT - AFTER LOGIN DOCTORS PAGE */


/* BACK BUTTON */

function goBack() {

    if (window.history.length > 1) {

        window.history.back();

    } else {

        window.location.href = "dashboard.html";

    }
}


/* VIEW DOCTOR PROFILE */

function viewProfile(doctorName) {

    // Save selected doctor

    sessionStorage.setItem(
        "selectedDoctor",
        doctorName
    );


    // Get doctor identifier

    const doctorIdentifier =
        doctorName.split(" ")[1].toLowerCase();


    // Redirect to doctor profile page

    window.location.href =
        "doctor_details.html?doctor=" +
        encodeURIComponent(doctorIdentifier);

}


/* BOOK APPOINTMENT */

function bookAppointment(doctorName) {

    // Save selected doctor

    sessionStorage.setItem(
        "selectedDoctor",
        doctorName
    );


    // Get doctor identifier

    const doctorIdentifier =
        doctorName.split(" ")[1].toLowerCase();


    // Redirect to appointment page

    window.location.href =
        "appointments.html?doctor=" +
        encodeURIComponent(doctorIdentifier);

}


/* ACTIVE SIDEBAR NAVIGATION */

const doctorsSidebar =
    document.getElementById("sidebar-container");


function highlightDoctorsLink() {

    if (!doctorsSidebar) {

        return false;

    }


    const link = doctorsSidebar.querySelector(
        '.sidebar-menu a[href="doctors_afterlogin.html"]'
    );


    if (!link) {

        return false;

    }


    const sidebarLinks =
        doctorsSidebar.querySelectorAll(
            ".sidebar-menu a"
        );


    sidebarLinks.forEach(function (sidebarLink) {

        sidebarLink.classList.toggle(
            "active",
            sidebarLink === link
        );

    });


    return true;

}


/* WAIT FOR SHARED SIDEBAR TO LOAD */

if (doctorsSidebar && !highlightDoctorsLink()) {

    const observer = new MutationObserver(function () {

        if (highlightDoctorsLink()) {

            observer.disconnect();

        }

    });


    observer.observe(doctorsSidebar, {

        childList: true,

        subtree: true

    });

}