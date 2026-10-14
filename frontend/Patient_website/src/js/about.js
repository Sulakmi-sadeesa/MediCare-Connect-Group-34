/* MOBILE NAVIGATION MENU */

// Get menu button
const menuToggle =
    document.getElementById("menuToggle");

// Get navigation links
const navLinks =
    document.getElementById("navLinks");

if (menuToggle && navLinks) {

    menuToggle.addEventListener("click", function() {

        // Show or hide menu
        navLinks.classList.toggle("show");

        // Check if menu is open
        const isOpen =
            navLinks.classList.contains("show");

        // Update accessibility status
        menuToggle.setAttribute(
            "aria-expanded",
            isOpen
        );

        // Change menu icon
        const menuIcon =
            menuToggle.querySelector("i");

        if (menuIcon) {

            if (isOpen) {

                menuIcon.classList.remove("fa-bars");
                menuIcon.classList.add("fa-xmark");

            } else {

                menuIcon.classList.remove("fa-xmark");
                menuIcon.classList.add("fa-bars");

            }

        }

    });

}


/* CLOSE MOBILE MENU AFTER CLICK */

document.querySelectorAll(".nav-links a")
    .forEach(function(link) {

        link.addEventListener("click", function() {

            if (navLinks) {
                navLinks.classList.remove("show");
            }

            if (menuToggle) {

                menuToggle.setAttribute(
                    "aria-expanded",
                    "false"
                );

                const menuIcon =
                    menuToggle.querySelector("i");

                if (menuIcon) {
                    menuIcon.classList.remove("fa-xmark");
                    menuIcon.classList.add("fa-bars");
                }

            }

        });

    });


/* =========================================
   SCROLL REVEAL ANIMATION
========================================= */

// Select cards and sections to animate
const revealElements = document.querySelectorAll(
    ".intro-section, " +
    ".feature-card, " +
    ".vision-card, " +
    ".panel-card"
);

// Check user's reduced-motion preference
const reduceMotion = window.matchMedia(
    "(prefers-reduced-motion: reduce)"
).matches;

// Only animate when motion is allowed
if (!reduceMotion && "IntersectionObserver" in window) {

    // Add initial animation class
    revealElements.forEach(function(element) {
        element.classList.add("reveal");
    });

    // Watch when elements enter screen
    const observer = new IntersectionObserver(

        function(entries) {

            entries.forEach(function(entry) {

                if (entry.isIntersecting) {

                    // Make element visible
                    entry.target.classList.add("visible");

                    // Stop observing after animation
                    observer.unobserve(entry.target);

                }

            });

        },

        {
            threshold: 0.08
        }

    );

    // Start watching all elements
    revealElements.forEach(function(element) {
        observer.observe(element);
    });

}


/* OPTIONAL IMAGE ERROR HANDLING */


document.querySelectorAll(
    ".clinic-card img, .panel-card img"
).forEach(function(img) {

    img.addEventListener("error", function() {

        this.style.backgroundColor = "#eaf3fc";

        // Keep the image area from collapsing
        this.style.minHeight = "150px";

    });

});
