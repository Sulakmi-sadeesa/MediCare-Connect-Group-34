
/*  MEDICARE CONNECT - SIGN UP PAGE Shared Navbar and Mobile Navigation are handled by components.js.  */


/*  SHOW / HIDE PASSWORD  */

function togglePassword(id, button) {
    const input = document.getElementById(id);
    const icon = button.querySelector("i");

    const isHidden = input.type === "password";

    input.type = isHidden ? "text" : "password";

    icon.className = isHidden
        ? "fa-regular fa-eye-slash"
        : "fa-regular fa-eye";
}


/*  SIGN UP FORM VALIDATION  */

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


        /*  SHOW ERROR MESSAGE  */

        function showError(text) {

            message.textContent = text;
            message.style.color = "red";

        }


        /*  VALIDATE REQUIRED FIELDS  */

        if (!name || !email || !phone || !password || !confirmPassword) {

            showError("Please fill in all required fields.");
            return;

        }


        /*  VALIDATE SRI LANKAN MOBILE NUMBER  */

        const phonePattern = /^07[0-9]{8}$/;

        if (!phonePattern.test(phone)) {

            showError("Enter a valid 10-digit Sri Lankan mobile number.");
            return;

        }


        /*  VALIDATE PASSWORD  */

        // Password must contain at least 8 characters,
        // including one letter and one number.

        const passwordPattern = /^(?=.*[A-Za-z])(?=.*\d).{8,}$/;

        if (!passwordPattern.test(password)) {

            showError(
                "Password must have at least 8 characters, including a letter and a number."
            );

            return;

        }


        /*  CONFIRM PASSWORD  */

        if (password !== confirmPassword) {

            showError("Passwords do not match.");
            return;

        }


        /*  VALIDATE TERMS AND CONDITIONS  */

        if (!terms) {

            showError(
                "Please agree to the Terms of Service and Privacy Policy."
            );

            return;

        }


        /*  SIGN UP VALIDATION SUCCESS  */

        // Frontend validation completed.
        // Connect the backend API here to create the account.

        message.textContent =
            "Details validated. Connect the registration server to create your account.";

        message.style.color = "green";

    }
);
