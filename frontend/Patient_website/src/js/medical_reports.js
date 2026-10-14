
/* MEDICAL REPORTS PAGE */


/* SIDEBAR */

const sidebar = document.getElementById("sidebar");
const overlay = document.getElementById("sidebarOverlay");
const logoToggle = document.getElementById("logoToggle");
const sidebarClose = document.getElementById("sidebarClose");


function openSidebar() {

    sidebar.classList.add("open");

    document.body.classList.add("sidebar-open");

    logoToggle.setAttribute("aria-expanded", "true");

    if (window.innerWidth <= 1000) {
        overlay.classList.add("show");
    }

}


function closeSidebar() {

    sidebar.classList.remove("open");

    document.body.classList.remove("sidebar-open");

    overlay.classList.remove("show");

    logoToggle.setAttribute("aria-expanded", "false");

}


function toggleSidebar() {

    if (sidebar.classList.contains("open")) {
        closeSidebar();
    } else {
        openSidebar();
    }

}


logoToggle.addEventListener("click", toggleSidebar);

sidebarClose.addEventListener("click", closeSidebar);

overlay.addEventListener("click", closeSidebar);


window.addEventListener("resize", function () {

    if (window.innerWidth > 1000) {
        overlay.classList.remove("show");
    } else if (sidebar.classList.contains("open")) {
        overlay.classList.add("show");
    }

});


/* DEMO REPORT DATA */


const reports = [

    {
        id: 1,
        name: "X-Ray Report",
        category: "X-ray Reports",
        date: "12 August 2026",
        doctor: "Dr. Perera",
        status: "Ready"
    },

    {
        id: 2,
        name: "Blood Test Report",
        category: "Laboratory Reports",
        date: "12 August 2026",
        doctor: "Dr. Perera",
        status: "Ready"
    },

    {
        id: 3,
        name: "CT Scan Report",
        category: "Scan Reports",
        date: "12 August 2026",
        doctor: "Dr. Perera",
        status: "Pending"
    },

    {
        id: 4,
        name: "Dental Checkup Report",
        category: "Dental Reports",
        date: "12 August 2026",
        doctor: "Dr. Perera",
        status: "Ready"
    },

    {
        id: 5,
        name: "Full Blood Count",
        category: "Laboratory Reports",
        date: "09 August 2026",
        doctor: "Dr. Ayesha Fernando",
        status: "Ready"
    },

    {
        id: 6,
        name: "Urine Test Report",
        category: "Laboratory Reports",
        date: "06 August 2026",
        doctor: "Dr. Silva",
        status: "Ready"
    },

    {
        id: 7,
        name: "Chest X-Ray",
        category: "X-ray Reports",
        date: "01 August 2026",
        doctor: "Dr. Perera",
        status: "Ready"
    },

    {
        id: 8,
        name: "MRI Scan",
        category: "Scan Reports",
        date: "25 July 2026",
        doctor: "Dr. Fernando",
        status: "Pending"
    },

    {
        id: 9,
        name: "Dental X-Ray",
        category: "Dental Reports",
        date: "20 July 2026",
        doctor: "Dr. Jayasinghe",
        status: "Ready"
    },

    {
        id: 10,
        name: "ECG Report",
        category: "Other Medical Reports",
        date: "16 July 2026",
        doctor: "Dr. Silva",
        status: "Ready"
    },

    {
        id: 11,
        name: "Lipid Profile",
        category: "Laboratory Reports",
        date: "10 July 2026",
        doctor: "Dr. Perera",
        status: "Ready"
    },

    {
        id: 12,
        name: "Blood Sugar Test",
        category: "Laboratory Reports",
        date: "05 July 2026",
        doctor: "Dr. Perera",
        status: "Ready"
    },

    {
        id: 13,
        name: "Ultrasound Scan",
        category: "Scan Reports",
        date: "29 June 2026",
        doctor: "Dr. Fernando",
        status: "Ready"
    },

    {
        id: 14,
        name: "Dental Cleaning Report",
        category: "Dental Reports",
        date: "21 June 2026",
        doctor: "Dr. Jayasinghe",
        status: "Ready"
    },

    {
        id: 15,
        name: "Thyroid Test",
        category: "Laboratory Reports",
        date: "15 June 2026",
        doctor: "Dr. Silva",
        status: "Pending"
    },

    {
        id: 16,
        name: "Abdominal X-Ray",
        category: "X-ray Reports",
        date: "09 June 2026",
        doctor: "Dr. Perera",
        status: "Ready"
    },

    {
        id: 17,
        name: "Medical Fitness Report",
        category: "Other Medical Reports",
        date: "02 June 2026",
        doctor: "Dr. Fernando",
        status: "Ready"
    },

    {
        id: 18,
        name: "Liver Function Test",
        category: "Laboratory Reports",
        date: "28 May 2026",
        doctor: "Dr. Silva",
        status: "Ready"
    }

];


/* STATE */

let activeCategory = "Laboratory Reports";

let searchTerm = "";

let statusFilter = "All";

let currentPage = 1;

const rowsPerPage = 4;


/* ELEMENTS */

const reportsBody = document.getElementById("reportsBody");

const pagination = document.getElementById("pagination");

const resultsInfo = document.getElementById("resultsInfo");

const searchInput = document.getElementById("searchInput");

const reportTabs = document.getElementById("reportTabs");

const filterButton = document.getElementById("filterButton");

const filterPanel = document.getElementById("filterPanel");

const statusSelect = document.getElementById("statusFilter");

const clearFilters = document.getElementById("clearFilters");

const reportModal = document.getElementById("reportModal");

const toast = document.getElementById("toast");

let toastTimer;


/* GET FILTERED REPORTS */

function getFilteredReports() {

    return reports.filter(function (report) {

        const matchesCategory =
            report.category === activeCategory;

        const matchesSearch =
            report.name.toLowerCase().includes(searchTerm) ||
            report.doctor.toLowerCase().includes(searchTerm);

        const matchesStatus =
            statusFilter === "All" ||
            report.status === statusFilter;

        return matchesCategory &&
               matchesSearch &&
               matchesStatus;

    });

}


/* CREATE TABLE ROW */

function createReportRow(report) {

    const tr = document.createElement("tr");

    const nameCell = document.createElement("td");

    const nameWrap = document.createElement("div");
    nameWrap.className = "report-name";

    const pdfIcon = document.createElement("span");
    pdfIcon.className = "pdf-icon";
    pdfIcon.textContent = "PDF";

    const nameText = document.createElement("span");
    nameText.textContent = report.name;

    nameWrap.append(pdfIcon, nameText);
    nameCell.appendChild(nameWrap);


    const dateCell = document.createElement("td");
    dateCell.textContent = report.date;


    const doctorCell = document.createElement("td");
    doctorCell.textContent = report.doctor;


    const statusCell = document.createElement("td");

    const badge = document.createElement("span");

    badge.className =
        "status-badge " + report.status.toLowerCase();

    badge.textContent = report.status;

    statusCell.appendChild(badge);


    const actionsCell = document.createElement("td");

    const actions = document.createElement("div");
    actions.className = "action-buttons";


    const viewButton = document.createElement("button");
    viewButton.className = "action-btn";

    viewButton.innerHTML =
        '<i class="fa-regular fa-eye"></i> View';

    viewButton.addEventListener("click", function () {
        viewReport(report.id);
    });


    const downloadButton = document.createElement("button");
    downloadButton.className = "action-btn";

    downloadButton.innerHTML =
        '<i class="fa-solid fa-download"></i> Download';

    downloadButton.disabled = report.status !== "Ready";

    downloadButton.addEventListener("click", function () {
        downloadReport(report.id);
    });


    actions.append(viewButton, downloadButton);

    actionsCell.appendChild(actions);

    tr.append(
        nameCell,
        dateCell,
        doctorCell,
        statusCell,
        actionsCell
    );

    return tr;

}


/* RENDER TABLE */

function renderReports() {

    const filtered = getFilteredReports();

    const totalPages = Math.max(
        1,
        Math.ceil(filtered.length / rowsPerPage)
    );

    if (currentPage > totalPages) {
        currentPage = totalPages;
    }

    const startIndex = (currentPage - 1) * rowsPerPage;

    const pageReports = filtered.slice(
        startIndex,
        startIndex + rowsPerPage
    );

    reportsBody.innerHTML = "";


    if (pageReports.length === 0) {

        const row = document.createElement("tr");

        const cell = document.createElement("td");

        cell.colSpan = 5;
        cell.textContent = "No reports found.";
        cell.style.textAlign = "center";
        cell.style.padding = "35px";

        row.appendChild(cell);
        reportsBody.appendChild(row);

    } else {

        pageReports.forEach(function (report) {

            reportsBody.appendChild(
                createReportRow(report)
            );

        });

    }


    const start = filtered.length === 0 ? 0 : startIndex + 1;

    const end = Math.min(
        startIndex + rowsPerPage,
        filtered.length
    );

    resultsInfo.textContent =
        "Showing " + start + " to " + end +
        " of " + filtered.length + " reports";


    renderPagination(totalPages);

}


/* PAGINATION */

function createPageButton(label, targetPage, disabled, active) {

    const button = document.createElement("button");

    button.className = "page-btn";

    if (active) {
        button.classList.add("active");
    }

    button.textContent = label;
    button.disabled = disabled;

    button.addEventListener("click", function () {

        currentPage = targetPage;

        renderReports();

    });

    return button;

}


function renderPagination(totalPages) {

    pagination.innerHTML = "";

    pagination.appendChild(
        createPageButton(
            "<",
            currentPage - 1,
            currentPage === 1,
            false
        )
    );


    for (let page = 1; page <= totalPages; page++) {

        pagination.appendChild(
            createPageButton(
                String(page),
                page,
                false,
                page === currentPage
            )
        );

    }


    pagination.appendChild(
        createPageButton(
            ">",
            currentPage + 1,
            currentPage === totalPages,
            false
        )
    );

}


/* CATEGORY TABS */

reportTabs.addEventListener("click", function (event) {

    const tab = event.target.closest(".tab");

    if (!tab) return;

    activeCategory = tab.dataset.category;

    currentPage = 1;

    document.querySelectorAll(".tab").forEach(function (item) {
        item.classList.remove("active");
    });

    tab.classList.add("active");

    renderReports();

});


/* SEARCH */

searchInput.addEventListener("input", function () {

    searchTerm = searchInput.value.trim().toLowerCase();

    currentPage = 1;

    renderReports();

});


/* FILTER */

filterButton.addEventListener("click", function () {

    filterPanel.hidden = !filterPanel.hidden;

});


statusSelect.addEventListener("change", function () {

    statusFilter = statusSelect.value;

    currentPage = 1;

    renderReports();

});


clearFilters.addEventListener("click", function () {

    statusFilter = "All";

    searchTerm = "";

    statusSelect.value = "All";

    searchInput.value = "";

    currentPage = 1;

    renderReports();

});


/* VIEW REPORT */

function viewReport(reportId) {

    const report = reports.find(function (item) {
        return item.id === reportId;
    });

    if (!report) return;

    document.getElementById("modalTitle").textContent =
        report.name;

    document.getElementById("modalDate").textContent =
        "Date: " + report.date;

    document.getElementById("modalDoctor").textContent =
        "Doctor: " + report.doctor;

    document.getElementById("modalStatus").textContent =
        "Status: " + report.status;

    reportModal.hidden = false;

}


/* DOWNLOAD REPORT */

function downloadReport(reportId) {

    const report = reports.find(function (item) {
        return item.id === reportId;
    });

    if (!report) return;

    if (report.status !== "Ready") {

        showToast("This report is still pending.");

        return;

    }


    showToast(
        "Demo only: PDF download is not connected yet."
    );

}


/*  CLOSE MODAL */

function closeReportModal() {

    reportModal.hidden = true;

}


document.getElementById("modalClose")
    .addEventListener("click", closeReportModal);

document.getElementById("modalDone")
    .addEventListener("click", closeReportModal);


reportModal.addEventListener("click", function (event) {

    if (event.target === reportModal) {
        closeReportModal();
    }

});


document.addEventListener("keydown", function (event) {

    if (event.key === "Escape") {

        closeReportModal();
        closeSidebar();

    }

});


/* =========================================
   TOAST
========================================= */

function showToast(message) {

    toast.textContent = message;

    toast.classList.add("show");

    clearTimeout(toastTimer);

    toastTimer = setTimeout(function () {

        toast.classList.remove("show");

    }, 3000);

}


/* =========================================
   INITIAL LOAD
========================================= */

closeSidebar();

renderReports();
