
// ========================================
// MEDICARE CONNECT - PHARMACY INVENTORY
// Frontend demo using sample inventory data
// ========================================

// SAMPLE MEDICINE DATA
let medicines = [
  {
    id: 1,
    name: "Amlodipine 5 mg",
    type: "Tablet",
    batch: "AM-2608",
    quantity: 42,
    reorder: 50,
    expiry: "2027-08-30",
    status: "Low stock"
  },
  {
    id: 2,
    name: "Atorvastatin 10 mg",
    type: "Tablet",
    batch: "AT-2610",
    quantity: 320,
    reorder: 60,
    expiry: "2027-10-31",
    status: "Active"
  },
  {
    id: 3,
    name: "Paracetamol 500 mg",
    type: "Tablet",
    batch: "PC-2609",
    quantity: 1250,
    reorder: 200,
    expiry: "2027-09-30",
    status: "Active"
  },
  {
    id: 4,
    name: "Cetirizine 10 mg",
    type: "Tablet",
    batch: "CT-2606",
    quantity: 28,
    reorder: 50,
    expiry: "2027-06-30",
    status: "Low stock"
  },
  {
    id: 5,
    name: "ORS sachet",
    type: "20.5 g",
    batch: "OR-2612",
    quantity: 18,
    reorder: 40,
    expiry: "2026-12-28",
    status: "Expiring"
  },
  {
    id: 6,
    name: "Vitamin C 500 mg",
    type: "Tablet",
    batch: "VC-2611",
    quantity: 240,
    reorder: 50,
    expiry: "2027-01-31",
    status: "Active"
  }
];

// Screenshot statistics are illustrative.
// Only the six sample medicines above are loaded.
const demoTotals = {
  medicines: 128,
  lowStock: 3,
  expiring: 2,
  dispensed: 16
};

let currentPage = 1;
const rowsPerPage = 6;
let filteredMedicines = [...medicines];

// Fixed screenshot date for sample-data demonstration.
// Replace with server time when backend is connected.
const referenceDate = new Date("2026-12-08T00:00:00");

// ========================================
// SIDEBAR
// ========================================

const menuToggle = document.getElementById("menuToggle");
const sidebarOverlay = document.getElementById("sidebarOverlay");

function toggleSidebar() {
  if (window.innerWidth <= 900) {
    document.body.classList.toggle("sidebar-open");
  } else {
    document.body.classList.toggle("sidebar-collapsed");
  }
}

menuToggle.addEventListener("click", toggleSidebar);

sidebarOverlay.addEventListener("click", () => {
  document.body.classList.remove("sidebar-open");
});

window.addEventListener("resize", () => {
  if (window.innerWidth > 900) {
    document.body.classList.remove("sidebar-open");
  }
});

// ========================================
// HELPERS
// ========================================

function formatDate(dateString) {
  const date = new Date(dateString + "T00:00:00");

  return date.toLocaleDateString("en-GB", {
    day: "2-digit",
    month: "short",
    year: "numeric"
  });
}

function daysUntilExpiry(dateString) {
  const expiry = new Date(dateString + "T00:00:00");

  return Math.ceil(
    (expiry.getTime() - referenceDate.getTime()) /
    (1000 * 60 * 60 * 24)
  );
}

function calculateStatus(medicine) {
  const days = daysUntilExpiry(medicine.expiry);

  if (days < 0) {
    return "Expired";
  }

  if (days <= 30) {
    return "Expiring";
  }

  if (medicine.quantity < medicine.reorder) {
    return "Low stock";
  }

  return "Active";
}

function refreshStatuses() {
  medicines.forEach(medicine => {
    medicine.status = calculateStatus(medicine);
  });
}

function getStatusClass(status) {
  return status.replace(/\s+/g, "-");
}

function showMessage(elementId, message, type = "success") {
  const element = document.getElementById(elementId);
  element.textContent = message;
  element.className = "form-message " + type;
}

// ========================================
// STATISTICS
// ========================================

function updateStatistics() {
  // Preserve screenshot totals for initial sample view.
  // Backend should provide real aggregate totals later.
  document.getElementById("medicineCount").textContent =
    demoTotals.medicines;

  document.getElementById("lowStockCount").textContent =
    demoTotals.lowStock;

  document.getElementById("expiringCount").textContent =
    demoTotals.expiring;

  document.getElementById("dispensedCount").textContent =
    demoTotals.dispensed;
}

// ========================================
// RENDER INVENTORY TABLE
// ========================================

function renderTable() {
  const tableBody = document.getElementById("inventoryTableBody");
  tableBody.innerHTML = "";

  const start = (currentPage - 1) * rowsPerPage;
  const end = start + rowsPerPage;

  const pageMedicines = filteredMedicines.slice(start, end);

  if (pageMedicines.length === 0) {
    tableBody.innerHTML = `
      <tr>
        <td colspan="7" style="text-align:center;padding:30px;">
          No medicine records found.
        </td>
      </tr>
    `;
  }

  pageMedicines.forEach(medicine => {
    const row = document.createElement("tr");

    row.innerHTML = `
      <td>
        <span class="medicine-name"></span>
        <span class="medicine-type"></span>
      </td>

      <td class="batch-cell"></td>

      <td>${medicine.quantity.toLocaleString()}</td>

      <td>${medicine.reorder.toLocaleString()}</td>

      <td>${formatDate(medicine.expiry)}</td>

      <td>
        <span class="status ${getStatusClass(medicine.status)}">
          ${medicine.status}
        </span>
      </td>

      <td>
        <button class="table-action" data-id="${medicine.id}">
          ${medicine.status === "Low stock" ? "Stock-in" :
            medicine.status === "Expiring" || medicine.status === "Expired"
            ? "Review batch" : "View batch"}
        </button>
      </td>
    `;

    row.querySelector(".medicine-name").textContent = medicine.name;
    row.querySelector(".medicine-type").textContent = medicine.type;
    row.querySelector(".batch-cell").textContent = medicine.batch;

    row.querySelector(".table-action").addEventListener("click", () => {
      selectMedicine(medicine.id);
    });

    tableBody.appendChild(row);
  });

  const displayedEnd = Math.min(end, filteredMedicines.length);

  document.getElementById("tableInfo").textContent =
    filteredMedicines.length === 0
      ? "Showing 0 medicine items"
      : `Showing ${start + 1}–${displayedEnd} of ${filteredMedicines.length} loaded medicine records`;

  renderPagination();
}

// ========================================
// SEARCH AND FILTERS
// ========================================

function filterMedicines() {
  const search = document.getElementById("medicineSearch")
    .value.toLowerCase().trim();

  const stockStatus = document.getElementById("stockFilter").value;
  const expiryFilter = document.getElementById("expiryFilter").value;

  filteredMedicines = medicines.filter(medicine => {
    const matchesSearch =
      medicine.name.toLowerCase().includes(search) ||
      medicine.type.toLowerCase().includes(search) ||
      medicine.batch.toLowerCase().includes(search);

    const matchesStatus =
      stockStatus === "all" ||
      medicine.status === stockStatus;

    const days = daysUntilExpiry(medicine.expiry);

    let matchesExpiry = true;

    if (expiryFilter === "30") {
      matchesExpiry = days >= 0 && days <= 30;
    } else if (expiryFilter === "90") {
      matchesExpiry = days >= 0 && days <= 90;
    } else if (expiryFilter === "expired") {
      matchesExpiry = days < 0;
    }

    return matchesSearch && matchesStatus && matchesExpiry;
  });

  currentPage = 1;
  renderTable();
}

document.getElementById("medicineSearch")
  .addEventListener("input", filterMedicines);

document.getElementById("stockFilter")
  .addEventListener("change", filterMedicines);

document.getElementById("expiryFilter")
  .addEventListener("change", filterMedicines);

// ========================================
// PAGINATION
// ========================================

function renderPagination() {
  const container = document.getElementById("pagination");
  container.innerHTML = "";

  const totalPages = Math.ceil(filteredMedicines.length / rowsPerPage);

  function addPageButton(label, page, disabled = false, active = false) {
    const button = document.createElement("button");

    button.textContent = label;
    button.disabled = disabled;

    if (active) {
      button.classList.add("active");
    }

    button.addEventListener("click", () => {
      currentPage = page;
      renderTable();
    });

    container.appendChild(button);
  }

  addPageButton("‹", currentPage - 1, currentPage === 1);

  for (let page = 1; page <= totalPages; page++) {
    addPageButton(
      page.toString(),
      page,
      false,
      page === currentPage
    );
  }

  addPageButton(
    "›",
    currentPage + 1,
    currentPage >= totalPages
  );
}

// ========================================
// POPULATE MEDICINE SELECTS
// ========================================

function populateMedicineSelects() {
  const stockSelect = document.getElementById("stockMedicine");
  const dispenseSelect = document.getElementById("dispenseMedicine");

  const previousStock = stockSelect.value;
  const previousDispense = dispenseSelect.value;

  stockSelect.innerHTML = "";
  dispenseSelect.innerHTML = "";

  medicines.forEach(medicine => {
    const stockOption = document.createElement("option");
    stockOption.value = medicine.id;
    stockOption.textContent = medicine.name;
    stockSelect.appendChild(stockOption);

    const dispenseOption = document.createElement("option");
    dispenseOption.value = medicine.id;
    dispenseOption.textContent = medicine.name + " • " + medicine.batch;
    dispenseSelect.appendChild(dispenseOption);
  });

  stockSelect.value = previousStock || "1";
  dispenseSelect.value = previousDispense || "1";

  updateAvailableStock();
}

// ========================================
// SELECT MEDICINE FROM TABLE
// ========================================

function selectMedicine(id) {
  const medicine = medicines.find(item => item.id === id);

  if (!medicine) return;

  document.getElementById("stockMedicine").value = medicine.id;
  document.getElementById("batchNumber").value = medicine.batch;
  document.getElementById("expiryDate").value = medicine.expiry;

  document.getElementById("stockFormCard").scrollIntoView({
    behavior: "smooth",
    block: "center"
  });

  document.getElementById("stockQuantity").focus();
}

// ========================================
// STOCK-IN BUTTON
// ========================================

document.getElementById("topStockBtn").addEventListener("click", () => {
  document.getElementById("stockFormCard").scrollIntoView({
    behavior: "smooth",
    block: "center"
  });

  document.getElementById("stockQuantity").focus();
});

// ========================================
// SAVE STOCK-IN
// ========================================

document.getElementById("stockForm").addEventListener("submit", event => {
  event.preventDefault();

  const medicineId = Number(
    document.getElementById("stockMedicine").value
  );

  const batch = document.getElementById("batchNumber").value.trim();

  const quantity = Number(
    document.getElementById("stockQuantity").value
  );

  const expiry = document.getElementById("expiryDate").value;

  const supplier = document.getElementById("supplier").value;

  const unitCost = Number(
    document.getElementById("unitCost").value || 0
  );

  if (!batch || !expiry || !Number.isInteger(quantity) || quantity <= 0) {
    showMessage(
      "stockMessage",
      "Please complete all required stock fields correctly.",
      "error"
    );
    return;
  }

  if (unitCost < 0) {
    showMessage("stockMessage", "Unit cost cannot be negative.", "error");
    return;
  }

  if (daysUntilExpiry(expiry) < 0) {
    showMessage(
      "stockMessage",
      "Expired batches cannot be received as usable stock.",
      "error"
    );
    return;
  }

  const medicine = medicines.find(item => item.id === medicineId);

  if (!medicine) return;

  // Separate batches are stored as separate inventory rows.
  const existingBatch = medicines.find(item =>
    item.name === medicine.name && item.batch === batch
  );

  if (existingBatch) {
    if (existingBatch.expiry !== expiry) {
      showMessage(
        "stockMessage",
        "Batch expiry does not match the existing batch record.",
        "error"
      );
      return;
    }

    existingBatch.quantity += quantity;
  } else {
    medicines.push({
      id: Math.max(...medicines.map(item => item.id)) + 1,
      name: medicine.name,
      type: medicine.type,
      batch,
      quantity,
      reorder: medicine.reorder,
      expiry,
      status: "Active",
      supplier,
      unitCost
    });
  }

  refreshStatuses();
  populateMedicineSelects();
  filterMedicines();

  showMessage(
    "stockMessage",
    `${quantity} units of ${medicine.name} recorded successfully in this demo.`
  );
});

// ========================================
// DISPENSING MODAL
// ========================================

const modal = document.getElementById("dispenseModal");

function openDispensingModal() {
  modal.classList.add("show");
  modal.setAttribute("aria-hidden", "false");
  updateAvailableStock();
  document.getElementById("prescriptionId").focus();
}

function closeDispensingModal() {
  modal.classList.remove("show");
  modal.setAttribute("aria-hidden", "true");
}

document.getElementById("dispenseTopBtn")
  .addEventListener("click", openDispensingModal);

document.getElementById("openDispensing")
  .addEventListener("click", openDispensingModal);

document.getElementById("closeModal")
  .addEventListener("click", closeDispensingModal);

document.getElementById("cancelDispense")
  .addEventListener("click", closeDispensingModal);

modal.addEventListener("click", event => {
  if (event.target === modal) closeDispensingModal();
});

document.addEventListener("keydown", event => {
  if (event.key === "Escape") {
    closeDispensingModal();
  }
});

// ========================================
// DISPENSING VALIDATION
// ========================================

function updateAvailableStock() {
  const id = Number(
    document.getElementById("dispenseMedicine").value
  );

  const medicine = medicines.find(item => item.id === id);

  document.getElementById("availableStock").textContent =
    medicine
      ? `Available: ${medicine.quantity} units • Batch: ${medicine.batch} • Expiry: ${formatDate(medicine.expiry)}`
      : "No medicine selected";
}

document.getElementById("dispenseMedicine")
  .addEventListener("change", updateAvailableStock);

document.getElementById("dispenseForm")
  .addEventListener("submit", event => {
    event.preventDefault();

    const prescriptionId =
      document.getElementById("prescriptionId").value.trim();

    const medicineId = Number(
      document.getElementById("dispenseMedicine").value
    );

    const quantity = Number(
      document.getElementById("dispenseQty").value
    );

    const medicine = medicines.find(item => item.id === medicineId);

    if (!prescriptionId || !medicine || !Number.isInteger(quantity) || quantity <= 0) {
      showMessage(
        "dispenseMessage",
        "Enter a valid prescription, medicine and quantity.",
        "error"
      );
      return;
    }

    if (daysUntilExpiry(medicine.expiry) < 0) {
      showMessage(
        "dispenseMessage",
        "Expired medicine cannot be dispensed.",
        "error"
      );
      return;
    }

    if (quantity > medicine.quantity) {
      showMessage(
        "dispenseMessage",
        "Insufficient stock for this quantity.",
        "error"
      );
      return;
    }

    // DEMO ONLY:
    // Do not deduct clinical inventory without backend
    // prescription verification, pharmacist authorisation,
    // batch locking and audit logging.
    showMessage(
      "dispenseMessage",
      "Demo validation passed. Actual dispensing requires authorised backend confirmation."
    );
  });

// ========================================
// HEADER SEARCH
// ========================================

document.getElementById("globalSearch")
  .addEventListener("keydown", event => {
    if (event.key === "Enter") {
      event.preventDefault();

      document.getElementById("medicineSearch").value =
        event.target.value;

      filterMedicines();

      document.querySelector(".inventory-card").scrollIntoView({
        behavior: "smooth"
      });
    }
  });

document.addEventListener("keydown", event => {
  if ((event.ctrlKey || event.metaKey) &&
      event.key.toLowerCase() === "k") {
    event.preventDefault();
    document.getElementById("globalSearch").focus();
  }
});

// ========================================
// NOTIFICATION BUTTON
// ========================================

document.getElementById("notificationBtn")
  .addEventListener("click", () => {
    alert("Pharmacy alerts: 3 low stock items and 2 expiring batches (sample data).");
  });

// ========================================
// INITIALIZE PAGE
// ========================================

function initializePage() {
  refreshStatuses();
  populateMedicineSelects();
  updateStatistics();
  filterMedicines();
}

initializePage();
