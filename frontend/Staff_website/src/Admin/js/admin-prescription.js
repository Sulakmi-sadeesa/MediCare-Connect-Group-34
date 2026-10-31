
"use strict";

/* =========================================
   SAMPLE PRESCRIPTION DATA
========================================= */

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

/* =========================================
   STATE
========================================= */

let selectedPrescriptionId = "RX-2026-00186";
let currentPage = 1;
const rowsPerPage = 4;

let toastTimeout = null;

/* =========================================
   ELEMENTS
========================================= */

const searchInput = document.getElementById("prescriptionSearch");
const statusFilter = document.getElementById("statusFilter");
const dateFilter = document.getElementById("dateFilter");
const tableBody = document.getElementById("prescriptionTableBody");
const pagination = document.getElementById("pagination");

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

function getSelectedPrescription() {
    return prescriptions.find(
        item => item.id === selectedPrescriptionId
    );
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
   FILTER PRESCRIPTIONS
========================================= */

function getFilteredPrescriptions() {
    const search = searchInput.value.toLowerCase().trim();
    const status = statusFilter.value;
    const dateRange = dateFilter.value;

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
            (dateRange === "today" && item.issued === "2026-12-08") ||
            (dateRange === "month" && item.issued.startsWith("2026-12"));

        return searchMatch && statusMatch && dateMatch;
    });
}

/* =========================================
   RENDER PRESCRIPTION TABLE
========================================= */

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
                <button class="table-action" data-action="view">
                    View
                </button>

                ${secondaryAction ? `
                    <span> · </span>
                    <button class="table-action" data-action="dispense">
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

    document.getElementById("tableCount").textContent =
        `Showing ${first}–${last} of ${filtered.length} loaded prescriptions`;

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

        if (active) {
            button.classList.add("active");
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

/* =========================================
   SELECT PRESCRIPTION
========================================= */

function selectPrescription(id) {
    selectedPrescriptionId = id;

    renderPrescriptions();
    renderSelectedPrescription();

    document.getElementById("selectedSection").scrollIntoView({
        behavior: "smooth",
        block: "start"
    });
}

/* =========================================
   SELECTED PRESCRIPTION DETAILS
========================================= */

function renderSelectedPrescription() {
    const item = getSelectedPrescription();
    if (!item) return;

    document.getElementById("selectedTitle").textContent =
        `Selected prescription • ${item.id}`;

    document.getElementById("selectedSubtitle").textContent =
        `Illustrative prescription • Issued ${formatDate(item.issued)}, ${item.time}`;

    document.getElementById("selectedPatient").textContent =
        `Patient: ${item.patient} • ${item.patientId}`;

    document.getElementById("selectedDoctor").textContent =
        `Prescriber: ${item.doctor} • ${item.department}`;

    document.getElementById("allergyTitle").textContent =
        `Allergy on record: ${item.allergy}`;

    document.getElementById("clinicianInstructions").textContent =
        `Clinician instructions: ${item.instructions}`;

    const status = document.getElementById("selectedStatus");

    status.className =
        `status-pill ${item.status.toLowerCase()}`;

    status.textContent = `● ${item.status}`;

    renderMedicines(item.medicines);
}

/* =========================================
   MEDICINE TABLE
========================================= */

function renderMedicines(medicines) {
    const medicineTable = document.getElementById("medicineTableBody");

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

/* =========================================
   EXPORT CSV
========================================= */

document.getElementById("exportBtn").addEventListener("click", () => {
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

        // Protect spreadsheet software from formula injection.
        if (/^[=+\-@\t\r]/.test(text)) {
            text = "'" + text;
        }

        return `"${text.replace(/"/g, '""')}"`;
    }

    const csv = [headers, ...rows]
        .map(row => row.map(csvValue).join(","))
        .join("\r\n");

    const blob = new Blob([csv], {
        type: "text/csv;charset=utf-8;"
    });

    const url = URL.createObjectURL(blob);
    const link = document.createElement("a");

    link.href = url;
    link.download = "prescription_records.csv";

    document.body.appendChild(link);
    link.click();
    link.remove();

    URL.revokeObjectURL(url);

    showToast("Loaded prescription records exported.");
});

/* =========================================
   PRINT PRESCRIPTION
========================================= */

document.getElementById("printBtn").addEventListener("click", () => {
    window.print();
});

/* =========================================
   VIEW SIGNED ORIGINAL
========================================= */

document.getElementById("originalBtn").addEventListener("click", () => {
    showToast(
        "No signed prescription PDF is attached to this demo record."
    );
});

/* =========================================
   SEND TO PHARMACY
========================================= */

document.getElementById("pharmacyBtn").addEventListener("click", () => {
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

/* =========================================
   FILTER EVENTS
========================================= */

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

/* =========================================
   INITIALIZE
========================================= */

function initializePage() {
    updateSidebarState();
    renderPrescriptions();
    renderSelectedPrescription();
}

initializePage();
