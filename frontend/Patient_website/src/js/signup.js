/* MOBILE NAVIGATION */

function toggleMenu() {
    const nav = document.getElementById("navMenu");
    nav.classList.toggle("open");
}







/* SHOW / HIDE PASSWORD */

function togglePassword(inputId, button) {
    const input = document.getElementById(inputId);

    if (input.type === "password") {
        input.type = "text";
        button.textContent = "◎";
    } else {
        input.type = "password";
        button.textContent = "◉";
    }
}







/* SIGN UP FORM VALIDATION */

document.getElementById("signupForm").addEventListener(
    "submit",
    function (event) {

        event.preventDefault();

        const name = document.getElementById("fullName").value.trim();
        const email = document.getElementById("email").value.trim();
        const phone = document.getElementById("phone").value.replace(/\s/g, "");
        const password = document.getElementById("password").value;
        const confirmPassword = document.getElementById("confirmPassword").value;
        const terms = document.getElementById("agreeTerms").checked;

        const message = document.getElementById("formMessage");

        function showError(text) {
            message.textContent = text;
            message.style.color = "red";
        }

        if (!name || !email || !phone || !password || !confirmPassword) {
            showError("Please fill in all required fields.");
            return;
        }

        // Sri Lankan mobile number validation
        const phonePattern = /^07[0-9]{8}$/;

        if (!phonePattern.test(phone)) {
            showError("Enter a valid 10-digit Sri Lankan mobile number.");
            return;
        }

        // Password must contain 8 characters,
        // at least one letter and one number.
        const passwordPattern = /^(?=.*[A-Za-z])(?=.*\d).{8,}$/;

        if (!passwordPattern.test(password)) {
            showError("Password must have at least 8 characters, including a letter and a number.");
            return;
        }

        if (password !== confirmPassword) {
            showError("Passwords do not match.");
            return;
        }

        if (!terms) {
            showError("Please agree to the Terms of Service and Privacy Policy.");
            return;
        }

        // Frontend validation completed.
        // Connect your backend API here to create the account.
        message.textContent =
            "Details validated. Connect the registration server to create your account.";

        message.style.color = "green";
    }
);