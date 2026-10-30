
"use strict";

/* =========================================
   DEMO DATA
========================================= */

const appointments = [
    {
        id: "APP-2026-1208-05",
        patient: "Sahan Fernando",
        patientId: "MH-PT-0001",
        doctor: "Dr. Ayesha Fernando",
        date: "2026-12-08",
        time: "09:30",
        status: "Confirmed"
    },
    {
        id: "APP-2026-1208-06",
        patient: "Dilini Perera",
        patientId: "MH-PT-0002",
        doctor: "Dr. Nimesha Perera",
        date: "2026-12-08",
        time: "09:45",
        status: "Waiting"
    },
    {
        id: "APP-2026-1208-07",
        patient: "Nuwan Silva",
        patientId: "MH-PT-0003",
        doctor: "Dr. Nimesha Perera",
        date: "2026-12-08",
        time: "10:00",
        status: "Confirmed"
    },
    {
        id: "APP-2026-1208-08",
        patient: "Amal Jayasinghe",
        patientId: "MH-PT-0004",
        doctor: "Dr. Ayesha Fernando",
        date: "2026-12-08",
        time: "10:15",
        status: "Confirmed"
    },
    {
        id: "APP-2026-1208-01",
        patient: "Kumari Wijesinghe",
        patientId: "MH-PT-0006",
        doctor: "Dr. Nimesha Perera",
        date: "2026-12-08",
        time: "09:00",
        status: "Completed"
    },
    {
        id: "APP-2026-1208-09",
        patient: "Ravindu De Silva",
        patientId: "MH-PT-0005",
        doctor: "Dr. Chamara Silva",
        date: "2026-12-08",
        time: "16:00",
        status: "Confirmed"
    },
    {
        id: "APP-2026-1208-10",
        patient: "Ishara Gunawardena",
        patientId: "MH-PT-2486",
        doctor: "Dr. Ayesha Fernando",
        date: "2026-12-08",
        time: "11:00",
        status: "Cancelled"
    },
    {
        id: "APP-2026-1209-01",
        patient: "Tharindu Senanayake",
        patientId: "MH-PT-2485",
        doctor: "Dr. Nimesha Perera",
        date: "2026-12-09",
        time: "10:00",
        status: "Confirmed"
    }
];

/* =========================================
   STATE
========================================= */

const referenceDate = new Date(2026, 11, 8);

let selectedDate = "2026-12-08";
let calendarYear = 2026;
let calendarMonth = 11;
let currentPage = 1;
let selectedAppointmentId = "APP-2026-1208-05";

const rowsPerPage = 5;

/* =========================================
   ELEMENTS
========================================= */

const sidebarToggle = document.getElementById("sidebarToggle");
const sidebarOverlay = document.getElementById("sidebarOverlay");

const appointmentSearch = document.getElementById("appointmentSearch");
const doctorFilter = document.getElementById("doctorFilter");
const statusFilter = document.getElementById("statusFilter");

const appointmentTableBody = document.getElementById("appointmentTableBody");
const pagination = document.getElementById("pagination");

const recordDate = document.getElementById("recordDate");
const recordDateBtn = document.getElementById("recordDateBtn");

const rescheduleForm = document.getElementById("rescheduleForm");
const rescheduleDoctor = document.getElementById("rescheduleDoctor");
const newDate = document.getElementById("newDate");
const newTime = document.getElementById("newTime");
const rescheduleReason = document.getElementById("rescheduleReason");
const formMessage = document.getElementById("formMessage");

const createModal = document.getElementById("createModal");

/* =========================================
   SIDEBAR
========================================= */

function isMobileLayout() {
    return window.matchMedia("(max-width:1050px)").matches;
}

function updateSidebarButton() {
    const expanded = isMobileLayout()
        ? document.body.classList.contains("sidebar-open")
        : !document.body.classList.contains("sidebar-collapsed");

    sidebarToggle.setAttribute("aria-expanded", String(expanded));
}

function closeSidebar() {
    document.body.classList.remove("sidebar-open");
    updateSidebarButton();
}

sidebarToggle.addEventListener("click", () => {
    if (isMobileLayout()) {
        document.body.classList.toggle("sidebar-open");
    } else {
        document.body.classList.toggle("sidebar-collapsed");
    }
    updateSidebarButton();
});

sidebarOverlay.addEventListener("click", closeSidebar);

window.addEventListener("resize", () => {
    if (isMobileLayout()) {
        document.body.classList.remove("sidebar-collapsed");
    } else {
        document.body.classList.remove("sidebar-open");
    }
    updateSidebarButton();
});

document.addEventListener("keydown", event => {
    if (event.key === "Escape") {
        closeSidebar();
        closeCreateModal();
    }

    if ((event.ctrlKey || event.metaKey) &&
        event.key.toLowerCase() === "k") {
        event.preventDefault();
        appointmentSearch.focus();
    }
});

/* =========================================
   UTILITIES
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

function parseLocalDate(value) {
    const [year, month, day] = value.split("-").map(Number);
    return new Date(year, month - 1, day);
}

function toISODate(date) {
    const year = date.getFullYear();
    const month = String(date.getMonth() + 1).padStart(2, "0");
    const day = String(date.getDate()).padStart(2, "0");
    return `${year}-${month}-${day}`;
}

function formatDate(value) {
    return parseLocalDate(value).toLocaleDateString("en-GB", {
        day: "2-digit",
        month: "short",
        year: "numeric"
    });
}

function formatTime(value) {
    const [hours, minutes] = value.split(":").map(Number);
    return `${String(hours % 12 || 12).padStart(2, "0")}:${String(minutes).padStart(2, "0")} ${hours >= 12 ? "PM" : "AM"}`;
}

/* =========================================
   CALENDAR
========================================= */

function renderCalendar() {
    const calendarDays = document.getElementById("calendarDays");
    const monthLabel = document.getElementById("calendarMonth");

    calendarDays.innerHTML = "";

    const firstDay = new Date(calendarYear, calendarMonth, 1);
    const startOffset = (firstDay.getDay() + 6) % 7;

    const monthTitle = firstDay.toLocaleDateString("en-GB", {
        month: "long",
        year: "numeric"
    });

    monthLabel.textContent = monthTitle;
    document.getElementById("calendarSubtitle").textContent =
        `${monthTitle} • Choose a booking date`;

    for (let index = 0; index < 42; index++) {
        const date = new Date(
            calendarYear,
            calendarMonth,
            index - startOffset + 1
        );

        const dateValue = toISODate(date);
        const button = document.createElement("button");

        button.type = "button";
        button.textContent = date.getDate();

        if (date.getMonth() !== calendarMonth) {
            button.classList.add("outside");
        }

        if (dateValue === selectedDate) {
            button.classList.add("selected");
            button.setAttribute("aria-pressed", "true");
        }

        button.addEventListener("click", () => {
            selectDate(dateValue);
        });

        calendarDays.appendChild(button);
    }
}

function selectDate(value) {
    selectedDate = value;

    const date = parseLocalDate(value);
    calendarYear = date.getFullYear();
    calendarMonth = date.getMonth();

    recordDate.value = value;
    document.getElementById("recordDateLabel").textContent =
        formatDate(value);

    currentPage = 1;
    renderCalendar();
    renderAppointments();
}

document.getElementById("prevMonth").addEventListener("click", () => {
    const date = new Date(calendarYear, calendarMonth - 1, 1);
    calendarYear = date.getFullYear();
    calendarMonth = date.getMonth();
    renderCalendar();
});

document.getElementById("nextMonth").addEventListener("click", () => {
    const date = new Date(calendarYear, calendarMonth + 1, 1);
    calendarYear = date.getFullYear();
    calendarMonth = date.getMonth();
    renderCalendar();
});

recordDateBtn.addEventListener("click", () => {
    if (typeof recordDate.showPicker === "function") {
        recordDate.showPicker();
    } else {
        recordDate.focus();
        recordDate.click();
    }
});

recordDate.addEventListener("change", () => {
    if (recordDate.value) selectDate(recordDate.value);
});

/* =========================================
   FILTER APPOINTMENTS
========================================= */

function getFilteredAppointments() {
    const search = appointmentSearch.value.toLowerCase().trim();
    const doctor = doctorFilter.value;
    const status = statusFilter.value;

    return appointments.filter(item => {
        const matchesDate = item.date === selectedDate;

        const matchesSearch =
            item.patient.toLowerCase().includes(search) ||
            item.patientId.toLowerCase().includes(search) ||
            item.id.toLowerCase().includes(search) ||
            item.doctor.toLowerCase().includes(search);

        const matchesDoctor =
            doctor === "all" || item.doctor === doctor;

        const matchesStatus =
            status === "all" || item.status === status;

        return matchesDate &&
               matchesSearch &&
               matchesDoctor &&
               matchesStatus;
    });
}

/* =========================================
   RENDER TABLE
========================================= */

function renderAppointments() {
    const filtered = getFilteredAppointments();
    const totalPages = Math.max(
        1,
        Math.ceil(filtered.length / rowsPerPage)
    );

    currentPage = Math.min(currentPage, totalPages);

    const startIndex = (currentPage - 1) * rowsPerPage;
    const pageItems = filtered.slice(
        startIndex,
        startIndex + rowsPerPage
    );

    appointmentTableBody.innerHTML = "";

    if (!pageItems.length) {
        appointmentTableBody.innerHTML = `
            <tr>
                <td colspan="6" style="text-align:center;padding:25px">
                    No appointments found for this date.
                </td>
            </tr>
        `;
    }

    pageItems.forEach(item => {
        const row = document.createElement("tr");

        const statusClass = item.status.toLowerCase()
            .replace(/\s+/g, "-");

        let actions = "";

        if (item.status === "Completed") {
            actions = `
                <button class="table-action" data-action="view">
                    View details
                </button>
            `;
        } else if (item.status === "Cancelled") {
            actions = `
                <button class="table-action" data-action="view">
                    View details
                </button>
            `;
        } else if (item.status === "Waiting") {
            actions = `
                <button class="table-action" data-action="view">
                    View
                </button>
                <span>·</span>
                <button class="table-action" data-action="reschedule">
                    Reschedule
                </button>
            `;
        } else {
            actions = `
                <button class="table-action" data-action="reschedule">
                    Reschedule
                </button>
                <span>·</span>
                <button class="table-action" data-action="cancel">
                    Cancel
                </button>
            `;
        }

        row.innerHTML = `
            <td>${escapeHTML(item.id)}</td>
            <td>
                <span class="patient-name">
                    ${escapeHTML(item.patient)}
                </span>
                <span class="patient-id">
                    ${escapeHTML(item.patientId)}
                </span>
            </td>
            <td>${escapeHTML(item.doctor)}</td>
            <td>${escapeHTML(formatDate(item.date))} • ${escapeHTML(item.time)}</td>
            <td>
                <span class="status ${statusClass}">
                    ${escapeHTML(item.status)}
                </span>
            </td>
            <td>
                <div class="action-group">${actions}</div>
            </td>
        `;

        row.querySelectorAll("[data-action]").forEach(button => {
            button.addEventListener("click", () => {
                const action = button.dataset.action;

                if (action === "reschedule") {
                    selectAppointment(item.id);
                } else if (action === "cancel") {
                    cancelAppointment(item.id);
                } else {
                    viewAppointment(item.id);
                }
            });
        });

        appointmentTableBody.appendChild(row);
    });

    const first = filtered.length ? startIndex + 1 : 0;
    const last = Math.min(startIndex + rowsPerPage, filtered.length);

    document.getElementById("tableCount").textContent =
        `Showing ${first}–${last} of ${filtered.length} appointments`;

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
            renderAppointments();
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
   SELECT APPOINTMENT
========================================= */

function selectAppointment(id, scroll = true) {
    const item = appointments.find(appointment => appointment.id === id);
    if (!item) return;

    selectedAppointmentId = id;

    document.getElementById("selectedAppointment").textContent =
        `Selected: ${item.patient} • ${item.id}`;

    rescheduleDoctor.value = item.doctor;

    const nextDate = parseLocalDate(item.date);
    nextDate.setDate(nextDate.getDate() + 1);

    newDate.value = toISODate(nextDate);
    newTime.value = "10:00";
    rescheduleReason.value = "Patient requested change";

    formMessage.textContent = "";
    formMessage.classList.remove("error");

    if (scroll) {
        document.querySelector(".reschedule-card").scrollIntoView({
            behavior: "smooth",
            block: "start"
        });
    }
}

/* =========================================
   RESCHEDULE
========================================= */

rescheduleForm.addEventListener("submit", event => {
    event.preventDefault();

    const item = appointments.find(
        appointment => appointment.id === selectedAppointmentId
    );

    if (!item) {
        showFormMessage("Please select an appointment.", true);
        return;
    }

    if (item.status === "Completed" || item.status === "Cancelled") {
        showFormMessage("This appointment cannot be rescheduled.", true);
        return;
    }

    if (!newDate.value || !newTime.value || !rescheduleDoctor.value) {
        showFormMessage("Please complete all required fields.", true);
        return;
    }

    item.doctor = rescheduleDoctor.value;
    item.date = newDate.value;
    item.time = newTime.value;
    item.status = "Confirmed";

    showFormMessage(
        "Appointment rescheduled successfully (demo only).",
        false
    );

    selectDate(item.date);
});

function showFormMessage(message, error) {
    formMessage.textContent = message;
    formMessage.classList.toggle("error", error);
}

document.getElementById("cancelReschedule").addEventListener(
    "click",
    () => selectAppointment(selectedAppointmentId, false)
);

/* =========================================
   CANCEL APPOINTMENT
========================================= */

function cancelAppointment(id) {
    const item = appointments.find(appointment => appointment.id === id);
    if (!item) return;

    const confirmed = confirm(
        `Cancel appointment ${item.id} for ${item.patient}?`
    );

    if (!confirmed) return;

    item.status = "Cancelled";
    renderAppointments();

    alert("Appointment cancelled (demo only).");
}

/* =========================================
   VIEW DETAILS
========================================= */

function viewAppointment(id) {
    const item = appointments.find(appointment => appointment.id === id);
    if (!item) return;

    alert(
        `Appointment: ${item.id}\n` +
        `Patient: ${item.patient}\n` +
        `Doctor: ${item.doctor}\n` +
        `Date: ${formatDate(item.date)}\n` +
        `Time: ${formatTime(item.time)}\n` +
        `Status: ${item.status}`
    );
}

/* =========================================
   CREATE APPOINTMENT MODAL
========================================= */

function openCreateModal() {
    createModal.classList.add("show");
    createModal.setAttribute("aria-hidden", "false");

    document.getElementById("createDate").value = selectedDate;
    document.getElementById("createPatient").focus();
}

function closeCreateModal() {
    createModal.classList.remove("show");
    createModal.setAttribute("aria-hidden", "true");
}

document.getElementById("createAppointmentBtn").addEventListener(
    "click",
    openCreateModal
);

document.getElementById("closeModal").addEventListener(
    "click",
    closeCreateModal
);

document.getElementById("modalCancel").addEventListener(
    "click",
    closeCreateModal
);

createModal.addEventListener("click", event => {
    if (event.target === createModal) {
        closeCreateModal();
    }
});

/* =========================================
   CREATE APPOINTMENT
========================================= */

document.getElementById("createForm").addEventListener(
    "submit",
    event => {
        event.preventDefault();

        const patient = document.getElementById("createPatient").value.trim();
        const patientId = document.getElementById("createPatientId").value.trim();
        const doctor = document.getElementById("createDoctor").value;
        const date = document.getElementById("createDate").value;
        const time = document.getElementById("createTime").value;

        if (!patient || !patientId || !doctor || !date || !time) {
            alert("Please complete all required fields.");
            return;
        }

        const dateCode = date.replaceAll("-", "").slice(2);

        const existingNumbers = appointments
            .filter(item => item.id.startsWith(`APP-${dateCode}-`))
            .map(item => Number(item.id.split("-").at(-1)));

        const nextNumber = Math.max(0, ...existingNumbers) + 1;

        const id = `APP-${dateCode}-${String(nextNumber).padStart(2, "0")}`;

        appointments.push({
            id,
            patient,
            patientId,
            doctor,
            date,
            time,
            status: "Confirmed"
        });

        document.getElementById("createForm").reset();

        closeCreateModal();
        selectDate(date);

        alert("Appointment created successfully (demo only).");
    }
);

/* =========================================
   FILTER EVENTS
========================================= */

appointmentSearch.addEventListener("input", () => {
    currentPage = 1;
    renderAppointments();
});

doctorFilter.addEventListener("change", () => {
    currentPage = 1;
    renderAppointments();
});

statusFilter.addEventListener("change", () => {
    currentPage = 1;
    renderAppointments();
});

/* =========================================
   INITIALIZE
========================================= */

function initializePage() {
    recordDate.value = selectedDate;
    document.getElementById("recordDateLabel").textContent =
        formatDate(selectedDate);

    renderCalendar();
    renderAppointments();
    selectAppointment(selectedAppointmentId, false);
    updateSidebarButton();
}

initializePage();
