
document.addEventListener("DOMContentLoaded", function () {

    /*  MOBILE NAVIGATION */

    const menuToggle = document.getElementById("menuToggle");
    const navLinks = document.getElementById("navLinks");

    if (menuToggle && navLinks) {

        menuToggle.addEventListener("click", function () {

            navLinks.classList.toggle("show");

            const isOpen = navLinks.classList.contains("show");

            menuToggle.setAttribute("aria-expanded", isOpen);

            menuToggle.setAttribute(
                "aria-label",
                isOpen ? "Close navigation menu" : "Open navigation menu"
            );

            const icon = menuToggle.querySelector("i");

            if (icon) {
                icon.classList.toggle("fa-bars", !isOpen);
                icon.classList.toggle("fa-xmark", isOpen);
            }

        });

        const links = navLinks.querySelectorAll("a");

        links.forEach(function (link) {

            link.addEventListener("click", function () {

                navLinks.classList.remove("show");

                menuToggle.setAttribute("aria-expanded", "false");

                menuToggle.setAttribute(
                    "aria-label",
                    "Open navigation menu"
                );

                const icon = menuToggle.querySelector("i");

                if (icon) {
                    icon.classList.add("fa-bars");
                    icon.classList.remove("fa-xmark");
                }

            });

        });

    }


    /*  VIEW DETAILS BUTTONS */

    const detailsButtons = document.querySelectorAll(".details-btn");

    detailsButtons.forEach(function (button) {

        button.addEventListener("click", function () {

            const service = button.dataset.service;

            // Consultation Details Page
            if (service === "consultation") {

                window.location.href = "consultation_details.html";
                return;

            }

            // Other Service Details Pages
            window.location.href =
                "services_details.html?service=" +
                encodeURIComponent(service);

        });

    });


    /*  BOOK APPOINTMENT BUTTONS */

    const appointmentButtons =
        document.querySelectorAll(".appointment-btn");

    appointmentButtons.forEach(function (button) {

        button.addEventListener("click", function () {

            const service = button.dataset.service;

            window.location.href =
                "appointments.html?service=" +
                encodeURIComponent(service);

        });

    });

});
