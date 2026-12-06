document.addEventListener("DOMContentLoaded", function () {

    // Update footer year
    const currentYear = document.getElementById("currentYear");

    if (currentYear) {
        currentYear.textContent = new Date().getFullYear();
    }

    // Return to signup page
    const backButton = document.getElementById("backToSignup");

    if (backButton) {
        backButton.addEventListener("click", function () {
            window.location.href = "sign_up.html";
        });
    }

});