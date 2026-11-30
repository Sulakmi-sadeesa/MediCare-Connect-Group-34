
// GET ELEMENTS

const modal = document.getElementById("stockModal");
const modalTitle = document.getElementById("modalTitle");

const receiveBtn = document.getElementById("receiveStock");
const adjustBtn = document.getElementById("adjustStock");
const editBtn = document.getElementById("editMedicine");

const closeBtn = document.getElementById("closeModal");
const stockForm = document.getElementById("stockForm");

const availableStock = document.getElementById("availableStock");
const movementTable = document.getElementById("movementTable");
const batchTable = document.getElementById("batchTable");

let currentStock = 0;
let actionType = "receive";


// OPEN MODAL

function openModal(type) {

    actionType = type;

    if (type === "receive") {
        modalTitle.textContent = "Receive stock";
    } else {
        modalTitle.textContent = "Adjust stock";
    }

    stockForm.reset();

    modal.classList.add("show");
}


// BUTTON EVENTS

receiveBtn.addEventListener("click", function () {
    openModal("receive");
});

adjustBtn.addEventListener("click", function () {
    openModal("adjust");
});

editBtn.addEventListener("click", function () {

    alert("Medicine editing form can be connected here.");

});


// CLOSE MODAL

closeBtn.addEventListener("click", function () {
    modal.classList.remove("show");
});

modal.addEventListener("click", function (event) {

    if (event.target === modal) {
        modal.classList.remove("show");
    }

});


// UPDATE STOCK

stockForm.addEventListener("submit", function (event) {

    event.preventDefault();

    const quantity = Number(
        document.getElementById("quantity").value
    );

    const batchNumber =
        document.getElementById("batchNumber").value.trim();

    const reason =
        document.getElementById("stockReason").value.trim();

    if (!Number.isInteger(quantity) || quantity <= 0) {
        alert("Please enter a valid quantity.");
        return;
    }

    if (actionType === "adjust" && !reason) {
        alert("Please enter an adjustment reason.");
        return;
    }

    let change;
    let movement;
    let reference;

    if (actionType === "receive") {

        currentStock += quantity;

        change = "+" + quantity + " tablets";
        movement = "Stock received";
        reference = batchNumber || "NEW-BATCH";

        // ADD NEW BATCH

        const row = document.createElement("tr");

        row.innerHTML = `
            <td><strong>${escapeHTML(reference)}</strong></td>
            <td>${new Date().toLocaleDateString("en-GB")}</td>
            <td>Pending entry</td>
            <td>${quantity} tablets</td>
            <td>New supplier</td>
            <td class="available">Available</td>
        `;

        batchTable.prepend(row);

    } else {

        if (quantity > currentStock) {
            alert("Insufficient stock available.");
            return;
        }

        currentStock -= quantity;

        change = "-" + quantity + " tablets";
        movement = "Stock adjusted";
        reference = reason;

    }

    // UPDATE STOCK DISPLAY

    availableStock.textContent = currentStock + " tablets";


    // ADD MOVEMENT RECORD

    const movementRow = document.createElement("tr");

    movementRow.innerHTML = `
        <td><strong>08 Dec • Now</strong></td>
        <td>${movement}</td>
        <td>${escapeHTML(reference)}</td>
        <td>${change}</td>
        <td>${currentStock} tablets</td>
        <td class="link-text">Staff member</td>
    `;

    movementTable.prepend(movementRow);


    // UPDATE BADGE

    const badge = document.querySelector(".stock-badge");

    if (currentStock < 50) {
        badge.textContent = "Low stock";
    } else {
        badge.textContent = "Available";
    }

    modal.classList.remove("show");

    alert("Stock updated successfully!");

});


// BASIC HTML ESCAPING FOR USER INPUT

function escapeHTML(value) {
    return String(value).replace(/[&<>"']/g, function (char) {
        return {
            "&": "&amp;",
            "<": "&lt;",
            ">": "&gt;",
            '"': "&quot;",
            "'": "&#39;"
        }[char];
    });
}


// SIDEBAR ACTIVE NAVIGATION

const navLinks = document.querySelectorAll(".nav-link");

navLinks.forEach(function (link) {

    link.addEventListener("click", function (event) {

        event.preventDefault();

        navLinks.forEach(function (item) {
            item.classList.remove("active");
        });

        link.classList.add("active");

    });

});
