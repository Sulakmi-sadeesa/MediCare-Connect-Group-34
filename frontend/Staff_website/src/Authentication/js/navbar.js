/* STAFF COMMON NAVBAR */

document.addEventListener("DOMContentLoaded", async () => {

    const navbarContainer =
        document.getElementById("navbar-container");

    if (!navbarContainer) return;

    try {

        const response = await fetch("navbar.html");

        if (!response.ok) {
            throw new Error("Navbar loading failed");
        }

        navbarContainer.innerHTML = await response.text();

        initializeStaffNavbar();

    } catch (error) {

        console.error("Navbar error:", error);

    }

});


/* PROFILE DROPDOWN */

function initializeStaffNavbar() {

    const profileBtn =
        document.getElementById("staffProfileBtn");

    const profileMenu =
        document.getElementById("staffProfileMenu");

    if (profileBtn && profileMenu) {

        profileBtn.addEventListener("click", (event) => {

            event.stopPropagation();

            const isOpen =
                profileMenu.classList.toggle("active");

            profileBtn.setAttribute(
                "aria-expanded",
                String(isOpen)
            );

        });

        document.addEventListener("click", (event) => {

            if (!event.target.closest(".staff-profile-wrapper")) {

                profileMenu.classList.remove("active");

                profileBtn.setAttribute(
                    "aria-expanded",
                    "false"
                );

            }

        });

        document.addEventListener("keydown", (event) => {

            if (event.key === "Escape") {

                profileMenu.classList.remove("active");

                profileBtn.setAttribute(
                    "aria-expanded",
                    "false"
                );

            }

        });

    }

}