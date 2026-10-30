
"use strict";

/* =========================================
   SAMPLE REPORT DATA
   Frontend demo only
========================================= */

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

/* =========================================
   STATE
========================================= */

let activeCategory = "All reports";
let selectedReportId = "REP-2026-00318";
let currentPage = 1;
const rowsPerPage = 5;

let uploadedFile = null;
let toastTimeout = null;

/* =========================================
   ELEMENTS
========================================= */

const reportSearch = document.getElementById("reportSearch");
const statusFilter = document.getElementById("statusFilter");
const dateFilter = document.getElementById("dateFilter");
const tableBody = document.getElementById("reportTableBody");
const pagination = document.getElementById("pagination");

const reportFileInput = document.getElementById("reportFile");
const dropzone = document.getElementById("dropzone");

/* =========================================
   UTILITIES
========================================= */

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
    const date = new Date(`${dateString}T00:00:00`);

    return date.toLocaleDateString("en-GB", {
        day: "2-digit",
        month: "short",
        year: "numeric"
    });
}

function formatFileSize(bytes) {
    return `${(bytes / (1024 * 1024)).toFixed(2)} MB`;
}

function getSelectedReport() {
    return reports.find(report => report.id === selectedReportId);
}

function showToast(message) {
    const toast = document.getElementById("toast");

    toast.textContent = message;
    toast.classList.add("show");

    clearTimeout(toastTimeout);

    toastTimeout = setTimeout(() => {
        toast.classList.remove("show");
    }, 3500);
}

/* =========================================
   SIDEBAR
========================================= */

const sidebarToggle = document.getElementById("sidebarToggle");
const sidebarOverlay = document.getElementById("sidebarOverlay");

function mobileLayout() {
    return window.matchMedia("(max-width:1050px)").matches;
}

function updateSidebarState() {
    const expanded = mobileLayout()
        ? document.body.classList.contains("sidebar-open")
        : !document.body.classList.contains("sidebar-collapsed");

    sidebarToggle.setAttribute("aria-expanded", String(expanded));
}

sidebarToggle.addEventListener("click", () => {
    if (mobileLayout()) {
        document.body.classList.toggle("sidebar-open");
    } else {
        document.body.classList.toggle("sidebar-collapsed");
    }

    updateSidebarState();
});

sidebarOverlay.addEventListener("click", () => {
    document.body.classList.remove("sidebar-open");
    updateSidebarState();
});

window.addEventListener("resize", () => {
    if (mobileLayout()) {
        document.body.classList.remove("sidebar-collapsed");
    } else {
        document.body.classList.remove("sidebar-open");
    }

    updateSidebarState();
});

/* =========================================
   REPORT CATEGORY TABS
========================================= */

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

/* =========================================
   FILTER REPORTS
========================================= */

function getFilteredReports() {
    const search = reportSearch.value.toLowerCase().trim();
    const status = statusFilter.value;
    const dateRange = dateFilter.value;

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
            (dateRange === "today" && report.date === "2026-12-08") ||
            (dateRange === "month" && report.date.startsWith("2026-12"));

        return categoryMatch && searchMatch && statusMatch && dateMatch;
    });
}

/* =========================================
   RENDER REPORT TABLE
========================================= */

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

        let secondAction = "";

        if (report.status === "Ready") {
            secondAction = "Release";
        } else if (report.status === "Review") {
            secondAction = "Review";
        } else {
            secondAction = "Download";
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
                <button class="table-action" data-action="view">View</button>
                <span> · </span>
                <button class="table-action" data-action="secondary">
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

    document.getElementById("tableCount").textContent =
        `Showing ${first}–${last} of ${filtered.length} reports`;

    renderPagination(totalPages);
}

/* =========================================
   PAGINATION
========================================= */

function renderPagination(totalPages) {
    pagination.innerHTML = "";

    function addButton(label, page, active = false, disabled = false) {
        const button = document.createElement("button");

        button.type = "button";
        button.textContent = label;
        button.disabled = disabled;

        if (active) button.classList.add("active");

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

/* =========================================
   SELECT REPORT
========================================= */

function selectReport(reportId) {
    selectedReportId = reportId;

    renderSelectedReport();

    document.querySelector(".selected-card").scrollIntoView({
        behavior: "smooth",
        block: "nearest"
    });
}

/* =========================================
   SELECTED REPORT DETAILS
========================================= */

function renderSelectedReport() {
    const report = getSelectedReport();
    if (!report) return;

    document.getElementById("selectedReportTitle").textContent =
        `Selected report: ${report.id}`;

    document.getElementById("selectedReportSubtitle").textContent =
        `${report.name} • ${report.patient}`;

    document.getElementById("fileName").textContent = report.fileName;

    document.getElementById("fileDetails").textContent =
        `${report.fileSize} • Uploaded by ${report.uploadedBy} at ${report.uploadedAt}`;

    const approvalText = document.getElementById("approvalText");
    const approvalStatus = document.getElementById("approvalStatus");
    const guidance = document.getElementById("releaseGuidance");
    const releaseBtn = document.getElementById("releaseBtn");

    approvalStatus.className =
        `status ${report.status.toLowerCase()}`;

    approvalStatus.textContent = `● ${report.status}`;

    if (report.status === "Review") {
        approvalText.textContent = "Awaiting clinical review by the ordering doctor.";

        guidance.textContent =
            "The report must be reviewed and approved by an authorised clinician before release.";

        releaseBtn.innerHTML =
            '<i class="fa-solid fa-clipboard-check"></i> Review report';

        releaseBtn.disabled = false;

    } else if (report.status === "Ready") {
        approvalText.textContent =
            `Reviewed by ${report.reviewedBy} at ${report.reviewedAt}`;

        guidance.textContent =
            "This report has been approved. Release sends a notification and makes it visible in the patient portal.";

        releaseBtn.innerHTML =
            '<i class="fa-regular fa-paper-plane"></i> Release to patient';

        releaseBtn.disabled = false;

    } else {
        approvalText.textContent =
            `Approved by ${report.reviewedBy || report.doctor}`;

        guidance.textContent =
            "This report has already been released to the patient.";

        releaseBtn.innerHTML =
            '<i class="fa-solid fa-check"></i> Already released';

        releaseBtn.disabled = true;
    }
}

/* =========================================
   REPORT ACTIONS
========================================= */

function handleReportAction(reportId) {
    selectedReportId = reportId;

    const report = getSelectedReport();

    if (!report) return;

    renderSelectedReport();

    if (report.status === "Review") {
        showToast("Clinical review must be completed by an authorised clinician.");
    } else if (report.status === "Ready") {
        releaseReport();
    } else {
        viewReportFile();
    }
}

/* =========================================
   RELEASE REPORT
========================================= */

function releaseReport() {
    const report = getSelectedReport();

    if (!report || report.status !== "Ready") return;

    const confirmed = confirm(
        `Release ${report.name} for ${report.patient}?\n\nOnly approved reports should be released.`
    );

    if (!confirmed) return;

    report.status = "Released";

    renderReports();
    renderSelectedReport();
    updateStatistics();

    showToast("Report marked as released in the demo.");
}

/* =========================================
   REVIEW / RELEASE BUTTON
========================================= */

document.getElementById("releaseBtn").addEventListener("click", () => {
    const report = getSelectedReport();

    if (!report) return;

    if (report.status === "Review") {
        showToast("Clinical approval is required. Review must be performed by an authorised clinician.");
    } else if (report.status === "Ready") {
        releaseReport();
    }
});

/* =========================================
   VIEW / DOWNLOAD FILE
========================================= */

function viewReportFile() {
    const report = getSelectedReport();

    if (!report) return;

    if (!report.fileUrl) {
        showToast("Sample report: no PDF file is attached. Upload a file to preview it.");
        return;
    }

    window.open(report.fileUrl, "_blank", "noopener,noreferrer");
}

document.getElementById("viewPdfBtn").addEventListener(
    "click",
    viewReportFile
);

/* =========================================
   FILE VALIDATION
========================================= */

function validateFile(file) {
    if (!file) return false;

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

    return true;
}

function setUploadedFile(file) {
    if (!validateFile(file)) {
        uploadedFile = null;
        reportFileInput.value = "";
        document.getElementById("selectedFileName").textContent = "";
        return;
    }

    uploadedFile = file;

    document.getElementById("selectedFileName").textContent =
        `${file.name} (${formatFileSize(file.size)})`;
}

/* =========================================
   FILE BROWSE
========================================= */

document.getElementById("browseFiles").addEventListener(
    "click",
    () => reportFileInput.click()
);

reportFileInput.addEventListener("change", event => {
    setUploadedFile(event.target.files[0]);
});

/* =========================================
   DRAG AND DROP
========================================= */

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
    setUploadedFile(file);
});

/* =========================================
   REPORT CATEGORY
========================================= */

function getReportCategory(reportName) {
    if (["Full Blood Count", "Lipid Profile", "Blood Glucose"].includes(reportName)) {
        return "Laboratory";
    }

    if (reportName === "Chest X-ray") return "X-ray & scans";
    if (reportName === "ECG Report") return "Cardiology";
    if (reportName === "Dental X-ray") return "Dental";

    return "Laboratory";
}

/* =========================================
   UPLOAD REPORT
========================================= */

document.getElementById("uploadForm").addEventListener(
    "submit",
    event => {
        event.preventDefault();

        if (!uploadedFile) {
            showToast("Please select a report file first.");
            return;
        }

        if (!validateFile(uploadedFile)) return;

        const patientSelect = document.getElementById("patientSelect");
        const reportType = document.getElementById("reportType");
        const doctorSelect = document.getElementById("doctorSelect");
        const reportDate = document.getElementById("reportDate");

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

        const nextNumber = Math.max(
            ...reports.map(report => Number(report.id.split("-").pop()))
        ) + 1;

        const reportId =
            `REP-2026-${String(nextNumber).padStart(5, "0")}`;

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
        document.getElementById("selectedFileName").textContent = "";

        renderReports();
        renderSelectedReport();
        updateStatistics();

        showToast("Report added to the review queue (demo only).");
    }
);

/* =========================================
   STATISTICS
========================================= */

const baselineStats = {
    total: 126,
    review: 4,
    ready: 8,
    released: 114
};

function updateStatistics() {
    const originalIds = [
        "REP-2026-00318",
        "REP-2026-00317",
        "REP-2026-00316",
        "REP-2026-00315",
        "REP-2026-00314",
        "REP-2026-00313"
    ];

    const originalStatuses = {
        "REP-2026-00318": "Ready",
        "REP-2026-00317": "Review",
        "REP-2026-00316": "Released",
        "REP-2026-00315": "Released",
        "REP-2026-00314": "Review",
        "REP-2026-00313": "Ready"
    };

    let review = baselineStats.review;
    let ready = baselineStats.ready;
    let released = baselineStats.released;

    reports.forEach(report => {
        if (!originalIds.includes(report.id)) {
            if (report.status === "Review") review++;
            if (report.status === "Ready") ready++;
            if (report.status === "Released") released++;
        } else {
            const original = originalStatuses[report.id];

            if (report.status !== original) {
                if (original === "Review") review--;
                if (original === "Ready") ready--;
                if (original === "Released") released--;

                if (report.status === "Review") review++;
                if (report.status === "Ready") ready++;
                if (report.status === "Released") released++;
            }
        }
    });

    const addedReports = reports.filter(
        report => !originalIds.includes(report.id)
    ).length;

    document.getElementById("reportsCount").textContent =
        baselineStats.total + addedReports;

    document.getElementById("reviewCount").textContent = review;
    document.getElementById("readyCount").textContent = ready;
    document.getElementById("releasedCount").textContent = released;
}

/* =========================================
   SCROLL TO UPLOAD
========================================= */

document.getElementById("uploadTopBtn").addEventListener(
    "click",
    () => {
        document.getElementById("uploadSection").scrollIntoView({
            behavior: "smooth",
            block: "start"
        });
    }
);

/* =========================================
   SEARCH AND FILTER EVENTS
========================================= */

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

/* =========================================
   INITIALIZE
========================================= */

function initializePage() {
    updateSidebarState();
    renderReports();
    renderSelectedReport();
    updateStatistics();
}

initializePage();
