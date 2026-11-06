
"use strict";

// Sample inventory data
let medicines = [
  {
    id: 1,
    name: "Amlodipine 5 mg",
    type: "Tablet",
    batch: "AM-2608",
    quantity: 42,
    reorder: 50,
    expiry: "2027-08-30"
  },
  {
    id: 2,
    name: "Atorvastatin 10 mg",
    type: "Tablet",
    batch: "AT-2610",
    quantity: 320,
    reorder: 60,
    expiry: "2027-10-31"
  },
  {
    id: 3,
    name: "Paracetamol 500 mg",
    type: "Tablet",
    batch: "PC-2609",
    quantity: 1250,
    reorder: 200,
    expiry: "2027-09-30"
  },
  {
    id: 4,
    name: "Cetirizine 10 mg",
    type: "Tablet",
    batch: "CT-2606",
    quantity: 28,
    reorder: 50,
    expiry: "2027-06-30"
  },
  {
    id: 5,
    name: "ORS sachet",
    type: "20.5 g",
    batch: "OR-2612",
    quantity: 18,
    reorder: 40,
    expiry: "2026-12-28"
  },
  {
    id: 6,
    name: "Vitamin C 500 mg",
    type: "Tablet",
    batch: "VC-2611",
    quantity: 240,
    reorder: 50,
    expiry: "2027-01-31"
  }
];

const $ = id => document.getElementById(id);
const rowsPerPage = 6;

let currentPage = 1;
let filteredMedicines = [];
let selectedStockMedicineId = 1;

// Sidebar
const menuToggle = $("menuToggle");
const sidebar = $("sidebar");
const sidebarOverlay = $("sidebarOverlay");

function isMobileLayout() {
  return window.matchMedia("(max-width: 1050px)").matches;
}

function setSidebar(open) {
  const shouldOpen = Boolean(open && isMobileLayout());

  sidebar.classList.toggle("open", shouldOpen);
  sidebarOverlay.classList.toggle("show", shouldOpen);
  document.body.classList.toggle("sidebar-open", shouldOpen);

  menuToggle.setAttribute("aria-expanded", String(shouldOpen));
  menuToggle.setAttribute(
    "aria-label",
    shouldOpen ? "Close sidebar" : "Open sidebar"
  );
  menuToggle.textContent = shouldOpen ? "×" : "☰";
}

menuToggle.addEventListener("click", () => {
  setSidebar(!sidebar.classList.contains("open"));
});

sidebarOverlay.addEventListener("click", () => {
  setSidebar(false);
});

sidebar.querySelectorAll("a").forEach(link => {
  link.addEventListener("click", () => setSidebar(false));
});

window.addEventListener("resize", () => {
  if (!isMobileLayout()) {
    setSidebar(false);
  }
});

// Dates and status
function todayInColombo() {
  return new Intl.DateTimeFormat("en-CA", {
    timeZone: "Asia/Colombo",
    year: "numeric",
    month: "2-digit",
    day: "2-digit"
  }).format(new Date());
}

function dateValue(dateString) {
  const [year, month, day] = dateString.split("-").map(Number);
  return Date.UTC(year, month - 1, day);
}

function daysUntilExpiry(dateString) {
  return Math.round(
    (dateValue(dateString) - dateValue(todayInColombo())) / 86400000
  );
}

function formatDate(dateString) {
  return new Date(dateString + "T00:00:00").toLocaleDateString("en-GB", {
    day: "2-digit",
    month: "short",
    year: "numeric"
  });
}

function calculateStatus(medicine) {
  const days = daysUntilExpiry(medicine.expiry);

  if (days < 0) return "Expired";
  if (days <= 30) return "Expiring";
  if (medicine.quantity < medicine.reorder) return "Low stock";
  return "Active";
}

function refreshStatuses() {
  medicines.forEach(medicine => {
    medicine.status = calculateStatus(medicine);
  });
}

function showMessage(id, message, type = "success") {
  const element = $(id);
  element.textContent = message;
  element.className = "form-message " + type;
}

function updateCurrentDate() {
  $("currentDate").textContent =
    new Intl.DateTimeFormat("en-GB", {
      timeZone: "Asia/Colombo",
      weekday: "short",
      day: "2-digit",
      month: "short",
      year: "numeric"
    }).format(new Date()) + " • Asia/Colombo";
}

// Statistics
function updateStatistics() {
  const uniqueNames = new Set(medicines.map(item => item.name));
  const lowStock = medicines.filter(
    item => item.quantity < item.reorder && item.status !== "Expired"
  );
  const expiring = medicines.filter(
    item => daysUntilExpiry(item.expiry) >= 0 &&
            daysUntilExpiry(item.expiry) <= 30
  );

  $("medicineCount").textContent = uniqueNames.size;
  $("lowStockCount").textContent = lowStock.length;
  $("expiringCount").textContent = expiring.length;
  $("dispensedCount").textContent = "0";

  $("lowStockAlertTitle").textContent =
    lowStock.length
      ? `Low stock: ${lowStock.map(item => item.name).join(", ")}`
      : "No low stock alerts";

  $("lowStockAlertText").textContent =
    lowStock.length
      ? "Create a replenishment request. Do not substitute medicines without clinician approval."
      : "All loaded non-expired batches are above their reorder thresholds.";

  $("expiryAlertTitle").textContent =
    `${expiring.length} batches approaching expiry`;

  $("expiryAlertText").textContent =
    expiring.length
      ? `Earliest expiry: ${formatDate(
          expiring.slice().sort((a, b) =>
            a.expiry.localeCompare(b.expiry)
          )[0].expiry
        )}. Follow FEFO and check expiry before dispensing.`
      : "No loaded batches expire within the next 30 days.";
}

// Table
function renderTable() {
  const tbody = $("inventoryTableBody");
  tbody.innerHTML = "";

  const totalPages = Math.max(
    1,
    Math.ceil(filteredMedicines.length / rowsPerPage)
  );

  currentPage = Math.min(currentPage, totalPages);

  const start = (currentPage - 1) * rowsPerPage;
  const visible = filteredMedicines.slice(start, start + rowsPerPage);

  if (!visible.length) {
    const row = document.createElement("tr");
    const cell = document.createElement("td");

    cell.colSpan = 7;
    cell.textContent = "No medicine records found.";
    cell.style.textAlign = "center";
    cell.style.padding = "30px";

    row.appendChild(cell);
    tbody.appendChild(row);
  }

  visible.forEach(medicine => {
    const row = document.createElement("tr");

    const nameCell = document.createElement("td");
    const name = document.createElement("span");
    name.className = "medicine-name";
    name.textContent = medicine.name;

    const type = document.createElement("span");
    type.className = "medicine-type";
    type.textContent = medicine.type;

    nameCell.append(name, type);

    const batchCell = document.createElement("td");
    batchCell.textContent = medicine.batch;

    const qtyCell = document.createElement("td");
    qtyCell.textContent = medicine.quantity.toLocaleString();

    const reorderCell = document.createElement("td");
    reorderCell.textContent = medicine.reorder.toLocaleString();

    const expiryCell = document.createElement("td");
    expiryCell.textContent = formatDate(medicine.expiry);

    const statusCell = document.createElement("td");
    const status = document.createElement("span");
    status.className =
      "status " + medicine.status.replace(/\s+/g, "-");
    status.textContent = medicine.status;
    statusCell.appendChild(status);

    const actionCell = document.createElement("td");
    const action = document.createElement("button");
    action.type = "button";
    action.className = "table-action";

    action.textContent =
      medicine.status === "Low stock"
        ? "Stock-in"
        : medicine.status === "Expired" ||
          medicine.status === "Expiring"
          ? "Review batch"
          : "View batch";

    action.addEventListener("click", () => {
      selectMedicine(medicine.id);
    });

    actionCell.appendChild(action);

    row.append(
      nameCell,
      batchCell,
      qtyCell,
      reorderCell,
      expiryCell,
      statusCell,
      actionCell
    );

    tbody.appendChild(row);
  });

  const end = Math.min(
    start + rowsPerPage,
    filteredMedicines.length
  );

  $("tableInfo").textContent =
    filteredMedicines.length
      ? `Showing ${start + 1}–${end} of ${filteredMedicines.length} loaded medicine records`
      : "Showing 0 medicine records";

  renderPagination(totalPages);
}

// Filters
function filterMedicines() {
  const search = $("medicineSearch").value.toLowerCase().trim();
  const stockStatus = $("stockFilter").value;
  const expiryFilter = $("expiryFilter").value;

  filteredMedicines = medicines.filter(medicine => {
    const searchMatch = [
      medicine.name,
      medicine.type,
      medicine.batch
    ].some(value => value.toLowerCase().includes(search));

    const statusMatch =
      stockStatus === "all" || medicine.status === stockStatus;

    const days = daysUntilExpiry(medicine.expiry);
    let expiryMatch = true;

    if (expiryFilter === "30") {
      expiryMatch = days >= 0 && days <= 30;
    } else if (expiryFilter === "90") {
      expiryMatch = days >= 0 && days <= 90;
    } else if (expiryFilter === "expired") {
      expiryMatch = days < 0;
    }

    return searchMatch && statusMatch && expiryMatch;
  });

  currentPage = 1;
  renderTable();
}

$("medicineSearch").addEventListener("input", filterMedicines);
$("stockFilter").addEventListener("change", filterMedicines);
$("expiryFilter").addEventListener("change", filterMedicines);

// Pagination
function renderPagination(totalPages) {
  const container = $("pagination");
  container.innerHTML = "";

  function addButton(label, page, disabled = false, active = false) {
    const button = document.createElement("button");
    button.type = "button";
    button.textContent = label;
    button.disabled = disabled;

    if (active) {
      button.classList.add("active");
      button.setAttribute("aria-current", "page");
    }

    button.addEventListener("click", () => {
      currentPage = page;
      renderTable();
    });

    container.appendChild(button);
  }

  addButton("‹", currentPage - 1, currentPage === 1);

  for (let page = 1; page <= totalPages; page++) {
    addButton(String(page), page, false, page === currentPage);
  }

  addButton("›", currentPage + 1, currentPage === totalPages);
}

// Medicine dropdowns
function populateMedicineSelects() {
  const stockSelect = $("stockMedicine");
  const dispenseSelect = $("dispenseMedicine");

  const previousStock = stockSelect.value;
  const previousDispense = dispenseSelect.value;

  stockSelect.innerHTML = "";
  dispenseSelect.innerHTML = "";

  const uniqueMedicines = new Map();

  medicines.forEach(medicine => {
    if (!uniqueMedicines.has(medicine.name)) {
      uniqueMedicines.set(medicine.name, medicine);
    }
  });

  uniqueMedicines.forEach(medicine => {
    const option = document.createElement("option");
    option.value = medicine.id;
    option.textContent = medicine.name;
    stockSelect.appendChild(option);
  });

  medicines.forEach(medicine => {
    const option = document.createElement("option");
    option.value = medicine.id;
    option.textContent =
      `${medicine.name} • ${medicine.batch}`;
    dispenseSelect.appendChild(option);
  });

  if ([...stockSelect.options].some(o => o.value === previousStock)) {
    stockSelect.value = previousStock;
  }

  if ([...dispenseSelect.options].some(o => o.value === previousDispense)) {
    dispenseSelect.value = previousDispense;
  }

  selectedStockMedicineId = Number(stockSelect.value);
  updateAvailableStock();
}

// Inventory actions
function selectMedicine(id) {
  const medicine = medicines.find(item => item.id === id);
  if (!medicine) return;

  const baseMedicine = medicines.find(
    item => item.name === medicine.name
  );

  selectedStockMedicineId = baseMedicine.id;
  $("stockMedicine").value = String(baseMedicine.id);
  $("batchNumber").value = medicine.batch;
  $("expiryDate").value = medicine.expiry;

  $("stockFormCard").scrollIntoView({
    behavior: "smooth",
    block: "center"
  });

  $("stockQuantity").focus();
}

$("stockMedicine").addEventListener("change", () => {
  const medicine = medicines.find(
    item => item.id === Number($("stockMedicine").value)
  );

  if (!medicine) return;

  selectedStockMedicineId = medicine.id;
  $("batchNumber").value = medicine.batch;
  $("expiryDate").value = medicine.expiry;
});

$("topStockBtn").addEventListener("click", () => {
  $("stockFormCard").scrollIntoView({
    behavior: "smooth",
    block: "center"
  });
  $("stockQuantity").focus();
});

// Stock-in form
$("stockForm").addEventListener("submit", event => {
  event.preventDefault();

  const medicine = medicines.find(
    item => item.id === Number($("stockMedicine").value)
  );

  const batch = $("batchNumber").value.trim();
  const quantity = Number($("stockQuantity").value);
  const expiry = $("expiryDate").value;
  const supplier = $("supplier").value;
  const unitCost = Number($("unitCost").value || 0);

  if (
    !medicine ||
    !batch ||
    !expiry ||
    !supplier ||
    !Number.isInteger(quantity) ||
    quantity <= 0 ||
    !Number.isFinite(unitCost) ||
    unitCost < 0
  ) {
    showMessage(
      "stockMessage",
      "Please complete all required stock fields correctly.",
      "error"
    );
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
      id: Math.max(0, ...medicines.map(item => item.id)) + 1,
      name: medicine.name,
      type: medicine.type,
      batch,
      quantity,
      reorder: medicine.reorder,
      expiry,
      supplier,
      unitCost
    });
  }

  refreshStatuses();
  populateMedicineSelects();
  updateStatistics();
  filterMedicines();

  showMessage(
    "stockMessage",
    `${quantity} units of ${medicine.name} added to the frontend demo. Changes are not saved to the database.`
  );
});

// Dispensing modal
const dispenseModal = $("dispenseModal");

function openDispensingModal() {
  dispenseModal.classList.add("show");
  dispenseModal.setAttribute("aria-hidden", "false");
  updateAvailableStock();
  $("prescriptionId").focus();
}

function closeDispensingModal() {
  dispenseModal.classList.remove("show");
  dispenseModal.setAttribute("aria-hidden", "true");
}

$("dispenseTopBtn").addEventListener("click", openDispensingModal);
$("openDispensing").addEventListener("click", openDispensingModal);
$("closeModal").addEventListener("click", closeDispensingModal);
$("cancelDispense").addEventListener("click", closeDispensingModal);

dispenseModal.addEventListener("click", event => {
  if (event.target === dispenseModal) {
    closeDispensingModal();
  }
});

document.addEventListener("keydown", event => {
  if (event.key === "Escape") {
    closeDispensingModal();
    setSidebar(false);
  }
});

// Dispensing validation
function updateAvailableStock() {
  const medicine = medicines.find(
    item => item.id === Number($("dispenseMedicine").value)
  );

  $("availableStock").textContent = medicine
    ? `Available: ${medicine.quantity} units • Batch: ${medicine.batch} • Expiry: ${formatDate(medicine.expiry)} • ${medicine.status}`
    : "No medicine selected";
}

$("dispenseMedicine").addEventListener(
  "change",
  updateAvailableStock
);

$("dispenseForm").addEventListener("submit", event => {
  event.preventDefault();

  const prescriptionId = $("prescriptionId").value.trim();
  const quantity = Number($("dispenseQty").value);
  const medicine = medicines.find(
    item => item.id === Number($("dispenseMedicine").value)
  );

  if (
    !prescriptionId ||
    !medicine ||
    !Number.isInteger(quantity) ||
    quantity <= 0
  ) {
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

  // No clinical inventory deduction without backend authorization.
  showMessage(
    "dispenseMessage",
    "Demo validation passed. Actual dispensing requires prescription verification, authorized staff approval, batch checks and backend audit logging."
  );
});

// Header search
$("globalSearch").addEventListener("keydown", event => {
  if (event.key !== "Enter") return;

  event.preventDefault();
  $("medicineSearch").value = event.target.value;
  filterMedicines();

  document.querySelector(".inventory-card").scrollIntoView({
    behavior: "smooth"
  });
});

document.addEventListener("keydown", event => {
  if (
    (event.ctrlKey || event.metaKey) &&
    event.key.toLowerCase() === "k"
  ) {
    event.preventDefault();

    const target = isMobileLayout()
      ? $("medicineSearch")
      : $("globalSearch");

    target.focus();
  }
});

// Notification button
$("notificationBtn").addEventListener("click", () => {
  const lowStock = medicines.filter(
    item => item.quantity < item.reorder &&
            item.status !== "Expired"
  ).length;

  const expiring = medicines.filter(
    item => daysUntilExpiry(item.expiry) >= 0 &&
            daysUntilExpiry(item.expiry) <= 30
  ).length;

  alert(
    `Demo pharmacy alerts:\n${lowStock} low stock batches\n${expiring} batches expiring within 30 days`
  );
});

// Initialize
function initializePage() {
  setSidebar(false);
  updateCurrentDate();
  refreshStatuses();
  populateMedicineSelects();
  updateStatistics();
  filterMedicines();
}

initializePage();
