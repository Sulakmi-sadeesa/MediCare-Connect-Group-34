
/* =====================================
   SAMPLE PATIENT DATA
===================================== */

const patients = [
    {
        id: "MH-PT-0001",
        name: "Sahan Fernando",
        phone: "+94 77 234 5601",
        email: "sahan.f@example.com",
        lastVisit: "2026-12-08",
        registered: "2026-08-09",
        status: "Active"
    },
    {
        id: "MH-PT-0002",
        name: "Dilini Perera",
        phone: "+94 71 234 5602",
        email: "dilini.p@example.com",
        lastVisit: "2026-12-08",
        registered: "2026-08-11",
        status: "Active"
    },
    {
        id: "MH-PT-0003",
        name: "Nuwan Silva",
        phone: "+94 76 234 5603",
        email: "nuwan.s@example.com",
        lastVisit: "2026-12-07",
        registered: "2026-08-16",
        status: "Active"
    },
    {
        id: "MH-PT-0004",
        name: "Amali Jayasinghe",
        phone: "+94 77 234 5604",
        email: "amali.j@example.com",
        lastVisit: "2026-12-06",
        registered: "2026-08-18",
        status: "Active"
    },
    {
        id: "MH-PT-0005",
        name: "Ravindu De Silva",
        phone: "+94 70 234 5605",
        email: "ravindu.d@example.com",
        lastVisit: "2026-12-02",
        registered: "2026-08-21",
        status: "Inactive"
    },
    {
        id: "MH-PT-0006",
        name: "Kumari Wijesinghe",
        phone: "+94 71 234 5606",
        email: "kumari.w@example.com",
        lastVisit: "2026-12-01",
        registered: "2026-08-25",
        status: "Active"
    },
    {
        id: "MH-PT-0007",
        name: "Ishara Gunawardena",
        phone: "+94 77 234 5607",
        email: "ishara.g@example.com",
        lastVisit: "2026-11-28",
        registered: "2026-09-01",
        status: "Active"
    },
    {
        id: "MH-PT-0008",
        name: "Tharindu Senanayake",
        phone: "+94 76 234 5608",
        email: "tharindu.s@example.com",
        lastVisit: "2026-11-24",
        registered: "2026-09-05",
        status: "Inactive"
    },
    {
        id: "MH-PT-0009",
        name: "Nethmi Fernando",
        phone: "+94 77 234 5609",
        email: "nethmi.f@example.com",
        lastVisit: "2026-11-20",
        registered: "2026-09-10",
        status: "Active"
    },
    {
        id: "MH-PT-0010",
        name: "Kasun Perera",
        phone: "+94 71 234 5610",
        email: "kasun.p@example.com",
        lastVisit: "2026-11-15",
        registered: "2026-09-15",
        status: "Active"
    },
    {
        id: "MH-PT-0011",
        name: "Sanduni Silva",
        phone: "+94 76 234 5611",
        email: "sanduni.s@example.com",
        lastVisit: "2026-10-30",
        registered: "2026-09-20",
        status: "Active"
    },
    {
        id: "MH-PT-0012",
        name: "Dinesh Kumara",
        phone: "+94 77 234 5612",
        email: "dinesh.k@example.com",
        lastVisit: "2026-10-15",
        registered: "2026-09-25",
        status: "Inactive"
    }
];


/* =====================================
   PAGE STATE
===================================== */

let patientCurrentPage = 1;
const patientsPerPage = 6;

// Fixed date matches the Figma demo data.
// Replace with the current date for a live system.
const demoToday = "2026-12-08";


/* =====================================
   DATE FORMATTING
===================================== */

function formatDate(dateString) {
    const date = new Date(dateString + "T12:00:00");

    return date.toLocaleDateString("en-GB", {
        day: "2-digit",
        month: "short",
        year: "numeric"
    });
}


/* =====================================
   FILTER PATIENTS
===================================== */

function getFilteredPatients() {

    const search = document.getElementById("patientSearch")
        .value.toLowerCase().trim();

    const status = document.getElementById("statusFilter").value;
    const visit = document.getElementById("visitFilter").value;

    const today = new Date(demoToday + "T12:00:00");

    return patients.filter(patient => {

        const searchMatch =
            patient.name.toLowerCase().includes(search) ||
            patient.id.toLowerCase().includes(search) ||
            patient.phone.toLowerCase().includes(search) ||
            patient.email.toLowerCase().includes(search);

        const statusMatch =
            status === "all" || patient.status === status;

        let visitMatch = true;

        if (visit !== "all") {
            const lastVisit = new Date(patient.lastVisit + "T12:00:00");
            const difference = Math.floor(
                (today - lastVisit) / (1000 * 60 * 60 * 24)
            );

            if (visit === "today") {
                visitMatch = difference === 0;
            } else if (visit === "week") {
                visitMatch = difference >= 0 && difference <= 7;
            } else if (visit === "month") {
                visitMatch = difference >= 0 && difference <= 30;
            }
        }

        return searchMatch && statusMatch && visitMatch;
    });
}


/* =====================================
   RENDER PATIENT TABLE
===================================== */

function renderPatients() {

    const filtered = getFilteredPatients();
    const tbody = document.getElementById("patientTableBody");

    const totalPages = Math.max(
        1, Math.ceil(filtered.length / patientsPerPage)
    );

    if (patientCurrentPage > totalPages) {
        patientCurrentPage = totalPages;
    }

    const start = (patientCurrentPage - 1) * patientsPerPage;
    const pagePatients = filtered.slice(start, start + patientsPerPage);

    tbody.innerHTML = "";

    if (pagePatients.length === 0) {
        const row = document.createElement("tr");
        const cell = document.createElement("td");

        cell.colSpan = 6;
        cell.textContent = "No patients found.";
        cell.style.textAlign = "center";
        cell.style.padding = "25px";

        row.appendChild(cell);
        tbody.appendChild(row);
    }

    pagePatients.forEach(patient => {

        const row = document.createElement("tr");

        const values = [
            patient.name,
            patient.phone,
            formatDate(patient.lastVisit),
            formatDate(patient.registered)
        ];

        values.forEach((value, index) => {
            const cell = document.createElement("td");
            cell.textContent = value;

            if (index === 0 || index === 1) {
                const small = document.createElement("small");
                small.textContent = index === 0 ? patient.id : patient.email;
                cell.appendChild(small);
            }

            row.appendChild(cell);
        });

        const statusCell = document.createElement("td");
        const statusSpan = document.createElement("span");

        statusSpan.className =
            patient.status === "Active"
                ? "status-active"
                : "status-inactive";

        statusSpan.textContent = "● " + patient.status;
        statusCell.appendChild(statusSpan);
        row.appendChild(statusCell);

        const actionCell = document.createElement("td");
        const button = document.createElement("button");

        button.className = "table-link";
        button.textContent = "View details";
        button.addEventListener("click", () => viewPatient(patient.id));

        actionCell.appendChild(button);
        row.appendChild(actionCell);

        tbody.appendChild(row);
    });

    const first = filtered.length === 0 ? 0 : start + 1;
    const last = Math.min(start + patientsPerPage, filtered.length);

    document.getElementById("tableInfo").textContent =
        `Showing ${first}–${last} of ${filtered.length} demo patients`;

    renderPagination(totalPages);
}


/* =====================================
   PAGINATION
===================================== */

function renderPagination(totalPages) {

    const container = document.getElementById("pagination");
    container.innerHTML = "";

    function addButton(label, page, disabled = false, active = false) {

        const button = document.createElement("button");
        button.textContent = label;
        button.disabled = disabled;

        if (active) button.classList.add("active");

        button.addEventListener("click", function() {
            patientCurrentPage = page;
            renderPatients();
        });

        container.appendChild(button);
    }

    addButton("‹", patientCurrentPage - 1, patientCurrentPage === 1);

    for (let page = 1; page <= totalPages; page++) {
        addButton(
            String(page),
            page,
            false,
            page === patientCurrentPage
        );
    }

    addButton(
        "›",
        patientCurrentPage + 1,
        patientCurrentPage === totalPages
    );
}


/* =====================================
   PATIENT DETAILS MODAL
===================================== */

const patientModal = document.getElementById("patientModal");

function viewPatient(patientId) {

    const patient = patients.find(p => p.id === patientId);

    if (!patient) return;

    const content = document.getElementById("modalContent");
    content.innerHTML = "";

    const details = [
        ["Patient ID", patient.id],
        ["Full Name", patient.name],
        ["Phone", patient.phone],
        ["Email", patient.email],
        ["Last Visit", formatDate(patient.lastVisit)],
        ["Registered", formatDate(patient.registered)],
        ["Status", patient.status]
    ];

    details.forEach(([label, value]) => {

        const row = document.createElement("div");
        row.className = "detail-row";

        const labelSpan = document.createElement("span");
        labelSpan.textContent = label;

        const valueStrong = document.createElement("strong");
        valueStrong.textContent = value;

        row.appendChild(labelSpan);
        row.appendChild(valueStrong);

        content.appendChild(row);
    });

    patientModal.classList.add("show");
}

function closePatientModal() {
    patientModal.classList.remove("show");
}

document.getElementById("closeModal")
    .addEventListener("click", closePatientModal);

document.getElementById("doneModal")
    .addEventListener("click", closePatientModal);

patientModal.addEventListener("click", function(event) {
    if (event.target === patientModal) {
        closePatientModal();
    }
});


/* =====================================
   EXPORT PATIENT LIST TO CSV
===================================== */

document.getElementById("exportBtn").addEventListener("click", function() {

    const filtered = getFilteredPatients();

    const headers = [
        "Patient ID", "Name", "Phone", "Email",
        "Last Visit", "Registered", "Status"
    ];

    const rows = filtered.map(patient => [
        patient.id,
        patient.name,
        patient.phone,
        patient.email,
        patient.lastVisit,
        patient.registered,
        patient.status
    ]);

    function csvCell(value) {
        // Protect spreadsheet applications from formula injection.
        let text = String(value);

        if (/^[\s]*[=+\-@\t\r]/.test(text)) {
            text = "'" + text;
        }

        return '"' + text.replace(/"/g, '""') + '"';
    }

    const csv = [headers, ...rows]
        .map(row => row.map(csvCell).join(","))
        .join("\r\n");

    const blob = new Blob(["\uFEFF" + csv], {
        type: "text/csv;charset=utf-8;"
    });

    const url = URL.createObjectURL(blob);
    const link = document.createElement("a");

    link.href = url;
    link.download = "patients-demo.csv";
    document.body.appendChild(link);
    link.click();
    link.remove();

    URL.revokeObjectURL(url);
});


/* =====================================
   SEARCH AND FILTER EVENTS
===================================== */

["patientSearch", "statusFilter", "visitFilter"].forEach(id => {

    const element = document.getElementById(id);

    const eventName = id === "patientSearch" ? "input" : "change";

    element.addEventListener(eventName, function() {
        patientCurrentPage = 1;
        renderPatients();
    });
});


/* =====================================
   SIDEBAR
===================================== */

const menuBtn = document.getElementById("menuBtn");
const sidebar = document.getElementById("sidebar");
const sidebarOverlay = document.getElementById("sidebarOverlay");

function toggleSidebar() {
    sidebar.classList.toggle("open");
    sidebarOverlay.classList.toggle("show");
}

menuBtn.addEventListener("click", toggleSidebar);
sidebarOverlay.addEventListener("click", toggleSidebar);


/* =====================================
   USER DROPDOWN
===================================== */

const userMenuBtn = document.getElementById("userMenuBtn");
const userDropdown = document.getElementById("userDropdown");

userMenuBtn.addEventListener("click", function(event) {
    event.stopPropagation();
    userDropdown.classList.toggle("show");
});

document.addEventListener("click", function(event) {
    if (!userMenuBtn.contains(event.target) &&
        !userDropdown.contains(event.target)) {
        userDropdown.classList.remove("show");
    }
});


/* =====================================
   NAVIGATION
===================================== */

function openPage(page) {
    window.location.href = page;
}


/* =====================================
   GLOBAL SEARCH
===================================== */

const globalSearch = document.getElementById("globalSearch");

globalSearch.addEventListener("input", function() {
    document.getElementById("patientSearch").value = this.value;
    patientCurrentPage = 1;
    renderPatients();
});

document.addEventListener("keydown", function(event) {

    if ((event.ctrlKey || event.metaKey) &&
        event.key.toLowerCase() === "k") {

        event.preventDefault();

        if (globalSearch.offsetParent !== null) {
            globalSearch.focus();
        } else {
            document.getElementById("patientSearch").focus();
        }
    }

    if (event.key === "Escape") {
        sidebar.classList.remove("open");
        sidebarOverlay.classList.remove("show");
        userDropdown.classList.remove("show");
        closePatientModal();
    }
});


/* =====================================
   INITIAL LOAD
===================================== */

renderPatients();
