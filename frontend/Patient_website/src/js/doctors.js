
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


/*  PAGINATION  */

// Six doctor cards are currently available.
// Page 1 displays all six doctors.

let doctorCurrentPage = 1;

const totalDoctorPages = 3;


function showPage(page) {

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

    // Only page 1 has doctor records
    cards.forEach(function (card) {

        card.style.display =
            page === 1 ? "" : "none";

    });

    // Empty state for pages without records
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


/*  PREVIOUS / NEXT PAGE  */

function changePage(direction) {

    const newPage =
        doctorCurrentPage + direction;

    showPage(newPage);
}
