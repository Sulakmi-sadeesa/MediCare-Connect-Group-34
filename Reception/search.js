
// ============================================
// MEDICARE CONNECT - PATIENT SEARCH
// Frontend demonstration with sample records
// ============================================

// SAMPLE PATIENT DATA
// Replace this with data from Spring Boot API.

const patients = [
    {
        id: "MH-PT-0001",
        name: "Sahan Fernando",
        phone: "+94 77 234 5601",
        email: "sahan.f@example.com",
        dob: "1994-05-14",
        nic: "",
        lastVisit: "2026-11-06",
        status: "Active",
        checkedIn: false
    },
    {
        id: "MH-PT-0002",
        name: "Dilini Perera",
        phone: "+94 71 234 5602",
        email: "dilini.p@example.com",
        dob: "1996-02-11",
        nic: "",
        lastVisit: "2026-12-07",
        status: "Active",
        checkedIn: true
    },
    {
        id: "MH-PT-0003",
        name: "Nuwan Silva",
        phone: "+94 76 234 5603",
        email: "nuwan.s@example.com",
        dob: "1989-03-03",
        nic: "",
        lastVisit: "2026-12-07",
        status: "Active",
        checkedIn: true
    },
    {
        id: "MH-PT-0004",
        name: "Amali Jayasinghe",
        phone: "+94 77 234 5604",
        email: "amali.j@example.com",
        dob: "1992-06-19",
        nic: "",
        lastVisit: "2026-12-06",
        status: "Active",
        checkedIn: false
    },
    {
        id: "MH-PT-0005",
        name: "Ravindu De Silva",
        phone: "+94 70 234 5605",
        email: "ravindu.d@example.com",
        dob: "1985-01-08",
        nic: "",
        lastVisit: "2026-12-02",
        status: "Inactive",
        checkedIn: false
    },
    {
        id: "MH-PT-0006",
        name: "Kumari Wijesinghe",
        phone: "+94 71 234 5606",
        email: "kumari.w@example.com",
        dob: "1968-10-16",
        nic: "",
        lastVisit: "2026-12-01",
        status: "Active",
        checkedIn: false
    }
];

// ============================================
// STATE
// ============================================

let currentPage = 1;
const pageSize = 6;

// Screenshot's illustrative reference date.
// In production, use clinic-local current date.
const referenceDate = new Date("2026-12-08T12:00:00");

const searchInput =
    document.getElementById("patientSearchInput");

const statusFilter =
    document.getElementById("statusFilter");

const visitFilter =
    document.getElementById("visitFilter");

const tableBody =
    document.getElementById("patientTableBody");

// ============================================
// FORMAT DATE
// ============================================

function formatDate(dateString) {
    if (!dateString) return "—";

    const [year, month, day] = dateString.split("-").map(Number);

    const date = new Date(year, month - 1, day);

    return date.toLocaleDateString("en-GB", {
        day: "2-digit",
        month: "short",
        year: "numeric"
    });
}

// ============================================
// SEARCH AND FILTER
// ============================================

function normalizeText(value) {
    return String(value || "")
        .toLowerCase()
        .replace(/[\s()-]/g, "");
}

function getFilteredPatients() {
    const query = normalizeText(searchInput.value);
    const status = statusFilter.value;
    const visitDays = visitFilter.value;

    return patients.filter(patient => {

        const searchFields = [
            patient.name,
            patient.id,
            patient.phone,
            patient.email,
            patient.nic
        ];

        const matchesSearch =
            !query ||
            searchFields.some(value =>
                normalizeText(value).includes(query)
            );

        const matchesStatus =
            status === "all" || patient.status === status;

        let matchesVisit = true;

        if (visitDays !== "all") {
            const lastVisit = new Date(
                patient.lastVisit + "T12:00:00"
            );

            const difference =
                (referenceDate - lastVisit) /
                (1000 * 60 * 60 * 24);

            matchesVisit =
                difference >= 0 &&
                difference <= Number(visitDays);
        }

        return matchesSearch && matchesStatus && matchesVisit;
    });
}

// ============================================
// CREATE TABLE CELLS SAFELY
// ============================================

function createCell(row, text, className = "") {
    const cell = document.createElement("td");
    cell.textContent = text;

    if (className) cell.className = className;

    row.appendChild(cell);
    return cell;
}

function createTwoLineCell(row, first, second) {
    const cell = document.createElement("td");

    const title = document.createElement("strong");
    title.textContent = first;

    const subtitle = document.createElement("small");
    subtitle.textContent = second;

    cell.append(title, subtitle);
    row.appendChild(cell);

    return cell;
}

function createAction(cell, label, callback) {
    const button = document.createElement("button");
    button.type = "button";
    button.className = "table-action";
    button.textContent = label;
    button.addEventListener("click", callback);

    cell.appendChild(button);
    return button;
}

// ============================================
// RENDER PATIENT TABLE
// ============================================

function renderPatients() {
    const filtered = getFilteredPatients();

    const totalPages = Math.max(
        1,
        Math.ceil(filtered.length / pageSize)
    );

    if (currentPage > totalPages) {
        currentPage = totalPages;
    }

    const start = (currentPage - 1) * pageSize;
    const pagePatients = filtered.slice(start, start + pageSize);

    tableBody.replaceChildren();

    if (pagePatients.length === 0) {
        const row = document.createElement("tr");
        const cell = document.createElement("td");

        cell.colSpan = 6;
        cell.className = "empty-state";
        cell.textContent =
            "No matching patients found. Try another identifier.";

        row.appendChild(cell);
        tableBody.appendChild(row);
    }

    pagePatients.forEach(patient => {
        const row = document.createElement("tr");

        createTwoLineCell(row, patient.name, patient.id);

        createTwoLineCell(
            row,
            patient.phone,
            patient.email
        );

        createCell(row, formatDate(patient.lastVisit));
        createCell(row, formatDate(patient.dob));

        const statusCell = document.createElement("td");
        const statusSpan = document.createElement("span");

        statusSpan.className =
            "status " + patient.status.toLowerCase();

        statusSpan.textContent = patient.status;

        statusCell.appendChild(statusSpan);
        row.appendChild(statusCell);

        const actionsCell = document.createElement("td");

        createAction(actionsCell, "View", () => {
            openPatient(patient.id);
        });

        if (patient.status === "Active") {
            actionsCell.append(" · ");

            createAction(actionsCell, "Book", () => {
                bookPatient(patient.id);
            });

            const secondLine = document.createElement("div");
            secondLine.className = "action-line";

            if (patient.checkedIn) {
                secondLine.textContent = "Already checked in";
                secondLine.style.color = "#2861f0";
            } else {
                createAction(secondLine, "Check in", () => {
                    checkInPatient(patient.id);
                });
            }

            actionsCell.appendChild(secondLine);
        } else {
            const secondLine = document.createElement("div");
            secondLine.className = "action-line";

            createAction(secondLine, "Verify with records", () => {
                showToast(
                    "Inactive patient: contact the records team before proceeding."
                );
            });

            actionsCell.appendChild(secondLine);
        }

        row.appendChild(actionsCell);
        tableBody.appendChild(row);
    });

    updateResults(filtered.length, start, pagePatients.length);
    renderPagination(totalPages);
}

// ============================================
// RESULTS COUNTER
// ============================================

function updateResults(total, start, shown) {
    document.getElementById("resultCount").textContent = total;

    const hasFilter =
        searchInput.value.trim() !== "" ||
        statusFilter.value !== "all" ||
        visitFilter.value !== "all";

    document.getElementById("resultDescription").textContent =
        hasFilter
            ? "Matching sample patient records"
            : "Recent patients • No search applied";

    const displayStart = shown === 0 ? 0 : start + 1;
    const displayEnd = start + shown;

    document.getElementById("paginationInfo").textContent =
        `Showing ${displayStart}–${displayEnd} of ${total} sample patients`;
}

// ============================================
// PAGINATION
// ============================================

function renderPagination(totalPages) {
    const pagination = document.getElementById("pagination");
    pagination.replaceChildren();

    function addButton(label, page, disabled, active = false) {
        const button = document.createElement("button");

        button.type = "button";
        button.className = "page-btn" + (active ? " active" : "");
        button.textContent = label;
        button.disabled = disabled;

        button.addEventListener("click", () => {
            currentPage = page;
            renderPatients();
        });

        pagination.appendChild(button);
    }

    addButton("‹", currentPage - 1, currentPage === 1);

    for (let page = 1; page <= totalPages; page++) {
        addButton(
            String(page),
            page,
            false,
            page === currentPage
        );
    }

    addButton(
        "›",
        currentPage + 1,
        currentPage === totalPages
    );
}

// ============================================
// PATIENT ACTIONS
// ============================================

function openPatient(patientId) {
    window.location.href =
        "patient_profile.html?id=" +
        encodeURIComponent(patientId);
}

function bookPatient(patientId) {
    window.location.href =
        "book_appointment.html?patientId=" +
        encodeURIComponent(patientId);
}

function checkInPatient(patientId) {
    const patient = patients.find(p => p.id === patientId);

    if (!patient) return;

    if (patient.status !== "Active") {
        showToast("Inactive patient cannot be checked in.");
        return;
    }

    if (patient.checkedIn) {
        showToast("This patient is already checked in.");
        return;
    }

    // Frontend demo only.
    // Production check-in must be saved through the backend.

    const confirmed = confirm(
        `Check in ${patient.name} (${patient.id})?\n\n` +
        "This will only update the current demo page."
    );

    if (!confirmed) return;

    patient.checkedIn = true;
    renderPatients();

    showToast(patient.name + " checked in (demo only).");
}

// ============================================
// TOAST
// ============================================

function showToast(message) {
    const toast = document.getElementById("toast");

    toast.textContent = message;
    toast.classList.add("show");

    clearTimeout(showToast.timer);

    showToast.timer = setTimeout(() => {
        toast.classList.remove("show");
    }, 3500);
}

// ============================================
// SEARCH EVENTS
// ============================================

[searchInput, statusFilter, visitFilter].forEach(element => {
    element.addEventListener("input", () => {
        currentPage = 1;
        renderPatients();
    });

    element.addEventListener("change", () => {
        currentPage = 1;
        renderPatients();
    });
});

// ============================================
// SIDEBAR
// ============================================

document.getElementById("menuToggle")
    .addEventListener("click", () => {
        if (window.innerWidth <= 900) {
            document.body.classList.toggle("sidebar-open");
        } else {
            document.body.classList.toggle("sidebar-collapsed");
        }
    });

document.getElementById("sidebarOverlay")
    .addEventListener("click", () => {
        document.body.classList.remove("sidebar-open");
    });

window.addEventListener("resize", () => {
    if (window.innerWidth > 900) {
        document.body.classList.remove("sidebar-open");
    }
});

// ============================================
// GLOBAL SEARCH
// ============================================

const globalSearch = document.getElementById("globalSearch");

globalSearch.addEventListener("keydown", event => {
    if (event.key === "Enter") {
        event.preventDefault();

        searchInput.value = globalSearch.value;
        currentPage = 1;
        renderPatients();

        searchInput.scrollIntoView({
            behavior: "smooth",
            block: "center"
        });
    }
});

document.addEventListener("keydown", event => {
    if (
        (event.ctrlKey || event.metaKey) &&
        event.key.toLowerCase() === "k"
    ) {
        event.preventDefault();
        globalSearch.focus();
    }
});

// ============================================
// NOTIFICATIONS
// ============================================

document.getElementById("notificationButton")
    .addEventListener("click", () => {
        showToast("No new reception notifications in this demo.");
    });

// ============================================
// INITIAL LOAD
// ============================================

// Supports navigation from another page using ?q=
const params = new URLSearchParams(window.location.search);

if (params.has("q")) {
    searchInput.value = params.get("q");
}

renderPatients();
