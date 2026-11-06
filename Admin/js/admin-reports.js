
"use strict";

// Frontend demonstration records
const reports = [
  {
    id: "REP-2026-00318",
    name: "Full Blood Count",
    category: "Laboratory",
    patient: "Sahan Fernando",
    patientId: "MH-PT-0001",
    doctor: "Dr. Nimesha Perera",
    date: "2026-12-08",
    status: "Ready",
    fileName: "FBC_Sahan_08122026.pdf",
    fileSize: "1.2 MB",
    uploadedBy: "Dilan Jayasinghe",
    uploadedAt: "09:10 AM",
    reviewedBy: "Dr. Nimesha Perera",
    reviewedAt: "09:25 AM",
    fileUrl: null
  },
  {
    id: "REP-2026-00317",
    name: "Lipid Profile",
    category: "Laboratory",
    patient: "Dilini Perera",
    patientId: "MH-PT-0002",
    doctor: "Dr. Ayesha Fernando",
    date: "2026-12-08",
    status: "Review",
    fileName: "Lipid_Dilini.pdf",
    fileSize: "1.4 MB",
    uploadedBy: "Dilan Jayasinghe",
    uploadedAt: "08:45 AM",
    reviewedBy: null,
    reviewedAt: null,
    fileUrl: null
  },
  {
    id: "REP-2026-00316",
    name: "ECG Report",
    category: "Cardiology",
    patient: "Nuwan Silva",
    patientId: "MH-PT-0003",
    doctor: "Dr. Ayesha Fernando",
    date: "2026-12-07",
    status: "Released",
    fileName: "ECG_Nuwan.pdf",
    fileSize: "1.8 MB",
    uploadedBy: "Dilan Jayasinghe",
    uploadedAt: "10:20 AM",
    reviewedBy: "Dr. Ayesha Fernando",
    reviewedAt: "11:00 AM",
    fileUrl: null
  },
  {
    id: "REP-2026-00315",
    name: "Blood Glucose",
    category: "Laboratory",
    patient: "Amali Jayasinghe",
    patientId: "MH-PT-0004",
    doctor: "Dr. Nimesha Perera",
    date: "2026-12-07",
    status: "Released",
    fileName: "Glucose_Amali.pdf",
    fileSize: "0.8 MB",
    uploadedBy: "Dilan Jayasinghe",
    uploadedAt: "09:30 AM",
    reviewedBy: "Dr. Nimesha Perera",
    reviewedAt: "10:15 AM",
    fileUrl: null
  },
  {
    id: "REP-2026-00314",
    name: "Chest X-ray",
    category: "X-ray & scans",
    patient: "Kumari Wijesinghe",
    patientId: "MH-PT-0006",
    doctor: "Dr. Chamara Silva",
    date: "2026-12-06",
    status: "Review",
    fileName: "Chest_Xray_Kumari.jpg",
    fileSize: "2.5 MB",
    uploadedBy: "Dilan Jayasinghe",
    uploadedAt: "11:00 AM",
    reviewedBy: null,
    reviewedAt: null,
    fileUrl: null
  },
  {
    id: "REP-2026-00313",
    name: "Dental X-ray",
    category: "Dental",
    patient: "Sahan Fernando",
    patientId: "MH-PT-0001",
    doctor: "Dr. Chamara Silva",
    date: "2026-12-05",
    status: "Ready",
    fileName: "Dental_Sahan.pdf",
    fileSize: "1.5 MB",
    uploadedBy: "Dilan Jayasinghe",
    uploadedAt: "02:10 PM",
    reviewedBy: "Dr. Chamara Silva",
    reviewedAt: "02:45 PM",
    fileUrl: null
  }
];

const $ = id => document.getElementById(id);

let activeCategory = "All reports";
let selectedReportId = "REP-2026-00318";
let currentPage = 1;
let uploadedFile = null;
let toastTimeout = null;

const rowsPerPage = 5;
const reportSearch = $("reportSearch");
const statusFilter = $("statusFilter");
const dateFilter = $("dateFilter");
const tableBody = $("reportTableBody");
const pagination = $("pagination");
const reportFileInput = $("reportFile");
const dropzone = $("dropzone");

// Responsive sidebar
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
      ? reportSearch
      : $("globalSearch");

    target.focus();
  }
});

// Utilities
function escapeHTML(value) {
  return String(value).replace(/[&<>"']/g, character => ({
    "&": "&amp;",
    "<": "&lt;",
    ">": "&gt;",
    '"': "&quot;",
    "'": "&#39;"
  })[character]);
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

function formatFileSize(bytes) {
  return `${(bytes / (1024 * 1024)).toFixed(2)} MB`;
}

function getSelectedReport() {
  return reports.find(report => report.id === selectedReportId);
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

  $("reportDate").value = todayInColombo();
}

// Report filtering
function getFilteredReports() {
  const search = reportSearch.value.toLowerCase().trim();
  const status = statusFilter.value;
  const dateRange = dateFilter.value;
  const today = todayInColombo();
  const currentMonth = today.slice(0, 7);

  return reports.filter(report => {
    const categoryMatch =
      activeCategory === "All reports" ||
      report.category === activeCategory;

    const searchMatch = [
      report.id,
      report.name,
      report.patient,
      report.patientId,
      report.doctor
    ].some(value => value.toLowerCase().includes(search));

    const statusMatch =
      status === "all" || report.status === status;

    const dateMatch =
      dateRange === "all" ||
      (dateRange === "today" && report.date === today) ||
      (dateRange === "month" &&
        report.date.startsWith(currentMonth));

    return categoryMatch && searchMatch && statusMatch && dateMatch;
  });
}

// Category tabs
document.querySelectorAll(".tab").forEach(button => {
  button.addEventListener("click", () => {
    document.querySelectorAll(".tab").forEach(tab => {
      tab.classList.remove("active");
    });

    button.classList.add("active");
    activeCategory = button.dataset.category;
    currentPage = 1;
    renderReports();
  });
});

// Report table
function renderReports() {
  const filtered = getFilteredReports();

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
          No medical reports found.
        </td>
      </tr>
    `;
  }

  visible.forEach(report => {
    const row = document.createElement("tr");
    const statusClass = report.status.toLowerCase();

    if (report.id === selectedReportId) {
      row.classList.add("selected-row");
    }

    let secondAction = "Download";

    if (report.status === "Ready") {
      secondAction = "Release";
    } else if (report.status === "Review") {
      secondAction = "Review";
    }

    row.innerHTML = `
      <td>
        <span class="report-name">${escapeHTML(report.name)}</span>
        <span class="report-id">${escapeHTML(report.id)}</span>
      </td>
      <td>
        <span class="patient-name">${escapeHTML(report.patient)}</span>
        <span class="patient-id">${escapeHTML(report.patientId)}</span>
      </td>
      <td>${escapeHTML(report.doctor)}</td>
      <td>${formatDate(report.date)}</td>
      <td>
        <span class="status ${statusClass}">
          ● ${escapeHTML(report.status)}
        </span>
      </td>
      <td class="action-cell">
        <button type="button" class="table-action" data-action="view">
          View
        </button>
        <span> · </span>
        <button type="button" class="table-action" data-action="secondary">
          ${secondAction}
        </button>
      </td>
    `;

    row.querySelector('[data-action="view"]').addEventListener(
      "click",
      () => selectReport(report.id)
    );

    row.querySelector('[data-action="secondary"]').addEventListener(
      "click",
      () => handleReportAction(report.id)
    );

    tableBody.appendChild(row);
  });

  const first = filtered.length ? start + 1 : 0;
  const last = Math.min(start + rowsPerPage, filtered.length);

  $("tableCount").textContent =
    `Showing ${first}–${last} of ${filtered.length} loaded reports`;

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
      renderReports();
    });

    pagination.appendChild(button);
  }

  addButton("‹", currentPage - 1, false, currentPage === 1);

  for (let page = 1; page <= totalPages; page++) {
    addButton(String(page), page, page === currentPage);
  }

  addButton("›", currentPage + 1, false, currentPage === totalPages);
}

// Selected report
function selectReport(reportId) {
  selectedReportId = reportId;

  renderReports();
  renderSelectedReport();

  $("selectedSection").scrollIntoView({
    behavior: "smooth",
    block: "start"
  });
}

function renderSelectedReport() {
  const report = getSelectedReport();

  if (!report) return;

  $("selectedReportTitle").textContent =
    `Selected report: ${report.id}`;

  $("selectedReportSubtitle").textContent =
    `${report.name} • ${report.patient}`;

  $("fileName").textContent = report.fileName;

  $("fileDetails").textContent =
    `${report.fileSize} • Uploaded by ${report.uploadedBy} at ${report.uploadedAt}`;

  const approvalText = $("approvalText");
  const approvalStatus = $("approvalStatus");
  const guidance = $("releaseGuidance");
  const releaseBtn = $("releaseBtn");

  approvalStatus.className =
    `status ${report.status.toLowerCase()}`;

  approvalStatus.textContent = `● ${report.status}`;

  if (report.status === "Review") {
    approvalText.textContent =
      "Awaiting clinical review by the ordering doctor.";

    guidance.textContent =
      "An authorised clinician must review and approve this report before release.";

    releaseBtn.innerHTML =
      '<i class="fa-solid fa-clipboard-check"></i> Awaiting clinical review';

    releaseBtn.disabled = true;
  } else if (report.status === "Ready") {
    approvalText.textContent =
      `Reviewed by ${report.reviewedBy} at ${report.reviewedAt}`;

    guidance.textContent =
      "Clinical approval is recorded in this demo. Actual patient release requires an authenticated backend workflow.";

    releaseBtn.innerHTML =
      '<i class="fa-regular fa-paper-plane"></i> Mark released (demo)';

    releaseBtn.disabled = false;
  } else {
    approvalText.textContent =
      `Approved by ${report.reviewedBy || report.doctor}`;

    guidance.textContent =
      "This report is marked as released in the demo data.";

    releaseBtn.innerHTML =
      '<i class="fa-solid fa-check"></i> Already released';

    releaseBtn.disabled = true;
  }
}

// Report actions
function handleReportAction(reportId) {
  selectedReportId = reportId;
  renderReports();
  renderSelectedReport();

  const report = getSelectedReport();

  if (!report) return;

  if (report.status === "Review") {
    showToast(
      "Clinical review must be completed by an authorised clinician."
    );
  } else if (report.status === "Ready") {
    releaseReport();
  } else {
    viewReportFile();
  }
}

function releaseReport() {
  const report = getSelectedReport();

  if (!report || report.status !== "Ready") return;

  const confirmed = confirm(
    `Mark ${report.name} for ${report.patient} as released in this frontend demo?\n\nNo patient notification or real portal release will occur.`
  );

  if (!confirmed) return;

  report.status = "Released";

  renderReports();
  renderSelectedReport();
  updateStatistics();

  showToast("Report marked as released in the demo only.");
}

$("releaseBtn").addEventListener("click", () => {
  const report = getSelectedReport();

  if (!report) return;

  if (report.status === "Ready") {
    releaseReport();
  } else if (report.status === "Review") {
    showToast(
      "Only an authorised clinician can approve this report."
    );
  }
});

// File preview
function viewReportFile() {
  const report = getSelectedReport();

  if (!report) return;

  if (!report.fileUrl) {
    showToast(
      "This sample record has no attached file. Upload a file to preview it."
    );
    return;
  }

  window.open(report.fileUrl, "_blank", "noopener,noreferrer");
}

$("viewPdfBtn").addEventListener("click", viewReportFile);

// File validation
function validateFile(file) {
  if (!file) {
    showToast("Please select a file.");
    return false;
  }

  const allowedTypes = [
    "application/pdf",
    "image/jpeg",
    "image/png"
  ];

  const allowedExtensions = /\.(pdf|jpe?g|png)$/i;

  if (
    !allowedTypes.includes(file.type) ||
    !allowedExtensions.test(file.name)
  ) {
    showToast("Only PDF, JPG and PNG files are allowed.");
    return false;
  }

  if (file.size > 10 * 1024 * 1024) {
    showToast("Maximum file size is 10 MB.");
    return false;
  }

  if (file.size === 0) {
    showToast("The selected file is empty.");
    return false;
  }

  return true;
}

function formatSelectedFile(file) {
  if (!validateFile(file)) {
    uploadedFile = null;
    reportFileInput.value = "";
    $("selectedFileName").textContent = "";
    return;
  }

  uploadedFile = file;

  $("selectedFileName").textContent =
    `${file.name} (${formatFileSize(file.size)})`;
}

$("browseFiles").addEventListener("click", () => {
  reportFileInput.click();
});

reportFileInput.addEventListener("change", event => {
  formatSelectedFile(event.target.files[0]);
});

// Drag and drop
["dragenter", "dragover"].forEach(eventName => {
  dropzone.addEventListener(eventName, event => {
    event.preventDefault();
    dropzone.classList.add("drag-over");
  });
});

["dragleave", "drop"].forEach(eventName => {
  dropzone.addEventListener(eventName, event => {
    event.preventDefault();
    dropzone.classList.remove("drag-over");
  });
});

dropzone.addEventListener("drop", event => {
  const file = event.dataTransfer.files[0];
  formatSelectedFile(file);
});

function getReportCategory(reportName) {
  if (
    ["Full Blood Count", "Lipid Profile", "Blood Glucose"]
      .includes(reportName)
  ) {
    return "Laboratory";
  }

  if (reportName === "Chest X-ray") return "X-ray & scans";
  if (reportName === "ECG Report") return "Cardiology";
  if (reportName === "Dental X-ray") return "Dental";

  return "Laboratory";
}

// Upload report in frontend demo
$("uploadForm").addEventListener("submit", event => {
  event.preventDefault();

  if (!uploadedFile || !validateFile(uploadedFile)) {
    showToast("Please select a valid report file first.");
    return;
  }

  const patientSelect = $("patientSelect");
  const reportType = $("reportType");
  const doctorSelect = $("doctorSelect");
  const reportDate = $("reportDate");

  const patientId = patientSelect.value;
  const patientName =
    patientSelect.selectedOptions[0].textContent.split(" • ")[0];

  const reportName = reportType.value;
  const doctor = doctorSelect.value;
  const date = reportDate.value;

  if (!patientId || !reportName || !doctor || !date) {
    showToast("Please complete all required fields.");
    return;
  }

  if (date > todayInColombo()) {
    showToast("Report date cannot be in the future.");
    return;
  }

  const year = date.slice(0, 4);

  const existingNumbers = reports
    .filter(report => report.id.startsWith(`REP-${year}-`))
    .map(report => Number(report.id.split("-").pop()));

  const nextNumber = Math.max(0, ...existingNumbers) + 1;

  const reportId =
    `REP-${year}-${String(nextNumber).padStart(5, "0")}`;

  const fileUrl = URL.createObjectURL(uploadedFile);

  reports.unshift({
    id: reportId,
    name: reportName,
    category: getReportCategory(reportName),
    patient: patientName,
    patientId,
    doctor,
    date,
    status: "Review",
    fileName: uploadedFile.name,
    fileSize: formatFileSize(uploadedFile.size),
    uploadedBy: "Current Administrator",
    uploadedAt: "Demo upload",
    reviewedBy: null,
    reviewedAt: null,
    fileUrl
  });

  selectedReportId = reportId;
  activeCategory = "All reports";
  currentPage = 1;

  document.querySelectorAll(".tab").forEach(tab => {
    tab.classList.toggle(
      "active",
      tab.dataset.category === "All reports"
    );
  });

  reportSearch.value = "";
  statusFilter.value = "all";
  dateFilter.value = "all";

  uploadedFile = null;
  reportFileInput.value = "";
  $("selectedFileName").textContent = "";

  renderReports();
  renderSelectedReport();
  updateStatistics();

  showToast(
    "Report added to the demo review queue. No file was uploaded to a server."
  );
});

// Statistics from loaded demo data
function updateStatistics() {
  const currentMonth = todayInColombo().slice(0, 7);

  $("reportsCount").textContent = reports.filter(
    report => report.date.startsWith(currentMonth)
  ).length;

  $("reviewCount").textContent = reports.filter(
    report => report.status === "Review"
  ).length;

  $("readyCount").textContent = reports.filter(
    report => report.status === "Ready"
  ).length;

  $("releasedCount").textContent = reports.filter(
    report => report.status === "Released"
  ).length;
}

// Page controls
$("uploadTopBtn").addEventListener("click", () => {
  $("uploadSection").scrollIntoView({
    behavior: "smooth",
    block: "start"
  });
});

reportSearch.addEventListener("input", () => {
  currentPage = 1;
  renderReports();
});

statusFilter.addEventListener("change", () => {
  currentPage = 1;
  renderReports();
});

dateFilter.addEventListener("change", () => {
  currentPage = 1;
  renderReports();
});

$("globalSearch").addEventListener("keydown", event => {
  if (event.key !== "Enter") return;

  event.preventDefault();

  reportSearch.value = event.target.value;
  currentPage = 1;
  renderReports();

  document.querySelector(".report-records").scrollIntoView({
    behavior: "smooth",
    block: "start"
  });
});

$("notificationBtn").addEventListener("click", () => {
  showToast("No live notifications are connected to this demo page.");
});

// Initialize
function initializePage() {
  setSidebar(false);
  updateCurrentDate();
  renderReports();
  renderSelectedReport();
  updateStatistics();
}

initializePage();
