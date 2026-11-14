
const logoBtn = document.getElementById("logoBtn");
const sidebar = document.getElementById("sidebar");
const overlay = document.getElementById("overlay");

// LOGO CLICK - OPEN / CLOSE SIDEBAR

logoBtn.addEventListener("click", function () {

    sidebar.classList.toggle("open");
    overlay.classList.toggle("show");

});

// OVERLAY CLICK - CLOSE SIDEBAR

overlay.addEventListener("click", function () {

    sidebar.classList.remove("open");
    overlay.classList.remove("show");

});

// SIDEBAR NAVIGATION ACTIVE STATE

const navLinks = document.querySelectorAll(".nav-link");

navLinks.forEach(function (link) {

    link.addEventListener("click", function (event) {

        event.preventDefault();

        navLinks.forEach(function (item) {
            item.classList.remove("active");
        });

        link.classList.add("active");

        // Close sidebar on mobile
        if (window.innerWidth <= 900) {

            sidebar.classList.remove("open");
            overlay.classList.remove("show");

        }

    });

});

// ESCAPE KEY - CLOSE SIDEBAR

document.addEventListener("keydown", function (event) {

    if (event.key === "Escape") {

        sidebar.classList.remove("open");
        overlay.classList.remove("show");

    }

});

// RESET SIDEBAR WHEN SCREEN RESIZES

window.addEventListener("resize", function () {

    if (window.innerWidth > 900) {

        sidebar.classList.remove("open");
        overlay.classList.remove("show");

    }

});
