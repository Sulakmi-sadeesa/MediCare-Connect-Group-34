
const form = document.getElementById("stockForm");

const medicine = document.getElementById("medicine");
const quantity = document.getElementById("quantity");
const unitCost = document.getElementById("unitCost");

const summaryMedicine = document.getElementById("summaryMedicine");
const summaryQuantity = document.getElementById("summaryQuantity");
const totalStock = document.getElementById("totalStock");
const deliveryValue = document.getElementById("deliveryValue");
const priceCalculation = document.getElementById("priceCalculation");

const currentStock = 42;

// Update receiving summary
function updateSummary() {

    const selectedMedicine = medicine.value;
    const qty = Number(quantity.value) || 0;
    const price = Number(unitCost.value) || 0;

    const total = currentStock + qty;
    const amount = qty * price;

    summaryMedicine.textContent = selectedMedicine;

    summaryQuantity.textContent = qty + " tablets";

    totalStock.textContent = total + " tablets";

    deliveryValue.textContent =
        "LKR " + amount.toLocaleString("en-LK", {
            minimumFractionDigits: 2,
            maximumFractionDigits: 2
        });

    priceCalculation.textContent =
        qty + " tablets × LKR " + price.toFixed(2);
}

// Update when inputs change
medicine.addEventListener("change", function() {

    const selectedOption = medicine.options[medicine.selectedIndex];

    unitCost.value = selectedOption.dataset.price || 0;

    updateSummary();
});

quantity.addEventListener("input", updateSummary);

unitCost.addEventListener("input", updateSummary);

// Save stock
form.addEventListener("submit", function(event) {

    event.preventDefault();

    if (!form.checkValidity()) {
        form.reportValidity();
        return;
    }

    const expiryDate = new Date(
        document.getElementById("expiry").value
    );

    const today = new Date();
    today.setHours(0, 0, 0, 0);

    if (expiryDate <= today) {
        alert("Cannot receive expired medicine stock!");
        return;
    }

    const stockData = {
        medicine: medicine.value,
        batch: document.getElementById("batch").value,
        expiry: document.getElementById("expiry").value,
        quantity: Number(quantity.value),
        unit: document.getElementById("unit").value,
        supplier: document.getElementById("supplier").value,
        invoice: document.getElementById("invoice").value,
        receivedDate: document.getElementById("receivedDate").value,
        unitCost: Number(unitCost.value),
        notes: document.getElementById("notes").value
    };

    console.log("Stock received:", stockData);

    alert("Stock-in saved successfully!");

    form.reset();

    updateSummary();
});

// Cancel form
function cancelForm() {

    const confirmCancel = confirm(
        "Are you sure you want to cancel?"
    );

    if (confirmCancel) {
        form.reset();
        updateSummary();
    }
}

// View inventory
function viewInventory() {
    window.location.href = "medicine-inventory.html";
}

// Initial summary
updateSummary();
