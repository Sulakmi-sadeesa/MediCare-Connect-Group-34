
/* HERO IMAGE SLIDER */

// Get all slides and slider dots

const slides = document.querySelectorAll(".slide");

const dots = document.querySelectorAll(".dot");

// Current slide number

let currentSlide = 0;

// Automatic slider timer

let slideTimer;


/* SHOW SELECTED SLIDE */

function showSlide(index) {

    // Move to first slide after last slide

    if (index >= slides.length) {
        index = 0;
    }

    // Move to last slide before first slide

    if (index < 0) {
        index = slides.length - 1;
    }

    currentSlide = index;

    // Hide all slides

    slides.forEach(function(slide) {
        slide.classList.remove("active");
    });

    // Remove active status from dots

    dots.forEach(function(dot) {
        dot.classList.remove("active");
    });

    // Show current slide

    slides[currentSlide].classList.add("active");

    // Highlight current dot

    if (dots[currentSlide]) dots[currentSlide].classList.add("active");

}


/* NEXT / PREVIOUS BUTTON */

function changeSlide(direction) {

    showSlide(currentSlide + direction);

    // Restart automatic slider

    startAutoSlide();

}


/* SLIDER DOT BUTTON */

function goToSlide(index) {

    showSlide(index);

    startAutoSlide();

}


/* AUTOMATIC IMAGE SLIDER */

function startAutoSlide() {

    // Clear previous timer

    clearInterval(slideTimer);

    // Change image every 5 seconds

    slideTimer = setInterval(function() {

        showSlide(currentSlide + 1);

    }, 5000);

}

// Start slider when page loads

if (slides.length > 0) {
    startAutoSlide();
}


/* MOBILE NAVIGATION MENU */

const menuToggle =
    document.getElementById("menuToggle");

const navLinks =
    document.getElementById("navLinks");

if (menuToggle && navLinks) menuToggle.addEventListener("click", function() {

    navLinks.classList.toggle("show");

    const isOpen = navLinks.classList.contains("show");

    menuToggle.setAttribute(
        "aria-expanded",
        isOpen
    );

});

// Close menu when clicking a navigation link

document.querySelectorAll(".nav-links a")
    .forEach(function(link) {

        link.addEventListener("click", function() {

            if (navLinks) navLinks.classList.remove("show");

            if (menuToggle) menuToggle.setAttribute(
                "aria-expanded",
                "false"
            );

        });

    });


/* ACTIVE NAVIGATION LINK */

const navigationLinks =
    document.querySelectorAll(".nav-links a");

navigationLinks.forEach(function(link) {

    link.addEventListener("click", function() {

        navigationLinks.forEach(function(item) {
            item.classList.remove("active");
        });

        this.classList.add("active");

    });

});


/* AI ASSISTANT BUTTON */

function openAssistant() {

    window.location.href = "mediAI_assistant_beforelogin.html";

}
