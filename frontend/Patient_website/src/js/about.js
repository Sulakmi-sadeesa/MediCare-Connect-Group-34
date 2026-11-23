
/*  MEDICARE CONNECT - ABOUT US PAGE Page-specific functionality only. Shared Navbar, Login Button and Mobile Sidebar are handled by components.js.  */

"use strict";


/*  SCROLL REVEAL ANIMATION  */

function initializeScrollReveal() {

    const revealElements = document.querySelectorAll(
        ".intro-section, " +
        ".feature-card, " +
        ".vision-card, " +
        ".panel-card"
    );

    if (revealElements.length === 0) {
        return;
    }

    /* CHECK REDUCED MOTION PREFERENCE */

    const reduceMotion = window.matchMedia(
        "(prefers-reduced-motion: reduce)"
    ).matches;

    /* SKIP ANIMATION WHEN NOT SUPPORTED */

    if (
        reduceMotion ||
        !("IntersectionObserver" in window)
    ) {
        return;
    }

    /* INITIAL ANIMATION STATE */

    revealElements.forEach(function (element) {

        element.classList.add("reveal");

    });

    /* CREATE INTERSECTION OBSERVER */

    const observer = new IntersectionObserver(

        function (entries) {

            entries.forEach(function (entry) {

                if (entry.isIntersecting) {

                    entry.target.classList.add("visible");

                    observer.unobserve(entry.target);

                }

            });

        },

        {
            threshold: 0.08
        }
    );

    /* OBSERVE ELEMENTS */

    revealElements.forEach(function (element) {

        observer.observe(element);

    });
}


/*  IMAGE ERROR HANDLING  */

function initializeImageErrorHandling() {

    const images = document.querySelectorAll(
        ".clinic-card img, .panel-card img"
    );

    images.forEach(function (img) {

        img.addEventListener("error", function () {

            this.style.backgroundColor = "#eaf3fc";

            this.style.minHeight = "150px";

        });

    });
}


/*  INITIALIZE ABOUT PAGE  */

function initializeAboutPage() {

    initializeScrollReveal();

    initializeImageErrorHandling();

}

if (document.readyState === "loading") {

    document.addEventListener(
        "DOMContentLoaded",
        initializeAboutPage,
        { once: true }
    );

} else {

    initializeAboutPage();

}
