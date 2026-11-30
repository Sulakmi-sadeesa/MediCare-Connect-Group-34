
"use strict";

const patients = [];

let patientCurrentPage = 1;
const patientsPerPage = 6;
const today = new Date().toISOString().slice(0, 10);

function formatDate(dateString) {
    const date = new Date(dateString + "T12:00:00");

    return date.toLocaleDateString("en-GB", {
        day: "2-digit",
        month: "short",
        year: "numeric"
    });
}

function getFilteredPatients() {
    const search = document.getElementById("patientSearch")
        .value.toLowerCase().trim();

    const status = document.getElementById("statusFilter").value;
    const visit = document.getElementById("visitFilter").value;
    const currentDate = new Date(today + "T12:00:00");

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
                (currentDate - lastVisit) / (1000 * 60 * 60 * 24)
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
        button.type = "button";
        button.addEventListener("click", () => viewPatient(patient.id));

        actionCell.appendChild(button);
        row.appendChild(actionCell);
        tbody.appendChild(row);
    });

    const first = filtered.length === 0 ? 0 : start + 1;
    const last = Math.min(start + patientsPerPage, filtered.length);

    document.getElementById("tableInfo").textContent =
        `Showing ${first}–${last} of ${filtered.length} patients`;

    renderPagination(totalPages);
}

function renderPagination(totalPages) {
    const container = document.getElementById("pagination");
    container.innerHTML = "";

    function addButton(label, page, disabled = false, active = false) {
        const button = document.createElement("button");
        button.type = "button";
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
        addButton(String(page), page, false, page === patientCurrentPage);
    }

    addButton("›", patientCurrentPage + 1, patientCurrentPage === totalPages);
}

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
    if (event.target === patientModal) closePatientModal();
});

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

    setTimeout(() => URL.revokeObjectURL(url), 1000);
});

["patientSearch", "statusFilter", "visitFilter"].forEach(id => {
    const element = document.getElementById(id);
    const eventName = id === "patientSearch" ? "input" : "change";

    element.addEventListener(eventName, function() {
        patientCurrentPage = 1;
        renderPatients();
    });
});

function openPage(page) {
    window.location.href = page;
}

function setupNavbarEvents() {
    const userMenuBtn = document.getElementById("userMenuBtn");
    const userDropdown = document.getElementById("userDropdown");
    const globalSearch = document.getElementById("globalSearch");

    if (userMenuBtn && userDropdown && !userMenuBtn.dataset.patientReady) {
        userMenuBtn.dataset.patientReady = "true";

        userMenuBtn.addEventListener("click", event => {
            event.stopPropagation();
            userDropdown.classList.toggle("show");
        });

        document.addEventListener("click", event => {
            if (!userMenuBtn.contains(event.target) &&
                !userDropdown.contains(event.target)) {
                userDropdown.classList.remove("show");
            }
        });
    }

    if (globalSearch && !globalSearch.dataset.patientReady) {
        globalSearch.dataset.patientReady = "true";

        globalSearch.addEventListener("input", () => {
            document.getElementById("patientSearch").value = globalSearch.value;
            patientCurrentPage = 1;
            renderPatients();
        });
    }
}

document.addEventListener("adminComponentsReady", setupNavbarEvents);
setupNavbarEvents();

document.addEventListener("keydown", event => {
    if ((event.ctrlKey || event.metaKey) &&
        event.key.toLowerCase() === "k") {

        event.preventDefault();

        const globalSearch = document.getElementById("globalSearch");

        if (globalSearch && globalSearch.offsetParent !== null) {
            globalSearch.focus();
        } else {
            document.getElementById("patientSearch").focus();
        }
    }

    if (event.key === "Escape") {
        const userDropdown = document.getElementById("userDropdown");

        if (userDropdown) {
            userDropdown.classList.remove("show");
        }

        closePatientModal();
    }
});

renderPatients();
