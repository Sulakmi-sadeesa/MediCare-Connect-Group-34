/* MEDICARE CONNECT - AFTER LOGIN SERVICES PAGE */


document.addEventListener("DOMContentLoaded", function () {


    /* VIEW DETAILS BUTTONS */

    const detailsButtons =
        document.querySelectorAll(
            ".services-page .details-btn"
        );


    detailsButtons.forEach(function (button) {

        button.addEventListener("click", function () {

            const service = button.dataset.service;


            if (!service) {

                return;
            }


            /* CONSULTATION DETAILS PAGE */

            if (service === "consultation") {

                window.location.href =
                    "consultation_details.html";

                return;
            }


            /* OTHER SERVICE DETAILS */

            alert(
                "More details about this service will be available soon."
            );

        });

    });


    /* BOOK APPOINTMENT BUTTONS */

    const appointmentButtons =
        document.querySelectorAll(
            ".services-page .appointment-btn"
        );


    appointmentButtons.forEach(function (button) {

        button.addEventListener("click", function () {

            const service = button.dataset.service;


            if (!service) {

                return;
            }


            /* SAVE SELECTED SERVICE */

            sessionStorage.setItem(
                "selectedService",
                service
            );


            /* REDIRECT TO APPOINTMENTS PAGE */

            window.location.href =
                "appointments.html?service=" +
                encodeURIComponent(service);

        });

    });


    /* ACTIVE SIDEBAR NAVIGATION */

    const sidebarContainer =
        document.getElementById(
            "sidebar-container"
        );


    function highlightServicesLink() {

        if (!sidebarContainer) {

            return false;
        }


        const servicesLink =
            sidebarContainer.querySelector(
                '.sidebar-menu a[href="services_afterlogin.html"]'
            );


        if (!servicesLink) {

            return false;
        }


        const sidebarLinks =
            sidebarContainer.querySelectorAll(
                ".sidebar-menu a"
            );


        sidebarLinks.forEach(function (link) {

            link.classList.toggle(
                "active",
                link === servicesLink
            );

        });


        return true;

    }


    /* WAIT FOR SHARED SIDEBAR TO LOAD */

    if (
        sidebarContainer &&
        !highlightServicesLink()
    ) {

        const sidebarObserver =
            new MutationObserver(function () {

                if (highlightServicesLink()) {

                    sidebarObserver.disconnect();

                }

            });


        sidebarObserver.observe(
            sidebarContainer,
            {
                childList: true,
                subtree: true
            }
        );

    }

});