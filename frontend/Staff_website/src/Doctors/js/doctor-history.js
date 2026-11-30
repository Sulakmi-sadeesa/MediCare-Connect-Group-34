
// MediCare Connect Medical History
// Frontend demonstration

const sidebar = document.getElementById("sidebar");
const overlay = document.getElementById("sidebarOverlay");
const menuToggle = document.getElementById("menuToggle");
const closeSidebarBtn = document.getElementById("closeSidebar");

const mobileView = window.matchMedia("(max-width: 1050px)");

let previousFocus = null;

// Open sidebar
function openSidebar() {
  if (!mobileView.matches) return;

  previousFocus = document.activeElement;

  sidebar.classList.add("open");
  overlay.classList.add("show");
  document.body.classList.add("sidebar-open");

  menuToggle.setAttribute("aria-expanded", "true");
  menuToggle.setAttribute("aria-label", "Close sidebar");

  closeSidebarBtn.focus();
}

// Close sidebar
function closeSidebar(restoreFocus = true) {
  const wasOpen = sidebar.classList.contains("open");

  sidebar.classList.remove("open");
  overlay.classList.remove("show");
  document.body.classList.remove("sidebar-open");

  menuToggle.setAttribute("aria-expanded", "false");
  menuToggle.setAttribute("aria-label", "Open sidebar");

  if (wasOpen && restoreFocus && mobileView.matches) {
    if (previousFocus) {
      previousFocus.focus();
    }
  }
}

// Toggle sidebar
menuToggle.addEventListener("click", () => {
  if (sidebar.classList.contains("open")) {
    closeSidebar();
  } else {
    openSidebar();
  }
});

// Close button
closeSidebarBtn.addEventListener("click", () => {
  closeSidebar();
});

// Overlay click
overlay.addEventListener("click", () => {
  closeSidebar();
});

// Keyboard support
document.addEventListener("keydown", event => {
  if (!sidebar.classList.contains("open")) return;

  if (event.key === "Escape") {
    closeSidebar();
    return;
  }

  if (event.key !== "Tab") return;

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

// Reset sidebar on desktop
mobileView.addEventListener("change", () => {
  if (!mobileView.matches) {
    closeSidebar(false);
  }
});

// Close after navigation
sidebar.querySelectorAll("a").forEach(link => {
  link.addEventListener("click", () => {
    closeSidebar(false);
  });
});

// Clock
function updateClock() {
  const formatted = new Intl.DateTimeFormat("en-GB", {
    timeZone: "Asia/Colombo",
    weekday: "short",
    day: "2-digit",
    month: "short",
    year: "numeric",
    hour: "2-digit",
    minute: "2-digit",
    hour12: false
  }).format(new Date());

  document.getElementById("currentDate").textContent =
    formatted + " • Asia/Colombo";
}

updateClock();
setInterval(updateClock, 60000);

// Sample timeline records
const records = [];

let activeType = "all";
let selectedRecordId = 3;

// Render timeline
function renderRecords() {
  const query = document.getElementById("historySearch")
    .value.trim().toLowerCase();

  const selectedDate =
    document.getElementById("dateFilter").value;

  const selectedClinician =
    document.getElementById("clinicianFilter").value;

  const filtered = records.filter(record => {
    const text = [
      record.title,
      record.detail,
      record.doctor,
      record.note
    ].join(" ").toLowerCase();

    const matchesText = text.includes(query);

    const matchesType =
      activeType === "all" || record.type === activeType;

    const matchesDate =
      selectedDate === "all" || record.date === selectedDate;

    const matchesClinician =
      selectedClinician === "all" ||
      record.clinician === selectedClinician ||
      record.clinician === "all";

    return (
      matchesText &&
      matchesType &&
      matchesDate &&
      matchesClinician
    );
  });

  const container = document.getElementById("timelineList");
  container.innerHTML = "";

  filtered.forEach(record => {
    const button = document.createElement("button");
    button.type = "button";
    button.className = "timeline-item";

    if (record.id === selectedRecordId) {
      button.classList.add("selected");
    }

    const title = document.createElement("strong");
    title.textContent = record.title;

    const detail = document.createElement("p");
    detail.textContent = record.detail;

    const note = document.createElement("span");
    note.textContent = record.note;

    button.append(title, detail, note);

    button.addEventListener("click", () => {
      selectRecord(record);
    });

    container.appendChild(button);
  });

  document.getElementById("recordCount").textContent =
    filtered.length;

  document.getElementById("emptyMessage").hidden =
    filtered.length !== 0;
}

// Select record
function selectRecord(record) {
  selectedRecordId = record.id;
  renderRecords();

  if (record.action === "consultation") {
    window.location.href =
      "patient_consultation.html?patient=" +
      encodeURIComponent(record.patientId || "");
    return;
  }

  if (record.id === 3) {
    document.getElementById("visitTitle").textContent =
      record.title || "Selected visit";

    document.getElementById("visitSubtitle").textContent =
      record.id || "Visit details available";

    showToast("Signed visit selected.");
    return;
  }

  if (record.action === "report") {
    showToast(
      "Report selected. Original PDF requires backend integration."
    );
    return;
  }

  if (record.action === "allergy") {
    showToast(
      "Allergy history selected. Confirm the reaction with the patient."
    );
    return;
  }

  showToast(
    "Historical record selected. Full note requires backend integration."
  );
}

// Filter tabs
document.querySelectorAll(".filter-tab").forEach(button => {
  button.addEventListener("click", () => {
    document.querySelectorAll(".filter-tab").forEach(item => {
      item.classList.remove("active");
    });

    button.classList.add("active");
    activeType = button.dataset.type;

    document.getElementById("recordType").value = activeType;

    renderRecords();
  });
});

// Filter inputs
document.getElementById("historySearch")
  .addEventListener("input", renderRecords);

document.getElementById("dateFilter")
  .addEventListener("change", renderRecords);

document.getElementById("clinicianFilter")
  .addEventListener("change", renderRecords);

document.getElementById("recordType")
  .addEventListener("change", event => {
    activeType = event.target.value;

    document.querySelectorAll(".filter-tab").forEach(button => {
      button.classList.toggle(
        "active",
        button.dataset.type === activeType
      );
    });

    renderRecords();
  });

// Report links
document.querySelectorAll(".report-link").forEach(link => {
  link.addEventListener("click", event => {
    event.preventDefault();

    showToast(
      `Report ${link.dataset.report}: Connect the backend to open the original PDF.`
    );
  });
});

// Signed original
document.getElementById("viewOriginal")
  .addEventListener("click", () => {
    showToast(
      "Signed original requires authenticated backend document access."
    );
  });

// Global patient search
document.getElementById("globalSearch")
  .addEventListener("keydown", event => {
    if (event.key !== "Enter") return;

    const query = event.target.value.trim();

    if (!query) {
      showToast("Please enter a patient name or ID.");
      return;
    }

    window.location.href =
      "patient_search.html?q=" + encodeURIComponent(query);
  });

// Notifications
document.getElementById("notificationBtn")
  .addEventListener("click", () => {
    showToast("No live notifications connected.");
  });

// Toast
let toastTimeout;

function showToast(message) {
  const toast = document.getElementById("toast");

  clearTimeout(toastTimeout);

  toast.textContent = message;
  toast.classList.add("show");

  toastTimeout = setTimeout(() => {
    toast.classList.remove("show");
  }, 3500);
}

// Initial load
renderRecords();

const params = new URLSearchParams(window.location.search);
const patientId = params.get("id");

if (!patientId) showToast("Select a patient to view medical history.");

console.log("Medical History loaded:", patientId);
