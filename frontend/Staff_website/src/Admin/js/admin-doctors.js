
"use strict";

/* =========================================
   SAMPLE DOCTOR DATA
   Replace with backend API data later.
========================================= */

let doctors = [
    {
        id: "MH-DR-0001",
        name: "Dr. Ayesha Fernando",
        specialty: "Cardiologist",
        department: "Cardiology",
        schedule: "09:00–12:00",
        room: "Room 04",
        status: "Active"
    },
    {
        id: "MH-DR-0002",
        name: "Dr. Nimesha Perera",
        specialty: "General Physician",
        department: "General Medicine",
        schedule: "09:00–13:00",
        room: "Room 02",
        status: "Active"
    },
    {
        id: "MH-DR-0003",
        name: "Dr. Chamara Silva",
        specialty: "General Physician",
        department: "General Medicine",
        schedule: "16:00–20:00",
        room: "Room 03",
        status: "Active"
    },
    {
        id: "MH-DR-0004",
        name: "Dr. Isuri Jayawardena",
        specialty: "Pathologist",
        department: "Laboratory",
        schedule: "08:00–14:00",
        room: "Laboratory",
        status: "Active"
    },
    {
        id: "MH-DR-0005",
        name: "Dr. Ruwan Senanayake",
        specialty: "Dental Surgeon",
        department: "Dental Care",
        schedule: "10:00–15:00",
        room: "Room 05",
        status: "Active"
    },
    {
        id: "MH-DR-0006",
        name: "Dr. Malithi De Silva",
        specialty: "Paediatrician",
        department: "Paediatrics",
        schedule: "On leave",
        room: "Returns 12 Dec",
        status: "Inactive"
    },
    {
        id: "MH-DR-0007",
        name: "Dr. Kavindu Perera",
        specialty: "Cardiologist",
        department: "Cardiology",
        schedule: "08:00–12:00",
        room: "Room 06",
        status: "Active"
    },
    {
        id: "MH-DR-0008",
        name: "Dr. Sachini Silva",
        specialty: "General Physician",
        department: "General Medicine",
        schedule: "14:00–19:00",
        room: "Room 01",
        status: "Active"
    },
    {
        id: "MH-DR-0009",
        name: "Dr. Tharindu Fernando",
        specialty: "Dental Surgeon",
        department: "Dental Care",
        schedule: "09:00–14:00",
        room: "Room 07",
        status: "Active"
    },
    {
        id: "MH-DR-0010",
        name: "Dr. Ishara Gunawardena",
        specialty: "Pathologist",
        department: "Laboratory",
        schedule: "08:00–13:00",
        room: "Laboratory",
        status: "Active"
    },
    {
        id: "MH-DR-0011",
        name: "Dr. Dilshan Jayasinghe",
        specialty: "General Physician",
        department: "General Medicine",
        schedule: "15:00–20:00",
        room: "Room 08",
        status: "Active"
    },
    {
        id: "MH-DR-0012",
        name: "Dr. Anjali Wijesinghe",
        specialty: "Paediatrician",
        department: "Paediatrics",
        schedule: "On leave",
        room: "Returns 15 Dec",
        status: "Inactive"
    }
];

/* =========================================
   ELEMENT REFERENCES
========================================= */

const sidebar = document.getElementById("sidebar");
const overlay = document.getElementById("overlay");
const menuToggle = document.getElementById("menuToggle");

const doctorSearch = document.getElementById("doctorSearch");
const departmentFilter = document.getElementById("departmentFilter");
const statusFilter = document.getElementById("statusFilter");

const tableBody = document.getElementById("doctorTableBody");
const pagination = document.getElementById("pagination");
const paginationInfo = document.getElementById("paginationInfo");

const doctorModal = document.getElementById("doctorModal");
const doctorForm = document.getElementById("doctorForm");

let currentPage = 1;
const doctorsPerPage = 6;

/* =========================================
   SIDEBAR
========================================= */

function toggleSidebar() {
    const isOpen = sidebar.classList.toggle("open");
    overlay.classList.toggle("show", isOpen);
    menuToggle.setAttribute("aria-expanded", String(isOpen));
}

function closeSidebar() {
    sidebar.classList.remove("open");
    overlay.classList.remove("show");
    menuToggle.setAttribute("aria-expanded", "false");
}

menuToggle.addEventListener("click", toggleSidebar);
overlay.addEventListener("click", closeSidebar);

window.addEventListener("resize", () => {
    if (window.innerWidth > 900) {
        closeSidebar();
    }
});

/* =========================================
   FILTER DOCTORS
========================================= */

function getFilteredDoctors() {
    const search = doctorSearch.value.trim().toLowerCase();
    const department = departmentFilter.value;
    const status = statusFilter.value;

    return doctors.filter(doctor => {
        const matchesSearch =
            doctor.name.toLowerCase().includes(search) ||
            doctor.id.toLowerCase().includes(search) ||
            doctor.specialty.toLowerCase().includes(search);

        const matchesDepartment =
            department === "all" ||
            doctor.department === department;

        const matchesStatus =
            status === "all" ||
            doctor.status === status;

        return matchesSearch && matchesDepartment && matchesStatus;
    });
}

/* =========================================
   SAFE TEXT FOR HTML
========================================= */

function escapeHTML(value) {
    return String(value).replace(/[&<>"']/g, char => ({
        "&": "&amp;",
        "<": "&lt;",
        ">": "&gt;",
        '"': "&quot;",
        "'": "&#39;"
    })[char]);
}

/* =========================================
   DISPLAY DOCTORS
========================================= */

function renderDoctors() {
    const filteredDoctors = getFilteredDoctors();

    const totalPages = Math.max(
        1,
        Math.ceil(filteredDoctors.length / doctorsPerPage)
    );

    currentPage = Math.min(currentPage, totalPages);

    const start = (currentPage - 1) * doctorsPerPage;
    const end = start + doctorsPerPage;

    const pageDoctors = filteredDoctors.slice(start, end);

    if (pageDoctors.length === 0) {
        tableBody.innerHTML = `
            <tr>
                <td colspan="6" style="text-align:center;padding:30px;">
                    No doctors found.
                </td>
            </tr>
        `;
    } else {
        tableBody.innerHTML = pageDoctors.map(doctor => `
            <tr>
                <td>
                    <strong>${escapeHTML(doctor.name)}</strong>
                    <span class="cell-subtitle">${escapeHTML(doctor.id)}</span>
                </td>

                <td>${escapeHTML(doctor.specialty)}</td>

                <td>${escapeHTML(doctor.department)}</td>

                <td>
                    ${escapeHTML(doctor.schedule)}
                    <span class="cell-subtitle">${escapeHTML(doctor.room)}</span>
                </td>

                <td>
                    <span class="status ${doctor.status.toLowerCase()}">
                        ${escapeHTML(doctor.status)}
                    </span>
                </td>

                <td>
                    <button class="action-link"
                        data-action="view"
                        data-id="${escapeHTML(doctor.id)}">View</button>
                    ·
                    <button class="action-link"
                        data-action="edit"
                        data-id="${escapeHTML(doctor.id)}">Edit</button>
                </td>
            </tr>
        `).join("");
    }

    const shownStart = filteredDoctors.length ? start + 1 : 0;
    const shownEnd = Math.min(end, filteredDoctors.length);

    paginationInfo.textContent =
        `Showing ${shownStart}–${shownEnd} of ${filteredDoctors.length} doctors`;

    renderPagination(totalPages);
}

/* =========================================
   PAGINATION
========================================= */

function renderPagination(totalPages) {
    pagination.innerHTML = "";

    const previous = document.createElement("button");
    previous.textContent = "‹";
    previous.disabled = currentPage === 1;
    previous.setAttribute("aria-label", "Previous page");
    previous.addEventListener("click", () => changePage(currentPage - 1));
    pagination.appendChild(previous);

    for (let page = 1; page <= totalPages; page++) {
        const button = document.createElement("button");
        button.textContent = page;
        button.classList.toggle("active", page === currentPage);
        button.setAttribute("aria-label", `Page ${page}`);
        button.addEventListener("click", () => changePage(page));
        pagination.appendChild(button);
    }

    const next = document.createElement("button");
    next.textContent = "›";
    next.disabled = currentPage === totalPages;
    next.setAttribute("aria-label", "Next page");
    next.addEventListener("click", () => changePage(currentPage + 1));
    pagination.appendChild(next);
}

function changePage(page) {
    currentPage = page;
    renderDoctors();
}

/* =========================================
   SEARCH AND FILTER EVENTS
========================================= */

[doctorSearch, departmentFilter, statusFilter].forEach(element => {
    element.addEventListener("input", () => {
        currentPage = 1;
        renderDoctors();
    });
});

/* =========================================
   MODAL FUNCTIONS
========================================= */

function openModal() {
    doctorModal.hidden = false;
    document.body.style.overflow = "hidden";
    document.getElementById("doctorName").focus();
}

function closeModal() {
    doctorModal.hidden = true;
    document.body.style.overflow = "";
}

document.getElementById("addDoctorBtn").addEventListener("click", () => {
    doctorForm.reset();
    document.getElementById("editDoctorId").value = "";
    document.getElementById("modalTitle").textContent = "Add Doctor";
    openModal();
});

document.getElementById("closeModal").addEventListener("click", closeModal);
document.getElementById("cancelModal").addEventListener("click", closeModal);

doctorModal.addEventListener("click", event => {
    if (event.target === doctorModal) {
        closeModal();
    }
});

document.addEventListener("keydown", event => {
    if (event.key === "Escape") {
        closeModal();
        closeSidebar();
    }
});

/* =========================================
   VIEW / EDIT DOCTOR
========================================= */

tableBody.addEventListener("click", event => {
    const button = event.target.closest("button[data-action]");
    if (!button) return;

    const doctor = doctors.find(item => item.id === button.dataset.id);
    if (!doctor) return;

    if (button.dataset.action === "view") {
        alert(
            `Doctor Details\n\n` +
            `Name: ${doctor.name}\n` +
            `ID: ${doctor.id}\n` +
            `Specialty: ${doctor.specialty}\n` +
            `Department: ${doctor.department}\n` +
            `Schedule: ${doctor.schedule}\n` +
            `Location: ${doctor.room}\n` +
            `Status: ${doctor.status}`
        );
        return;
    }

    if (button.dataset.action === "edit") {
        document.getElementById("modalTitle").textContent = "Edit Doctor";
        document.getElementById("editDoctorId").value = doctor.id;
        document.getElementById("doctorName").value = doctor.name;
        document.getElementById("doctorSpecialty").value = doctor.specialty;
        document.getElementById("doctorDepartment").value = doctor.department;
        document.getElementById("doctorSchedule").value = doctor.schedule;
        document.getElementById("doctorRoom").value = doctor.room;
        document.getElementById("doctorStatus").value = doctor.status;
        openModal();
    }
});

/* =========================================
   ADD / UPDATE DOCTOR
========================================= */

doctorForm.addEventListener("submit", event => {
    event.preventDefault();

    const editId = document.getElementById("editDoctorId").value;

    const doctorData = {
        name: document.getElementById("doctorName").value.trim(),
        specialty: document.getElementById("doctorSpecialty").value.trim(),
        department: document.getElementById("doctorDepartment").value,
        schedule: document.getElementById("doctorSchedule").value.trim(),
        room: document.getElementById("doctorRoom").value.trim(),
        status: document.getElementById("doctorStatus").value
    };

    if (editId) {
        const index = doctors.findIndex(doctor => doctor.id === editId);

        if (index !== -1) {
            doctors[index] = {
                ...doctors[index],
                ...doctorData
            };
        }
    } else {
        const highestId = doctors.reduce((highest, doctor) => {
            const number = Number(doctor.id.split("-").pop());
            return Math.max(highest, number || 0);
        }, 0);

        doctors.push({
            id: `MH-DR-${String(highestId + 1).padStart(4, "0")}`,
            ...doctorData
        });
    }

    currentPage = 1;
    renderDoctors();
    closeModal();

    alert(editId ? "Doctor updated successfully!" : "Doctor added successfully!");
});

/* =========================================
   EXPORT DOCTOR DATA AS CSV
========================================= */

document.getElementById("exportBtn").addEventListener("click", () => {
    const filtered = getFilteredDoctors();

    const headers = [
        "Doctor ID",
        "Name",
        "Specialty",
        "Department",
        "Schedule",
        "Room",
        "Status"
    ];

    const rows = filtered.map(doctor => [
        doctor.id,
        doctor.name,
        doctor.specialty,
        doctor.department,
        doctor.schedule,
        doctor.room,
        doctor.status
    ]);

    const escapeCSV = value => {
        const safe = String(value).replace(/^[\s]*[=+\-@\t\r]/, "'$&");
        return `"${safe.replace(/"/g, '""')}"`;
    };

    const csv = [headers, ...rows]
        .map(row => row.map(escapeCSV).join(","))
        .join("\r\n");

    const blob = new Blob(["\uFEFF" + csv], {
        type: "text/csv;charset=utf-8;"
    });

    const url = URL.createObjectURL(blob);
    const link = document.createElement("a");

    link.href = url;
    link.download = "medicare_doctors.csv";
    document.body.appendChild(link);
    link.click();
    link.remove();

    URL.revokeObjectURL(url);
});

/* =========================================
   HEADER ACTIONS
========================================= */

document.getElementById("notificationBtn").addEventListener("click", () => {
    window.location.href = "notifications.html";
});

document.getElementById("globalSearch").addEventListener("keydown", event => {
    if (event.key === "Enter") {
        doctorSearch.value = event.target.value;
        currentPage = 1;
        renderDoctors();
        doctorSearch.focus();
    }
});

/* =========================================
   INITIAL LOAD
========================================= */

renderDoctors();
