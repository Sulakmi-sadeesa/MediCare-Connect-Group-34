
// ======================================
// PATIENT DATA
// ======================================

const patients = [
    {
        time: "10:00",
        order: "US-2026-00128",
        name: "Kumari Wijesinghe",
        id: "MH-PT-0080",
        examination: "Abdominal ultrasound",
        priority: "Routine",
        readiness: "Verified",
        status: "In progress",
        referrer: "Dr. N. Silva",
        room: "01"
    },
    {
        time: "10:30",
        order: "US-2026-00129",
        name: "Amal Jayasinghe",
        id: "MH-PT-0004",
        examination: "Renal ultrasound",
        priority: "Routine",
        readiness: "Ready",
        status: "Waiting",
        referrer: "Dr. Perera",
        room: "02"
    },
    {
        time: "10:45",
        order: "US-2026-00130",
        name: "Malini Dias",
        id: "MH-PT-0038",
        examination: "Abdominal ultrasound",
        priority: "Routine",
        readiness: "Prep pending",
        status: "Waiting",
        referrer: "Dr. Silva",
        room: "01"
    },
    {
        time: "11:00",
        order: "US-2026-00131",
        name: "Nimali Perera",
        id: "MH-PT-0028",
        examination: "Thyroid ultrasound",
        priority: "Routine",
        readiness: "Ready",
        status: "Waiting",
        referrer: "Dr. Fernando",
        room: "03"
    },
    {
        time: "11:15",
        order: "US-2026-00132",
        name: "Saman De Silva",
        id: "MH-PT-0094",
        examination: "Soft-tissue ultrasound",
        priority: "Urgent",
        readiness: "Ready",
        status: "Waiting",
        referrer: "Dr. Silva",
        room: "02"
    },
    {
        time: "11:45",
        order: "US-2026-00133",
        name: "Nuwan Silva",
        id: "MH-PT-0021",
        examination: "Renal ultrasound",
        priority: "Routine",
        readiness: "Not checked in",
        status: "Scheduled",
        referrer: "Dr. Perera",
        room: "01"
    },
    {
        time: "12:00",
        order: "US-2026-00134",
        name: "Kasuni Fernando",
        id: "MH-PT-0045",
        examination: "Pelvic ultrasound",
        priority: "Routine",
        readiness: "Ready",
        status: "Completed",
        referrer: "Dr. Silva",
        room: "03"
    },
    {
        time: "12:15",
        order: "US-2026-00135",
        name: "Ruwan Kumara",
        id: "MH-PT-0065",
        examination: "Abdominal ultrasound",
        priority: "Urgent",
        readiness: "Verified",
        status: "Completed",
        referrer: "Dr. Perera",
        room: "02"
    },
    {
        time: "12:30",
        order: "US-2026-00136",
        name: "Nadeesha Silva",
        id: "MH-PT-0072",
        examination: "Thyroid ultrasound",
        priority: "Routine",
        readiness: "Ready",
        status: "Completed",
        referrer: "Dr. Fernando",
        room: "01"
    },
    {
        time: "13:00",
        order: "US-2026-00137",
        name: "Chamari Perera",
        id: "MH-PT-0056",
        examination: "Renal ultrasound",
        priority: "Routine",
        readiness: "Verified",
        status: "Completed",
        referrer: "Dr. Silva",
        room: "02"
    },
    {
        time: "13:15",
        order: "US-2026-00138",
        name: "Kasun Dias",
        id: "MH-PT-0019",
        examination: "Abdominal ultrasound",
        priority: "Routine",
        readiness: "Ready",
        status: "Completed",
        referrer: "Dr. Perera",
        room: "03"
    },
    {
        time: "13:30",
        order: "US-2026-00139",
        name: "Tharushi Silva",
        id: "MH-PT-0088",
        examination: "Pelvic ultrasound",
        priority: "Urgent",
        readiness: "Not checked in",
        status: "Scheduled",
        referrer: "Dr. Fernando",
        room: "01"
    }
];


// ======================================
// VARIABLES
// ======================================

let selectedPatient = patients[0];
let currentStatus = "All";
let currentPage = 1;

const rowsPerPage = 6;

const worklistBody = document.getElementById("worklistBody");
const searchInput = document.getElementById("searchInput");
const priorityFilter = document.getElementById("priorityFilter");
const dateFilter = document.getElementById("dateFilter");
const emptyMessage = document.getElementById("emptyMessage");


// ======================================
// RENDER PATIENT TABLE
// ======================================

function renderTable() {

    const searchValue = searchInput.value.toLowerCase();
    const priorityValue = priorityFilter.value;

    let filteredPatients = patients.filter(patient => {

        const matchesSearch =
            patient.name.toLowerCase().includes(searchValue) ||
            patient.id.toLowerCase().includes(searchValue) ||
            patient.order.toLowerCase().includes(searchValue);

        const matchesPriority =
            priorityValue === "All" ||
            patient.priority === priorityValue;

        const matchesStatus =
            currentStatus === "All" ||
            patient.status === currentStatus;

        return matchesSearch && matchesPriority && matchesStatus;

    });

    const totalPages = Math.ceil(filteredPatients.length / rowsPerPage);

    if (currentPage > totalPages) {
        currentPage = Math.max(1, totalPages);
    }

    const startIndex = (currentPage - 1) * rowsPerPage;

    const displayedPatients = filteredPatients.slice(
        startIndex,
        startIndex + rowsPerPage
    );

    worklistBody.innerHTML = "";

    emptyMessage.style.display =
        displayedPatients.length === 0 ? "block" : "none";

    displayedPatients.forEach(patient => {

        const row = document.createElement("tr");

        if (selectedPatient.order === patient.order) {
            row.classList.add("selected");
        }

        const priorityClass =
            patient.priority === "Urgent"
                ? "priority-urgent"
                : "priority-routine";

        const readinessClass =
            patient.readiness === "Prep pending"
                ? "readiness-pending"
                : "";

        let actionText = "Open →";

        if (patient.status === "In progress") {
            actionText = "Resume →";
        } else if (patient.status === "Scheduled") {
            actionText = "View →";
        } else if (patient.readiness === "Prep pending") {
            actionText = "Review →";
        }

        row.innerHTML = `
            <td>
                ${patient.time}<br>
                ${patient.order}
            </td>

            <td>
                <span class="patient-name">
                    ${patient.name}
                </span>
                <br>
                <span class="patient-id">
                    ${patient.id}
                </span>
            </td>

            <td>${patient.examination}</td>

            <td>
                <span class="${priorityClass}">
                    ${patient.priority}
                </span>
            </td>

            <td>
                <span class="${readinessClass}">
                    ${patient.readiness}
                </span>
            </td>

            <td>${patient.status}</td>

            <td>
                <button class="action-link">
                    ${actionText}
                </button>
            </td>
        `;

        row.addEventListener("click", () => {
            selectPatient(patient);
        });

        worklistBody.appendChild(row);

    });

    updatePagination(filteredPatients.length, totalPages);

}


// ======================================
// SELECT PATIENT
// ======================================

function selectPatient(patient) {

    selectedPatient = patient;

    document.getElementById("selectedOrder").textContent =
        "Selected: " + patient.order;

    document.getElementById("selectedDetails").innerHTML = `
        ${patient.name} • ${patient.examination}<br>
        Referrer: ${patient.referrer} • Scan room ${patient.room}<br>
        ${patient.readiness === "Verified"
            ? "Identity, preparation and consent verified."
            : "Please review patient preparation and consent."
        }
    `;

    document.getElementById("resumeBtn").textContent =
        patient.status === "In progress"
            ? "Resume examination →"
            : "Open examination →";

    renderTable();
}


// ======================================
// STATUS COUNTS
// ======================================

function updateCounts() {

    const waiting = patients.filter(
        p => p.status === "Waiting"
    ).length;

    const progress = patients.filter(
        p => p.status === "In progress"
    ).length;

    const completed = patients.filter(
        p => p.status === "Completed"
    ).length;

    document.getElementById("allCount").textContent =
        patients.length;

    document.getElementById("waitingCount").textContent =
        waiting;

    document.getElementById("progressCount").textContent =
        progress;

    document.getElementById("completedCount").textContent =
        completed;
}


// ======================================
// STATUS TAB FILTER
// ======================================

document.querySelectorAll(".tab").forEach(tab => {

    tab.addEventListener("click", () => {

        document.querySelectorAll(".tab").forEach(item => {
            item.classList.remove("active");
        });

        tab.classList.add("active");

        currentStatus = tab.dataset.status;

        currentPage = 1;

        renderTable();

    });

});


// ======================================
// SEARCH FILTER
// ======================================

searchInput.addEventListener("input", () => {

    currentPage = 1;

    renderTable();

});


// ======================================
// PRIORITY FILTER
// ======================================

priorityFilter.addEventListener("change", () => {

    currentPage = 1;

    renderTable();

});


// ======================================
// RESET FILTERS
// ======================================

document.getElementById("resetBtn").addEventListener("click", () => {

    searchInput.value = "";

    priorityFilter.value = "All";

    dateFilter.value = "2026-12-08";

    currentStatus = "All";

    currentPage = 1;

    document.querySelectorAll(".tab").forEach(tab => {
        tab.classList.remove("active");
    });

    document.querySelector('[data-status="All"]')
        .classList.add("active");

    renderTable();

});


// ======================================
// PAGINATION
// ======================================

function updatePagination(total, totalPages) {

    const start = total === 0
        ? 0
        : (currentPage - 1) * rowsPerPage + 1;

    const end = Math.min(
        currentPage * rowsPerPage,
        total
    );

    document.getElementById("showingText").textContent =
        `Showing ${start}–${end} of ${total} examinations`;

    const pageControls =
        document.querySelector(".pagination-controls");

    pageControls.querySelectorAll(".page-number").forEach(button => {

        const page = Number(button.dataset.page);

        button.classList.toggle(
            "active",
            page === currentPage
        );

        button.style.display =
            page <= totalPages ? "inline-block" : "none";

    });

    document.getElementById("prevBtn").disabled =
        currentPage <= 1;

    document.getElementById("nextBtn").disabled =
        currentPage >= totalPages;

}

document.getElementById("prevBtn").addEventListener("click", () => {

    if (currentPage > 1) {
        currentPage--;
        renderTable();
    }

});

document.getElementById("nextBtn").addEventListener("click", () => {

    currentPage++;
    renderTable();

});

document.querySelectorAll(".page-number").forEach(button => {

    button.addEventListener("click", () => {

        currentPage = Number(button.dataset.page);

        renderTable();

    });

});


// ======================================
// REFRESH WORKLIST
// ======================================

document.getElementById("refreshBtn").addEventListener("click", () => {

    const button = document.getElementById("refreshBtn");

    button.innerHTML =
        '<i class="fa-solid fa-spinner fa-spin"></i> Refreshing...';

    setTimeout(() => {

        updateCounts();
        renderTable();

        button.innerHTML =
            '<i class="fa-solid fa-rotate"></i> Refresh worklist';

    }, 700);

});


// ======================================
// SIDEBAR MOBILE TOGGLE
// ======================================

const menuToggle = document.getElementById("menuToggle");

const sidebar = document.getElementById("sidebar");

menuToggle.addEventListener("click", () => {

    sidebar.classList.toggle("open");

});


// Close sidebar when clicking outside on mobile

document.addEventListener("click", (event) => {

    if (
        window.innerWidth <= 768 &&
        !sidebar.contains(event.target) &&
        !menuToggle.contains(event.target)
    ) {
        sidebar.classList.remove("open");
    }

});


// ======================================
// ACTION BUTTONS
// ======================================

document.getElementById("resumeBtn").addEventListener("click", () => {

    alert(
        "Selected patient: " +
        selectedPatient.name +
        "\nOrder: " +
        selectedPatient.order
    );

});

document.getElementById("referralBtn").addEventListener("click", () => {

    alert(
        "Referral details for " +
        selectedPatient.name +
        "\nReferrer: " +
        selectedPatient.referrer
    );

});


// ======================================
// INITIALIZE DASHBOARD
// ======================================

updateCounts();

renderTable();
