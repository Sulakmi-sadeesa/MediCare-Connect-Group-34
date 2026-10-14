// MOBILE MENU 

const loginMenuBtn = document.getElementById("menuBtn");
const loginNavLinks = document.getElementById("navLinks");

loginMenuBtn.addEventListener("click", function () {

    const isOpen = loginNavLinks.classList.toggle("open");

    loginMenuBtn.textContent = isOpen ? "✕" : "☰";

    loginMenuBtn.setAttribute("aria-expanded", String(isOpen));

});


// SHOW / HIDE PASSWORD 

const passwordInput = document.getElementById("password");
const togglePassword = document.getElementById("togglePassword");

togglePassword.addEventListener("click", function () {

    if (passwordInput.type === "password") {

        passwordInput.type = "text";
        togglePassword.textContent = "◉";
        togglePassword.setAttribute("aria-label", "Hide password");

    } else {

        passwordInput.type = "password";
        togglePassword.textContent = "◉";
        togglePassword.setAttribute("aria-label", "Show password");

    }

});


// LOGIN FORM

const loginForm = document.getElementById("loginForm");

loginForm.addEventListener("submit", function (event) {

    event.preventDefault();

    const email = document.getElementById("email").value.trim();
    const password = document.getElementById("password").value;
    const message = document.getElementById("loginMessage");

    if (email === "" || password === "") {

        message.style.color = "red";
        message.textContent = "Please fill in all required fields.";
        return;

    }

    // Basic email or Sri Lankan mobile number validation
    const emailPattern = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
    const phonePattern = /^(?:\+94|0)7\d{8}$/;

    const normalizedPhone = email.replace(/[\s-]/g, "");

    if (!emailPattern.test(email) &&
        !phonePattern.test(normalizedPhone)) {

        message.style.color = "red";
        message.textContent =
            "Please enter a valid email or Sri Lankan mobile number.";
        return;

    }

    message.style.color = "green";
    message.textContent = "Input validated. Connecting to login service...";


});


// OTP LOGIN 

function openOTP() {

    // MOBILE MENU 

const loginMenuBtn = document.getElementById("menuBtn");
const loginNavLinks = document.getElementById("navLinks");

loginMenuBtn.addEventListener("click", function () {

    const isOpen = loginNavLinks.classList.toggle("open");

    loginMenuBtn.textContent = isOpen ? "✕" : "☰";

    loginMenuBtn.setAttribute("aria-expanded", String(isOpen));

});


// SHOW / HIDE PASSWORD

const passwordInput = document.getElementById("password");
const togglePassword = document.getElementById("togglePassword");

togglePassword.addEventListener("click", function () {

    if (passwordInput.type === "password") {

        passwordInput.type = "text";
        togglePassword.textContent = "◉";
        togglePassword.setAttribute("aria-label", "Hide password");

    } else {

        passwordInput.type = "password";
        togglePassword.textContent = "◉";
        togglePassword.setAttribute("aria-label", "Show password");

    }

});


// LOGIN FORM 

const loginForm = document.getElementById("loginForm");

loginForm.addEventListener("submit", function (event) {

    event.preventDefault();

    const email = document.getElementById("email").value.trim();
    const password = document.getElementById("password").value;
    const message = document.getElementById("loginMessage");

    if (email === "" || password === "") {

        message.style.color = "red";
        message.textContent = "Please fill in all required fields.";
        return;

    }

    // Basic email or Sri Lankan mobile number validation
    const emailPattern = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
    const phonePattern = /^(?:\+94|0)7\d{8}$/;

    const normalizedPhone = email.replace(/[\s-]/g, "");

    if (!emailPattern.test(email) &&
        !phonePattern.test(normalizedPhone)) {

        message.style.color = "red";
        message.textContent =
            "Please enter a valid email or Sri Lankan mobile number.";
        return;

    }

    message.style.color = "green";
    message.textContent = "Input validated. Connecting to login service...";

});


// OTP LOGIN 

function openOTP() {

    // Replace this with your actual OTP page.
    window.location.href = "otp-login.html";

}