
/* MOBILE NAVIGATION */

function toggleMenu() {
    const nav = document.getElementById("navMenu");
    nav.classList.toggle("open");
}







/* BACK BUTTON */

function goBack() {
    if (window.history.length > 1) {
        window.history.back();
    } else {
        window.location.href = "index.html";
    }
}







/* VIEW DOCTOR PROFILE */

function viewProfile(doctorName) {

    // Save selected doctor name
    sessionStorage.setItem("selectedDoctor", doctorName);

    // Change this filename if your profile page
    // uses a different name.
    window.location.href =
        "doctor-profile.html?doctor=" +
        encodeURIComponent(doctorName);
}







/* BOOK APPOINTMENT */

function bookAppointment(doctorName) {

    // Save selected doctor
    sessionStorage.setItem("selectedDoctor", doctorName);

    // Redirect to appointment booking page
    window.location.href =
        "appointment.html?doctor=" +
        encodeURIComponent(doctorName);
}







/* PAGINATION */

// Six doctor cards are supplied in this design.
// Page 1 displays them. Additional pages can be
// populated when more doctor records are available.

let doctorCurrentPage = 1;

const totalDoctorPages = 3;

function showPage(page) {

    if (page < 1 || page > totalDoctorPages) {
        return;
    }

    doctorCurrentPage = page;

    const buttons =
        document.querySelectorAll(".page-btn");

    buttons.forEach(function(button) {

        button.classList.remove("active");

        if (Number(button.textContent) === page) {
            button.classList.add("active");
        }

    });

    // Only page 1 currently has doctor records.
    // Do not repeat the same doctors on other pages.
    const grid = document.getElementById("doctorsGrid");

    const cards = grid.querySelectorAll(".doctor-card");

    cards.forEach(function(card) {
        card.style.display = page === 1 ? "" : "none";
    });

    let emptyMessage = document.getElementById("emptyDoctors");

    if (page !== 1) {

        if (!emptyMessage) {
            emptyMessage = document.createElement("p");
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







/* PREVIOUS / NEXT PAGE */

function changePage(direction) {

    const newPage = doctorCurrentPage + direction;

    showPage(newPage);
}