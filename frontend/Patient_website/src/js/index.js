
/*  MEDICARE CONNECT - HOME PAGE Page-specific JavaScript only. Navbar and Mobile Navigation are handled by components.js.  */


/*  HERO IMAGE SLIDER  */

// Get all slides and slider dots
const slides = document.querySelectorAll(
    ".hero-slider .slide"
);

const dots = document.querySelectorAll(
    ".hero-slider .slider-dots .dot"
);

// Current slide index
let currentSlide = 0;

// Automatic slider timer
let slideTimer;


/*  SHOW SELECTED SLIDE  */

function showSlide(index) {

    // Stop if no slides exist
    if (slides.length === 0) {
        return;
    }

    // Move to first slide after last slide
    if (index >= slides.length) {
        index = 0;
    }

    // Move to last slide before first slide
    if (index < 0) {
        index = slides.length - 1;
    }

    currentSlide = index;

    // Remove active class from all slides
    slides.forEach(function(slide) {
        slide.classList.remove("active");
    });

    // Remove active class from all dots
    dots.forEach(function(dot) {
        dot.classList.remove("active");
    });

    // Show current slide
    slides[currentSlide].classList.add("active");

    // Highlight current dot
    if (dots[currentSlide]) {
        dots[currentSlide].classList.add("active");
    }

}


/*  NEXT / PREVIOUS SLIDE  */

function changeSlide(direction) {

    showSlide(currentSlide + direction);

    // Restart automatic slider
    startAutoSlide();

}


/*  SLIDER DOT BUTTON  */

function goToSlide(index) {

    showSlide(index);

    // Restart automatic slider
    startAutoSlide();

}


/*  AUTOMATIC IMAGE SLIDER  */

function startAutoSlide() {

    // Clear previous timer
    clearInterval(slideTimer);

    // Stop if there is only one slide
    if (slides.length <= 1) {
        return;
    }

    // Change slide every 5 seconds
    slideTimer = setInterval(function() {

        showSlide(currentSlide + 1);

    }, 5000);

}


/*  INITIALIZE SLIDER  */

function initializeSlider() {

    if (slides.length === 0) {
        return;
    }

    // Show first slide if none is active
    const activeIndex = Array.from(slides).findIndex(
        function(slide) {
            return slide.classList.contains("active");
        }
    );

    showSlide(activeIndex >= 0 ? activeIndex : 0);

    // Start automatic slider
    startAutoSlide();

}


/*  AI ASSISTANT BUTTON  */

function openAssistant() {

    window.location.href =
        "mediAI_assistant_beforelogin.html";

}


/*  START HOME PAGE  */

initializeSlider();
