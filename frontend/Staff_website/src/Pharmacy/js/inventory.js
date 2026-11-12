
const searchInput = document.getElementById("searchInput");
const categoryFilter = document.getElementById("categoryFilter");
const statusFilter = document.getElementById("statusFilter");
const medicineTable = document.getElementById("medicineTable");

const modal = document.getElementById("medicineModal");
const addMedicineBtn = document.getElementById("addMedicineBtn");
const receiveBtn = document.getElementById("receiveBtn");
const closeModal = document.getElementById("closeModal");
const medicineForm = document.getElementById("medicineForm");

const modalTitle = document.getElementById("modalTitle");

let medicines = Array.from(medicineTable.querySelectorAll("tr"));

// SEARCH AND FILTER

function filterMedicines() {

    const searchValue = searchInput.value.toLowerCase();
    const categoryValue = categoryFilter.value;
    const statusValue = statusFilter.value;

    let visibleCount = 0;

    medicines.forEach(row => {

        const medicineName = row.innerText.toLowerCase();
        const category = row.dataset.category;
        const status = row.dataset.status;

        const matchesSearch = medicineName.includes(searchValue);
        const matchesCategory = !categoryValue || category === categoryValue;
        const matchesStatus = !statusValue || status === statusValue;

        if (matchesSearch && matchesCategory && matchesStatus) {
            row.style.display = "";
            visibleCount++;
        } else {
            row.style.display = "none";
        }

    });

    document.getElementById("resultCount").textContent =
        `Showing ${visibleCount} medicine items`;

}

searchInput.addEventListener("input", filterMedicines);
categoryFilter.addEventListener("change", filterMedicines);
statusFilter.addEventListener("change", filterMedicines);

// OPEN MODAL

function openModal(title) {
    modalTitle.textContent = title;
    modal.style.display = "flex";
}

addMedicineBtn.addEventListener("click", () => {
    medicineForm.reset();
    openModal("Add medicine");
});

receiveBtn.addEventListener("click", () => {
    medicineForm.reset();
    openModal("Receive stock");
});

// CLOSE MODAL

closeModal.addEventListener("click", () => {
    modal.style.display = "none";
});

modal.addEventListener("click", (event) => {
    if (event.target === modal) {
        modal.style.display = "none";
    }
});

// ADD MEDICINE

medicineForm.addEventListener("submit", (event) => {

    event.preventDefault();

    const name = document.getElementById("medicineName").value;
    const batch = document.getElementById("batchNumber").value;
    const quantity = Number(document.getElementById("quantity").value);
    const expiry = document.getElementById("expiryDate").value;
    const category = document.getElementById("medicineCategory").value;

    const status = quantity < 50 ? "Low stock" : "Available";

    const formattedExpiry = new Date(expiry).toLocaleDateString(
        "en-GB",
        { day: "2-digit", month: "short", year: "numeric" }
    );

    const row = document.createElement("tr");

    row.dataset.category = category;
    row.dataset.status = status;

    const cells = [
        `${name} ${category}`,
        batch,
        `${quantity} / 50`,
        formattedExpiry,
        status
    ];

    cells.forEach((value, index) => {
        const td = document.createElement("td");

        if (index === 0) {
            const strong = document.createElement("strong");
            strong.textContent = value;
            td.appendChild(strong);
        } else {
            td.textContent = value;
        }

        row.appendChild(td);
    });

    const actionCell = document.createElement("td");
    const viewButton = document.createElement("button");

    viewButton.className = "view-btn";
    viewButton.textContent = "View →";

    actionCell.appendChild(viewButton);
    row.appendChild(actionCell);

    medicineTable.appendChild(row);

    medicines.push(row);

    modal.style.display = "none";
    medicineForm.reset();

    filterMedicines();

    alert("Medicine added successfully!");

});

// VIEW MEDICINE

medicineTable.addEventListener("click", (event) => {

    if (event.target.classList.contains("view-btn")) {

        const row = event.target.closest("tr");
        const details = row.innerText;

        alert("Medicine Details:\n\n" + details);

    }

});
