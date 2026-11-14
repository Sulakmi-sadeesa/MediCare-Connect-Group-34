
// MediCare Connect Prescription History
// Frontend demonstration with sample records

const sidebar = document.getElementById("sidebar");
const overlay = document.getElementById("overlay");
const menuToggle = document.getElementById("menuToggle");
const closeSidebarButton = document.getElementById("closeSidebar");

const mobileView = window.matchMedia("(max-width: 1050px)");

let previousFocus = null;

// Sidebar navigation
function openSidebar() {
  if (!mobileView.matches) return;

  previousFocus = document.activeElement;

  sidebar.classList.add("open");
  overlay.classList.add("show");
  document.body.classList.add("sidebar-open");

  menuToggle.setAttribute("aria-expanded", "true");
  menuToggle.setAttribute("aria-label", "Close sidebar");

  closeSidebarButton.focus();
}

function closeSidebar(restoreFocus = true) {
  const wasOpen = sidebar.classList.contains("open");

  sidebar.classList.remove("open");
  overlay.classList.remove("show");
  document.body.classList.remove("sidebar-open");

  menuToggle.setAttribute("aria-expanded", "false");
  menuToggle.setAttribute("aria-label", "Open sidebar");

  if (wasOpen && restoreFocus && mobileView.matches) {
    if (previousFocus && previousFocus.isConnected) {
      previousFocus.focus();
    } else {
      menuToggle.focus();
    }
  }
}

menuToggle.addEventListener("click", () => {
  if (sidebar.classList.contains("open")) {
    closeSidebar();
  } else {
    openSidebar();
  }
});

closeSidebarButton.addEventListener("click", () => {
  closeSidebar();
});

overlay.addEventListener("click", () => {
  closeSidebar();
});

document.addEventListener("keydown", event => {
  if (event.key === "Escape") {
    if (document.getElementById("modalBackdrop").classList.contains("show")) {
      closeModal();
    } else {
      closeSidebar();
    }
    return;
  }

  if (
    event.key !== "Tab" ||
    !sidebar.classList.contains("open")
  ) {
    return;
  }

  const focusable = [
    ...sidebar.querySelectorAll(
      'a[href], button:not([disabled]), [tabindex]:not([tabindex="-1"])'
    )
  ].filter(element => element.getClientRects().length > 0);

  if (!focusable.length) return;

  const first = focusable[0];
  const last = focusable[focusable.length - 1];

  if (event.shiftKey && document.activeElement === first) {
    event.preventDefault();
    last.focus();
  } else if (
    !event.shiftKey &&
    document.activeElement === last
  ) {
    event.preventDefault();
    first.focus();
  }
});

mobileView.addEventListener("change", () => {
  if (!mobileView.matches) {
    closeSidebar(false);
  }
});

sidebar.querySelectorAll("a").forEach(link => {
  link.addEventListener("click", () => {
    closeSidebar(false);
  });
});

// Current Colombo clock
function updateClock() {
  document.getElementById("clock").textContent =
    new Intl.DateTimeFormat("en-GB", {
      timeZone: "Asia/Colombo",
      weekday: "short",
      day: "2-digit",
      month: "short",
      year: "numeric",
      hour: "2-digit",
      minute: "2-digit"
    }).format(new Date()) + " • Asia/Colombo";
}

updateClock();
setInterval(updateClock, 60000);

// Sample prescription records
const prescriptions = [
  {
    id: "RX-2026-00186",
    date: "08 Dec 2026",
    month: "dec",
    prescriber: "Dr. Ayesha Fernando",
    department: "Cardiology",
    encounter: "CON-2026-00186",
    medicines: [
      {
        name: "Amlodipine 5 mg",
        form: "Tablet",
        dose: "1 tablet",
        route: "Oral",
        frequency: "Once daily",
        duration: "30 days",
        quantity: "30 tablets"
      },
      {
        name: "Atorvastatin 10 mg",
        form: "Tablet",
        dose: "1 tablet",
        route: "Oral",
        frequency: "Once daily at night",
        duration: "30 days",
        quantity: "30 tablets"
      }
    ],
    issueState: "Draft",
    issueTime: "Not signed",
    dispensing: "Not issued",
    dispenseTime: "",
    instructions: "Illustrative draft only. Clinician review required."
  },
  {
    id: "RX-2026-00142",
    date: "06 Nov 2026",
    month: "nov",
    prescriber: "Dr. Nimesha Perera",
    department: "General Medicine",
    encounter: "CON-2026-00142",
    medicines: [
      {
        name: "Amlodipine 5 mg",
        form: "Tablet",
        dose: "1 tablet",
        route: "Oral",
        frequency: "Once daily",
        duration: "30 days",
        quantity: "30 tablets"
      }
    ],
    issueState: "Signed",
    issueTime: "10:32",
    dispensing: "Dispensed",
    dispenseTime: "11:05",
    instructions:
      "Continue the recorded regimen and return for clinical review. This is an illustrative historical entry, not current patient advice."
  },
  {
    id: "RX-2026-00098",
    date: "06 Sep 2026",
    month: "sep",
    prescriber: "Dr. Ayesha Fernando",
    department: "Cardiology",
    encounter: "CON-2026-00098",
    medicines: [
      {
        name: "Amlodipine 5 mg",
        form: "Tablet",
        dose: "1 tablet",
        route: "Oral",
        frequency: "Once daily",
        duration: "30 days",
        quantity: "30 tablets"
      }
    ],
    issueState: "Signed",
    issueTime: "16:35",
    dispensing: "Dispensed",
    dispenseTime: "17:00",
    instructions: "Historical treatment record for clinical review."
  },
  {
    id: "RX-2026-00074",
    date: "09 Aug 2026",
    month: "aug",
    prescriber: "Dr. Nimesha Perera",
    department: "General Medicine",
    encounter: "CON-2026-00074",
    medicines: [
      {
        name: "Amlodipine 5 mg",
        form: "Tablet",
        dose: "1 tablet",
        route: "Oral",
        frequency: "Once daily",
        duration: "30 days",
        quantity: "30 tablets"
      }
    ],
    issueState: "Signed",
    issueTime: "11:10",
    dispensing: "Dispensed",
    dispenseTime: "11:42",
    instructions: "Historical medicine record."
  }
];

let selectedId = "RX-2026-00142";
let currentPage = 1;
const pageSize = 4;

// Filter prescriptions
function getFilteredRecords() {
  const search = document.getElementById("searchPrescription")
    .value.toLowerCase().trim();

  const date = document.getElementById("dateFilter").value;
  const issue = document.getElementById("issueFilter").value;
  const dispense = document.getElementById("dispenseFilter").value;

  return prescriptions.filter(rx => {
    const medicineNames = rx.medicines
      .map(med => med.name)
      .join(" ")
      .toLowerCase();

    const matchesSearch =
      rx.id.toLowerCase().includes(search) ||
      medicineNames.includes(search) ||
      rx.prescriber.toLowerCase().includes(search);

    const matchesDate = date === "all" || rx.month === date;
    const matchesIssue = issue === "all" || rx.issueState === issue;
    const matchesDispense =
      dispense === "all" || rx.dispensing === dispense;

    return matchesSearch &&
      matchesDate &&
      matchesIssue &&
      matchesDispense;
  });
}

// Render prescription table
function renderTable() {
  const filtered = getFilteredRecords();
  const tbody = document.getElementById("prescriptionTable");

  const totalPages = Math.max(
    1,
    Math.ceil(filtered.length / pageSize)
  );

  if (currentPage > totalPages) currentPage = totalPages;

  const start = (currentPage - 1) * pageSize;
  const visible = filtered.slice(start, start + pageSize);

  tbody.innerHTML = visible.map(rx => `
    <tr class="${rx.id === selectedId ? "selectedrow" : ""}">
      <td>
        ${rx.id}
        <small>${rx.date}</small>
      </td>

      <td>
        ${rx.prescriber}
        <small>${rx.department}</small>
      </td>

      <td>
        ${rx.medicines.map(m => m.name).join("<br>")}
        ${rx.medicines.length === 1
          ? "<small>1 medicine</small>"
          : ""}
      </td>

      <td>
        <span class="status ${rx.issueState.toLowerCase()}">
          ● ${rx.issueState}
        </span>
        <small>${rx.issueState === "Signed"
          ? "Issued " + rx.issueTime
          : "Not signed"}</small>
      </td>

      <td>
        <span class="${rx.dispensing === "Dispensed"
          ? "status dispensed" : ""}">
          ${rx.dispensing}
        </span>
        <small>${rx.dispensing === "Dispensed"
          ? rx.date.slice(0, 6) + " • " + rx.dispenseTime
          : ""}</small>
      </td>

      <td>
        <button
          type="button"
          data-id="${rx.id}"
          class="viewPrescription"
        >
          ${rx.issueState === "Draft"
            ? "Open draft"
            : "View / Print"}
        </button>
      </td>
    </tr>
  `).join("");

  if (!visible.length) {
    tbody.innerHTML = `
      <tr>
        <td colspan="6">
          No matching prescription records found.
        </td>
      </tr>
    `;
  }

  document.getElementById("recordCount").textContent =
    `Showing ${visible.length} of ${filtered.length} records`;

  document.getElementById("pageNumber").textContent = currentPage;

  document.getElementById("previousPage").disabled =
    currentPage === 1;

  document.getElementById("nextPage").disabled =
    currentPage === totalPages;
}

// Select prescription
document.getElementById("prescriptionTable")
  .addEventListener("click", event => {
    const button = event.target.closest(".viewPrescription");
    if (!button) return;

    const id = button.dataset.id;
    const rx = prescriptions.find(item => item.id === id);

    if (!rx) return;

    if (rx.issueState === "Draft") {
      window.location.href = "create_prescription.html";
      return;
    }

    selectedId = id;
    renderTable();
    renderSelectedPrescription();

    document.getElementById("selectedPrescriptionSection")
      .scrollIntoView({
        behavior: "smooth",
        block: "start"
      });
  });

// Selected prescription details
function renderSelectedPrescription() {
  const rx = prescriptions.find(item => item.id === selectedId);
  if (!rx) return;

  document.getElementById("selectedTitle").textContent =
    "Selected signed prescription • " + rx.id;

  document.getElementById("selectedSubtitle").textContent =
    `Historical original • Issued ${rx.date}, ${rx.issueTime} • Read only`;

  document.getElementById("selectedBadge").textContent =
    "● Signed & " + rx.dispensing.toLowerCase();

  document.getElementById("selectedPrescriber").textContent =
    `${rx.prescriber} • ${rx.department}`;

  document.getElementById("selectedEncounter").textContent =
    `Wadduwa Clinic • ${rx.encounter}`;

  document.getElementById("selectedMedicines").innerHTML =
    rx.medicines.map(med => `
      <tr>
        <td>${med.name}<small>${med.form}</small></td>
        <td>${med.dose}<small>${med.route}</small></td>
        <td>${med.frequency}</td>
        <td>${med.duration}</td>
        <td><span class="blue">${med.quantity}</span></td>
      </tr>
    `).join("");

  document.getElementById("selectedInstructions").textContent =
    "Original clinician instructions: " + rx.instructions;

  document.getElementById("issueRecord").textContent =
    `Issued by ${rx.prescriber} • ${rx.date} • ${rx.issueTime}`;

  document.getElementById("issueDetail").textContent =
    "Signed original retained • Version 1";

  document.getElementById("dispenseRecord").textContent =
    `${rx.medicines[0].quantity} recorded as dispensed • ${rx.date} • ${rx.dispenseTime} • Pharmacy desk`;

  document.getElementById("dispenseDetail").textContent =
    "Dispensing complete • No outstanding quantity";
}

// Filter events
[
  "searchPrescription",
  "dateFilter",
  "issueFilter",
  "dispenseFilter"
].forEach(id => {
  document.getElementById(id).addEventListener("input", () => {
    currentPage = 1;
    renderTable();
  });
});

// Pagination
document.getElementById("previousPage")
  .addEventListener("click", () => {
    if (currentPage > 1) {
      currentPage--;
      renderTable();
    }
  });

document.getElementById("nextPage")
  .addEventListener("click", () => {
    const totalPages = Math.ceil(
      getFilteredRecords().length / pageSize
    );

    if (currentPage < totalPages) {
      currentPage++;
      renderTable();
    }
  });

// Modal
let modalPreviousFocus = null;

function showModal(title, message) {
  modalPreviousFocus = document.activeElement;

  document.getElementById("modalTitle").textContent = title;
  document.getElementById("modalMessage").textContent = message;

  const backdrop = document.getElementById("modalBackdrop");
  backdrop.classList.add("show");
  backdrop.setAttribute("aria-hidden", "false");

  document.getElementById("closeModal").focus();
}

function closeModal() {
  const backdrop = document.getElementById("modalBackdrop");
  const wasOpen = backdrop.classList.contains("show");

  backdrop.classList.remove("show");
  backdrop.setAttribute("aria-hidden", "true");

  if (wasOpen && modalPreviousFocus && modalPreviousFocus.isConnected) {
    modalPreviousFocus.focus();
  }
}

document.getElementById("closeModal")
  .addEventListener("click", closeModal);

document.getElementById("modalBackdrop")
  .addEventListener("click", event => {
    if (event.target.id === "modalBackdrop") {
      closeModal();
    }
  });

// Keep keyboard focus inside the modal
document.addEventListener("keydown", event => {
  const backdrop = document.getElementById("modalBackdrop");

  if (!backdrop.classList.contains("show")) return;
  if (event.key !== "Tab") return;

  const closeButton = document.getElementById("closeModal");

  event.preventDefault();
  closeButton.focus();
});

// View signed original
document.getElementById("viewOriginal")
  .addEventListener("click", () => {
    showModal(
      "Signed original",
      "This is an illustrative prescription record. A verified, read-only signed original must be retrieved from the clinical backend. No original document is attached to this demo."
    );
  });

// Print selected prescription
document.getElementById("printPrescription")
  .addEventListener("click", () => {
    document.body.classList.add("print-selected");
    window.print();
  });

window.addEventListener("afterprint", () => {
  document.body.classList.remove("print-selected");
});

// Amendment
document.getElementById("createAmendment")
  .addEventListener("click", () => {
    showModal(
      "Attributed amendment",
      "An amendment must preserve the signed original and record the reason, clinician identity and timestamp. This action requires a secure backend and is not enabled in the demo."
    );
  });

// Use as new draft
document.getElementById("useAsDraft")
  .addEventListener("click", () => {
    showModal(
      "Create new draft",
      "A new prescription must undergo an independent clinical review. This demo does not automatically copy or issue historical medicines. Open Create Prescription to prepare a new draft."
    );
  });

// Global search
document.getElementById("globalSearch")
  .addEventListener("keydown", event => {
    if (event.key !== "Enter") return;

    const query = event.target.value.trim();

    if (!query) return;

    window.location.href =
      "patient_search.html?q=" + encodeURIComponent(query);
  });

// Initial display
renderTable();
renderSelectedPrescription();

console.log("MediCare Connect Prescription History loaded.");
