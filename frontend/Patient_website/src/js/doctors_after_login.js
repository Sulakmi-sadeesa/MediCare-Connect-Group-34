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


/* PAGINATION */

let doctorCurrentPage = 1;

const totalDoctorPages = 3;


/* SHOW SELECTED PAGE */

function showPage(page) {

    // Validate page number

    if (page < 1 || page > totalDoctorPages) {

        return;

    }


    const grid =
        document.getElementById("doctorsGrid");


    if (!grid) {

        return;

    }


    doctorCurrentPage = page;


    // Update active pagination button

    const buttons =
        document.querySelectorAll(".page-btn");


    buttons.forEach(function (button) {

        const buttonPage =
            Number(button.textContent.trim());


        button.classList.toggle(
            "active",
            buttonPage === page
        );

    });


    // Get existing doctor cards

    const cards =
        grid.querySelectorAll(".doctor-card");


    // Display doctor cards on page 1

    cards.forEach(function (card) {

        card.style.display =
            page === 1 ? "" : "none";

    });


    // Empty message for other pages

    let emptyMessage =
        document.getElementById("emptyDoctors");


    if (page !== 1) {

        if (!emptyMessage) {

            emptyMessage =
                document.createElement("p");


            emptyMessage.id = "emptyDoctors";


            emptyMessage.style.padding = "35px";

            emptyMessage.style.textAlign = "center";

            emptyMessage.style.gridColumn = "1 / -1";


            grid.appendChild(emptyMessage);

        }


        emptyMessage.textContent =
            "No additional doctor profiles are available yet.";

    } else if (emptyMessage) {

        emptyMessage.remove();

    }

}


/* PREVIOUS AND NEXT PAGE */

function changePage(direction) {

    const newPage =
        doctorCurrentPage + direction;


    showPage(newPage);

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