
// SIDEBAR TOGGLE

const menuToggle = document.getElementById("menuToggle");
const sidebar = document.getElementById("sidebar");

menuToggle.addEventListener("click", function () {
    sidebar.classList.toggle("open");
});


// CLOSE SIDEBAR WHEN CLICKING OUTSIDE ON MOBILE

document.addEventListener("click", function (event) {

    if (
        window.innerWidth <= 700 &&
        !sidebar.contains(event.target) &&
        !menuToggle.contains(event.target)
    ) {
        sidebar.classList.remove("open");
    }

});


// REQUEST STOCK BUTTONS

const requestButtons = document.querySelectorAll(".request-btn");

requestButtons.forEach(function (button) {

    button.addEventListener("click", function () {

        const medicine = this.dataset.medicine;

        const confirmRequest = confirm(
            "Create a stock reorder request for " + medicine + "?"
        );

        if (confirmRequest) {
            alert(
                "Stock request prepared for " + medicine +
                ". Connect this action to your inventory backend to save it."
            );
        }

    });

});


// REVIEW EXPIRING BATCHES

const reviewButtons = document.querySelectorAll(".review-btn");

reviewButtons.forEach(function (button) {

    button.addEventListener("click", function () {

        const batch = this.dataset.batch;

        alert(
            "Reviewing batch: " + batch +
            "\nPlease verify expiry date and available quantity."
        );

    });

});


// CREATE REORDER REQUEST

document.getElementById("reorderBtn").addEventListener("click", function () {

    alert("Create Reorder Request\n\nSelect the medicines and quantities to reorder.");

});


// QUARANTINE RECORD

document.getElementById("quarantineBtn").addEventListener("click", function () {

    alert(
        "Quarantine Record\n\n" +
        "Medicine: Paracetamol 500 mg\n" +
        "Batch: PC-2605\n" +
        "Quantity: 24 tablets\n" +
        "Status: Quarantined"
    );

});


// SIDEBAR ACTIVE NAVIGATION

const navLinks = document.querySelectorAll(".nav-link");

navLinks.forEach(function (link) {

    link.addEventListener("click", function (event) {

        event.preventDefault();

        navLinks.forEach(function (item) {
            item.classList.remove("active");
        });

        this.classList.add("active");

    });

});


// SEARCH FUNCTION

const searchInput = document.querySelector(".search-box input");

searchInput.addEventListener("input", function () {

    const searchValue = this.value.toLowerCase();

    const rows = document.querySelectorAll("#lowStockTable tr");

    rows.forEach(function (row) {

        const medicineName = row.textContent.toLowerCase();

        row.style.display = medicineName.includes(searchValue)
            ? ""
            : "none";

    });

});
