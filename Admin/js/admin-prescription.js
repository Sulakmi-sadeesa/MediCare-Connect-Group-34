
"use strict";

const prescriptions = [
  {
    id: "RX-2026-00186",
    patient: "Sahan Fernando",
    patientId: "MH-PT-0001",
    doctor: "Dr. Ayesha Fernando",
    department: "Cardiology",
    issued: "2026-12-08",
    time: "09:15 AM",
    status: "Pending",
    allergy: "Penicillin",
    instructions: "Continue as prescribed. Return for review in 4 weeks. Confirm counselling with the patient.",
    medicines: [
      {
        name: "Amlodipine 5 mg",
        form: "Tablet",
        dose: "1 tablet orally",
        frequency: "Once daily",
        duration: "30 days",
        quantity: "30 tablets"
      },
      {
        name: "Atorvastatin 10 mg",
        form: "Tablet",
        dose: "1 tablet orally",
        frequency: "Once daily at night",
        duration: "30 days",
        quantity: "30 tablets"
      }
    ]
  },
  {
    id: "RX-2026-00185",
    patient: "Dilini Perera",
    patientId: "MH-PT-0002",
    doctor: "Dr. Nimesha Perera",
    department: "General Medicine",
    issued: "2026-12-08",
    time: "08:45 AM",
    status: "Dispensed",
    allergy: "None recorded",
    instructions: "Follow the prescribing clinician's instructions.",
    medicines: [
      {
        name: "Paracetamol 500 mg",
        form: "Tablet",
        dose: "As prescribed",
        frequency: "As directed",
        duration: "3 days",
        quantity: "12 tablets"
      }
    ]
  },
  {
    id: "RX-2026-00184",
    patient: "Nuwan Silva",
    patientId: "MH-PT-0003",
    doctor: "Dr. Nimesha Perera",
    department: "General Medicine",
    issued: "2026-12-08",
    time: "08:30 AM",
    status: "Partial",
    allergy: "None recorded",
    instructions: "Outstanding medicine must be supplied by the pharmacy when available.",
    medicines: [
      {
        name: "Metformin 500 mg",
        form: "Tablet",
        dose: "As prescribed",
        frequency: "As directed",
        duration: "30 days",
        quantity: "60 tablets"
      }
    ]
  },
  {
    id: "RX-2026-00183",
    patient: "Amali Jayasinghe",
    patientId: "MH-PT-0004",
    doctor: "Dr. Ayesha Fernando",
    department: "Cardiology",
    issued: "2026-12-07",
    time: "03:30 PM",
    status: "Dispensed",
    allergy: "None recorded",
    instructions: "Continue treatment according to the signed prescription.",
    medicines: [
      {
        name: "Amlodipine 5 mg",
        form: "Tablet",
        dose: "As prescribed",
        frequency: "As directed",
        duration: "30 days",
        quantity: "30 tablets"
      }
    ]
  }
];

const $ = id => document.getElementById(id);

let selectedPrescriptionId = "RX-2026-00186";
let currentPage = 1;
const rowsPerPage = 4;
let toastTimeout = null;

const searchInput = $("prescriptionSearch");
const statusFilter = $("statusFilter");
const dateFilter = $("dateFilter");
const tableBody = $("prescriptionTableBody");
const pagination = $("pagination");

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

  const icon = menuToggle.querySelector("i");

  if (icon) {
    icon.classList.toggle("fa-bars", !shouldOpen);
    icon.classList.toggle("fa-xmark", shouldOpen);
  }
}

menuToggle.addEventListener("click", () => {
  setSidebar(!sidebar.classList.contains("open"));
});

sidebarOverlay.addEventListener("click", () => {
  setSidebar(false);
});

sidebar.querySelectorAll("a").forEach(link => {
  link.addEventListener("click", () => {
    setSidebar(false);
  });
});

window.addEventListener("resize", () => {
  if (!isMobileLayout()) {
    setSidebar(false);
  }
});

document.addEventListener("keydown", event => {
  if (event.key === "Escape") {
    setSidebar(false);
  }

  if (
    (event.ctrlKey || event.metaKey) &&
    event.key.toLowerCase() === "k"
  ) {
    event.preventDefault();

    const target = isMobileLayout()
      ? searchInput
      : $("globalSearch");

    target.focus();
  }
});

function escapeHTML(value) {
  return String(value).replace(/[&<>"']/g, character => ({
    "&": "&amp;",
    "<": "&lt;",
    ">": "&gt;",
    '"': "&quot;",
    "'": "&#39;"
  })[character]);
}

function formatDate(dateString) {
  return new Date(`${dateString}T00:00:00`).toLocaleDateString(
    "en-GB",
    {
      day: "2-digit",
      month: "short",
      year: "numeric"
    }
  );
}

function todayInColombo() {
  const parts = new Intl.DateTimeFormat("en-GB", {
    timeZone: "Asia/Colombo",
    year: "numeric",
    month: "2-digit",
    day: "2-digit"
  }).formatToParts(new Date());

  const get = type => parts.find(part => part.type === type).value;

  return `${get("year")}-${get("month")}-${get("day")}`;
}

function getSelectedPrescription() {
  return prescriptions.find(
    item => item.id === selectedPrescriptionId
  );
}

function showToast(message) {
  const toast = $("toast");

  toast.textContent = message;
  toast.classList.add("show");

  clearTimeout(toastTimeout);

  toastTimeout = setTimeout(() => {
    toast.classList.remove("show");
  }, 3500);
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

function updateStatistics() {
  const today = todayInColombo();

  $("issuedCount").textContent = prescriptions.filter(
    item => item.issued === today
  ).length;

  $("pendingCount").textContent = prescriptions.filter(
    item => item.status === "Pending"
  ).length;

  $("dispensedCount").textContent = prescriptions.filter(
    item => item.status === "Dispensed" && item.issued === today
  ).length;

  $("partialCount").textContent = prescriptions.filter(
    item => item.status === "Partial"
  ).length;
}

function getFilteredPrescriptions() {
  const search = searchInput.value.toLowerCase().trim();
  const status = statusFilter.value;
  const dateRange = dateFilter.value;
  const today = todayInColombo();
  const currentMonth = today.slice(0, 7);

  return prescriptions.filter(item => {
    const searchMatch = [
      item.id,
      item.patient,
      item.patientId,
      item.doctor
    ].some(value => value.toLowerCase().includes(search));

    const statusMatch =
      status === "all" || item.status === status;

    const dateMatch =
      dateRange === "all" ||
      (dateRange === "today" && item.issued === today) ||
      (dateRange === "month" && item.issued.startsWith(currentMonth));

    return searchMatch && statusMatch && dateMatch;
  });
}

function renderPrescriptions() {
  const filtered = getFilteredPrescriptions();

  const totalPages = Math.max(
    1,
    Math.ceil(filtered.length / rowsPerPage)
  );

  currentPage = Math.min(currentPage, totalPages);

  const start = (currentPage - 1) * rowsPerPage;
  const visible = filtered.slice(start, start + rowsPerPage);

  tableBody.innerHTML = "";

  if (visible.length === 0) {
    tableBody.innerHTML = `
      <tr>
        <td colspan="6" style="text-align:center;padding:28px">
          No prescriptions found.
        </td>
      </tr>
    `;
  }

  visible.forEach(item => {
    const row = document.createElement("tr");

    if (item.id === selectedPrescriptionId) {
      row.classList.add("selected-row");
    }

    const secondaryAction =
      item.status === "Dispensed" ? "" : "Dispense";

    row.innerHTML = `
      <td>${escapeHTML(item.id)}</td>
      <td>
        <span class="patient-name">${escapeHTML(item.patient)}</span>
        <span class="patient-id">${escapeHTML(item.patientId)}</span>
      </td>
      <td>${escapeHTML(item.doctor)}</td>
      <td>${formatDate(item.issued)}</td>
      <td>
        <span class="status-text ${item.status.toLowerCase()}">
          ● ${escapeHTML(item.status)}
        </span>
      </td>
      <td class="action-cell">
        <button type="button" class="table-action" data-action="view">
          View
        </button>
        ${secondaryAction ? `
          <span> · </span>
          <button type="button" class="table-action" data-action="dispense">
            ${secondaryAction}
          </button>
        ` : ""}
      </td>
    `;

    row.querySelector('[data-action="view"]').addEventListener(
      "click",
      () => selectPrescription(item.id)
    );

    const dispenseButton = row.querySelector(
      '[data-action="dispense"]'
    );

    if (dispenseButton) {
      dispenseButton.addEventListener("click", () => {
        selectPrescription(item.id);
        showToast(
          "Dispensing must be completed by authorised pharmacy staff."
        );
      });
    }

    tableBody.appendChild(row);
  });

  const first = filtered.length ? start + 1 : 0;
  const last = Math.min(start + rowsPerPage, filtered.length);

  $("tableCount").textContent =
    `Showing ${first}–${last} of ${filtered.length} loaded prescriptions`;

  renderPagination(totalPages);
}

function renderPagination(totalPages) {
  pagination.innerHTML = "";

  function addButton(label, page, active = false, disabled = false) {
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
      renderPrescriptions();
    });

    pagination.appendChild(button);
  }

  addButton("‹", currentPage - 1, false, currentPage === 1);

  for (let page = 1; page <= totalPages; page++) {
    addButton(String(page), page, page === currentPage);
  }

  addButton("›", currentPage + 1, false, currentPage === totalPages);
}

function selectPrescription(id) {
  selectedPrescriptionId = id;

  renderPrescriptions();
  renderSelectedPrescription();

  $("selectedSection").scrollIntoView({
    behavior: "smooth",
    block: "start"
  });
}

function renderSelectedPrescription() {
  const item = getSelectedPrescription();

  if (!item) return;

  $("selectedTitle").textContent =
    `Selected prescription • ${item.id}`;

  $("selectedSubtitle").textContent =
    `Illustrative prescription • Issued ${formatDate(item.issued)}, ${item.time}`;

  $("selectedPatient").textContent =
    `Patient: ${item.patient} • ${item.patientId}`;

  $("selectedDoctor").textContent =
    `Prescriber: ${item.doctor} • ${item.department}`;

  $("allergyTitle").textContent =
    `Allergy on record: ${item.allergy}`;

  $("clinicianInstructions").textContent =
    `Clinician instructions: ${item.instructions}`;

  const status = $("selectedStatus");
  status.className = `status-pill ${item.status.toLowerCase()}`;
  status.textContent = `● ${item.status}`;

  renderMedicines(item.medicines);
}

function renderMedicines(medicines) {
  const medicineTable = $("medicineTableBody");
  medicineTable.innerHTML = "";

  medicines.forEach(medicine => {
    const row = document.createElement("tr");

    row.innerHTML = `
      <td>
        <span class="medicine-name">${escapeHTML(medicine.name)}</span>
        <span class="medicine-form">${escapeHTML(medicine.form)}</span>
      </td>
      <td>${escapeHTML(medicine.dose)}</td>
      <td>${escapeHTML(medicine.frequency)}</td>
      <td>${escapeHTML(medicine.duration)}</td>
      <td>${escapeHTML(medicine.quantity)}</td>
    `;

    medicineTable.appendChild(row);
  });
}

$("exportBtn").addEventListener("click", () => {
  const headers = [
    "Prescription ID",
    "Patient",
    "Patient ID",
    "Doctor",
    "Issued",
    "Status"
  ];

  const rows = getFilteredPrescriptions().map(item => [
    item.id,
    item.patient,
    item.patientId,
    item.doctor,
    item.issued,
    item.status
  ]);

  function csvValue(value) {
    let text = String(value);

    if (/^[\s]*[=+\-@\t\r]/.test(text)) {
      text = "'" + text;
    }

    return `"${text.replace(/"/g, '""')}"`;
  }

  const csv = [headers, ...rows]
    .map(row => row.map(csvValue).join(","))
    .join("\r\n");

  const blob = new Blob(["\uFEFF" + csv], {
    type: "text/csv;charset=utf-8;"
  });

  const url = URL.createObjectURL(blob);
  const link = document.createElement("a");

  link.href = url;
  link.download = "prescription_records.csv";

  document.body.appendChild(link);
  link.click();
  link.remove();

  setTimeout(() => URL.revokeObjectURL(url), 1000);

  showToast("Loaded prescription records exported.");
});

$("printBtn").addEventListener("click", () => {
  window.print();
});

$("originalBtn").addEventListener("click", () => {
  showToast(
    "No signed prescription PDF is attached to this demo record."
  );
});

$("pharmacyBtn").addEventListener("click", () => {
  const item = getSelectedPrescription();

  if (!item) return;

  if (item.status === "Dispensed") {
    showToast("This prescription has already been dispensed.");
    return;
  }

  showToast(
    "Pharmacy handoff requires backend integration and authorised staff access."
  );
});

searchInput.addEventListener("input", () => {
  currentPage = 1;
  renderPrescriptions();
});

statusFilter.addEventListener("change", () => {
  currentPage = 1;
  renderPrescriptions();
});

dateFilter.addEventListener("change", () => {
  currentPage = 1;
  renderPrescriptions();
});

$("globalSearch").addEventListener("keydown", event => {
  if (event.key !== "Enter") return;

  event.preventDefault();

  searchInput.value = event.target.value;
  currentPage = 1;
  renderPrescriptions();

  document.querySelector(".records-card").scrollIntoView({
    behavior: "smooth",
    block: "start"
  });
});

$("notificationBtn").addEventListener("click", () => {
  showToast("No live notifications are connected to this demo page.");
});

function initializePage() {
  setSidebar(false);
  updateCurrentDate();
  updateStatistics();
  renderPrescriptions();
  renderSelectedPrescription();
}

initializePage();
