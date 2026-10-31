
"use strict";

/* =========================================
   DEMO SESSION DATA
========================================= */

const sessions = [
    {
        id: "GM-001",
        department: "General Medicine",
        doctor: "Dr. Nimesha Perera",
        room: "Room 02",
        start: "09:00",
        end: "13:00",
        capacity: 24,
        completed: 6,
        paused: false,
        current: {
            token: 7,
            patient: "Dilini Perera",
            patientId: "MH-PT-0002",
            appointmentId: "APP-2026-1208-06",
            calledAt: "09:42"
        },
        queue: [
            { token: 8, patient: "Nuwan Silva", patientId: "MH-PT-0003", booked: "10:00", checkin: "09:35", wait: 14, status: "Waiting" },
            { token: 9, patient: "Amali Jayasinghe", patientId: "MH-PT-0004", booked: "10:15", checkin: "09:40", wait: 9, status: "Waiting" },
            { token: 10, patient: "Kumari Wijesinghe", patientId: "MH-PT-0006", booked: "10:30", checkin: "09:42", wait: 7, status: "Waiting" },
            { token: 11, patient: "Tharindu Senanayake", patientId: "MH-PT-2485", booked: "Walk-in", checkin: "09:44", wait: 5, status: "Waiting" },
            { token: 12, patient: "Ishara Gunawardena", patientId: "MH-PT-2486", booked: "11:00", checkin: "09:47", wait: 2, status: "Waiting" },
            { token: 13, patient: "Ravindu Fernando", patientId: "MH-PT-2487", booked: "11:15", checkin: "09:48", wait: 1, status: "Waiting" },
            { token: 14, patient: "Sanduni Perera", patientId: "MH-PT-2488", booked: "11:30", checkin: "09:48", wait: 1, status: "Waiting" },
            { token: 15, patient: "Dinesh Silva", patientId: "MH-PT-2489", booked: "11:45", checkin: "09:49", wait: 0, status: "Waiting" }
        ]
    },
    {
        id: "CD-001",
        department: "Cardiology",
        doctor: "Dr. Ayesha Fernando",
        room: "Room 04",
        start: "09:00",
        end: "12:00",
        capacity: 18,
        completed: 3,
        paused: false,
        current: null,
        queue: [
            { token: 4, patient: "Sahan Fernando", patientId: "MH-PT-0001", booked: "10:00", checkin: "09:35", wait: 14, status: "Waiting" },
            { token: 5, patient: "Malith Perera", patientId: "MH-PT-0045", booked: "10:15", checkin: "09:40", wait: 9, status: "Waiting" }
        ]
    },
    {
        id: "GM-002",
        department: "General Medicine",
        doctor: "Dr. Chamara Silva",
        room: "Room 03",
        start: "16:00",
        end: "20:00",
        capacity: 16,
        completed: 0,
        paused: false,
        current: null,
        queue: []
    }
];

/* =========================================
   STATE
========================================= */

let selectedSessionId = "GM-001";
let currentPage = 1;
const rowsPerPage = 5;

const demoClock = "09:49";

/* =========================================
   ELEMENTS
========================================= */

const departmentSelect = document.getElementById("departmentSelect");
const sessionSelect = document.getElementById("sessionSelect");

const queueSearch = document.getElementById("queueSearch");
const queueStatusFilter = document.getElementById("queueStatusFilter");
const queueTableBody = document.getElementById("queueTableBody");
const pagination = document.getElementById("pagination");

const walkinModal = document.getElementById("walkinModal");
const sessionModal = document.getElementById("sessionModal");

/* =========================================
   UTILITIES
========================================= */

function getSession() {
    return sessions.find(session => session.id === selectedSessionId);
}

function escapeHTML(value) {
    return String(value).replace(/[&<>"']/g, char => ({
        "&": "&amp;",
        "<": "&lt;",
        ">": "&gt;",
        '"': "&quot;",
        "'": "&#39;"
    })[char]);
}

function formatTime(time) {
    if (!time || time === "Walk-in") return time || "—";

    const [hours, minutes] = time.split(":").map(Number);
    const hour = hours % 12 || 12;
    const period = hours >= 12 ? "PM" : "AM";

    return `${String(hour).padStart(2, "0")}:${String(minutes).padStart(2, "0")} ${period}`;
}

function minutesFromTime(time) {
    const [hours, minutes] = time.split(":").map(Number);
    return hours * 60 + minutes;
}

function formatDuration(minutes) {
    const hours = Math.floor(minutes / 60);
    const mins = minutes % 60;

    return `${String(hours).padStart(2, "0")}:${String(mins).padStart(2, "0")}`;
}

function getDemoDuration(session) {
    if (session.id === "GM-001") return 42;
    return Math.max(0, minutesFromTime(demoClock) - minutesFromTime(session.start));
}

/* =========================================
   SIDEBAR
========================================= */

const sidebarToggle = document.getElementById("sidebarToggle");
const sidebarOverlay = document.getElementById("sidebarOverlay");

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
        closeModal(walkinModal);
        closeModal(sessionModal);
    }
});

/* =========================================
   DEPARTMENT AND SESSION SELECTION
========================================= */

function populateSessions() {
    const department = departmentSelect.value;
    const available = sessions.filter(
        session => session.department === department
    );

    sessionSelect.innerHTML = "";

    if (!available.length) {
        const option = document.createElement("option");
        option.textContent = "No active sessions";
        option.value = "";
        sessionSelect.appendChild(option);

        selectedSessionId = null;
        renderAll();
        return;
    }

    available.forEach(session => {
        const option = document.createElement("option");

        option.value = session.id;
        option.textContent =
            `${session.doctor} • ${session.start}–${session.end}`;

        sessionSelect.appendChild(option);
    });

    if (!available.some(session => session.id === selectedSessionId)) {
        selectedSessionId = available[0].id;
    }

    sessionSelect.value = selectedSessionId;
    currentPage = 1;
    renderAll();
}

departmentSelect.addEventListener("change", populateSessions);

sessionSelect.addEventListener("change", () => {
    selectedSessionId = sessionSelect.value;
    currentPage = 1;
    renderAll();
});

/* =========================================
   RENDER STATISTICS
========================================= */

function renderStats() {
    const session = getSession();

    if (!session) {
        document.getElementById("waitingCount").textContent = "0";
        document.getElementById("averageWait").textContent = "0 min";
        document.getElementById("completedCount").textContent = "0 / 0";
        document.getElementById("sessionDuration").textContent = "00:00";
        document.getElementById("waitingSubtitle").textContent = "No session selected";
        document.getElementById("completedSubtitle").textContent = "No session";
        document.getElementById("sessionStartLabel").textContent = "Not started";
        return;
    }

    const waiting = session.queue.filter(
        patient => patient.status === "Waiting"
    );

    const average = waiting.length
        ? Math.round(
            waiting.reduce((sum, patient) => sum + patient.wait, 0) /
            waiting.length
        )
        : 0;

    const percentage = session.capacity
        ? Math.round(session.completed / session.capacity * 100)
        : 0;

    document.getElementById("waitingCount").textContent = waiting.length;

    document.getElementById("averageWait").textContent =
        session.id === "GM-001" && waiting.length === 8
            ? "14 min"
            : `${average} min`;

    document.getElementById("waitingSubtitle").textContent =
        `${session.department} • ${session.room}`;

    document.getElementById("completedCount").textContent =
        `${session.completed} / ${session.capacity}`;

    document.getElementById("completedSubtitle").textContent =
        `${percentage}% of this session complete`;

    document.getElementById("sessionDuration").textContent =
        formatDuration(getDemoDuration(session));

    document.getElementById("sessionStartLabel").textContent =
        `Started at ${formatTime(session.start)}`;
}

/* =========================================
   NOW CONSULTING
========================================= */

function renderCurrentPatient() {
    const session = getSession();

    const token = document.getElementById("currentToken");
    const name = document.getElementById("currentPatientName");
    const info = document.getElementById("currentPatientInfo");
    const time = document.getElementById("currentPatientTime");
    const status = document.getElementById("sessionStatus");

    const pauseBtn = document.getElementById("pauseSessionBtn");
    const completeBtn = document.getElementById("completeConsultationBtn");
    const callAgainBtn = document.getElementById("callAgainBtn");

    if (!session) {
        token.textContent = "—";
        name.textContent = "No session selected";
        info.textContent = "";
        time.textContent = "";
        document.getElementById("consultingRoom").textContent = "No active channel";
        status.textContent = "No session";
        pauseBtn.disabled = true;
        completeBtn.disabled = true;
        callAgainBtn.disabled = true;
        return;
    }

    document.getElementById("consultingRoom").textContent =
        `${session.room} • ${session.doctor}`;

    status.classList.toggle("paused", session.paused);
    status.innerHTML = session.paused
        ? '<i class="fa-solid fa-circle"></i> Paused'
        : '<i class="fa-solid fa-circle"></i> In progress';

    pauseBtn.innerHTML = session.paused
        ? '<i class="fa-solid fa-play"></i> Resume session'
        : '<i class="fa-solid fa-pause"></i> Pause session';

    if (!session.current) {
        token.textContent = "—";
        name.textContent = "No patient consulting";
        info.textContent = "Call the next patient to begin.";
        time.textContent = "";
    } else {
        const patient = session.current;

        token.textContent = String(patient.token).padStart(2, "0");
        name.textContent = patient.patient;
        info.textContent =
            `${patient.patientId} • ${patient.appointmentId || "Walk-in"}`;

        time.textContent =
            `Called at ${formatTime(patient.calledAt)} • Consultation in progress`;
    }

    pauseBtn.disabled = false;
    completeBtn.disabled = !session.current || session.paused;
    callAgainBtn.disabled = !session.current || session.paused;
}

/* =========================================
   NEXT PATIENT
========================================= */

function getNextPatient() {
    const session = getSession();
    if (!session) return null;

    return session.queue.find(patient => patient.status === "Waiting") || null;
}

function renderNextPatient() {
    const next = getNextPatient();
    const info = document.getElementById("nextPatientInfo");
    const appointment = document.getElementById("nextAppointment");
    const button = document.getElementById("callNextBtn");
    const session = getSession();

    if (!next) {
        info.innerHTML = "<strong>No patients waiting</strong>";
        appointment.textContent = "The queue is currently empty.";
        button.disabled = true;
        return;
    }

    info.innerHTML = `
        <strong>Token ${String(next.token).padStart(2, "0")} • ${escapeHTML(next.patient)}</strong>
        <p>${escapeHTML(next.patientId)} • Arrived at ${escapeHTML(formatTime(next.checkin))}</p>
        <span class="waiting-status">● Waiting</span>
    `;

    appointment.textContent =
        `Appointment: ${formatTime(next.booked)} • ${session.department}`;

    button.disabled = session.paused || Boolean(session.current);
}

/* =========================================
   WAITING LIST FILTER
========================================= */

function getFilteredQueue() {
    const session = getSession();
    if (!session) return [];

    const search = queueSearch.value.toLowerCase().trim();
    const status = queueStatusFilter.value;

    return session.queue.filter(patient => {
        const matchesSearch =
            patient.patient.toLowerCase().includes(search) ||
            patient.patientId.toLowerCase().includes(search) ||
            String(patient.token).includes(search);

        const matchesStatus =
            status === "all" || patient.status === status;

        return matchesSearch && matchesStatus;
    });
}

/* =========================================
   RENDER QUEUE TABLE
========================================= */

function renderQueueTable() {
    const filtered = getFilteredQueue();

    const totalPages = Math.max(
        1,
        Math.ceil(filtered.length / rowsPerPage)
    );

    currentPage = Math.min(currentPage, totalPages);

    const start = (currentPage - 1) * rowsPerPage;
    const visible = filtered.slice(start, start + rowsPerPage);

    queueTableBody.innerHTML = "";

    if (!visible.length) {
        queueTableBody.innerHTML = `
            <tr>
                <td colspan="7" style="text-align:center;padding:25px">
                    No patients found in this queue.
                </td>
            </tr>
        `;
    }

    visible.forEach(patient => {
        const row = document.createElement("tr");
        const statusClass = patient.status.toLowerCase();

        const canCall = patient.status === "Waiting";
        const actions = canCall
            ? `
                <button class="table-action" data-action="call">Call</button>
                <span>·</span>
                <button class="table-action" data-action="skip">Skip</button>
              `
            : `<span>—</span>`;

        row.innerHTML = `
            <td>${String(patient.token).padStart(2, "0")}</td>
            <td>
                <span class="patient-name">${escapeHTML(patient.patient)}</span>
                <span class="patient-id">${escapeHTML(patient.patientId)}</span>
            </td>
            <td>${escapeHTML(formatTime(patient.booked))}</td>
            <td>${escapeHTML(formatTime(patient.checkin))}</td>
            <td>${patient.wait} min</td>
            <td>
                <span class="queue-status ${statusClass}">
                    ${escapeHTML(patient.status)}
                </span>
            </td>
            <td>
                <div class="action-group">${actions}</div>
            </td>
        `;

        row.querySelectorAll("[data-action]").forEach(button => {
            button.addEventListener("click", () => {
                if (button.dataset.action === "call") {
                    callPatient(patient.token);
                } else {
                    skipPatient(patient.token);
                }
            });
        });

        queueTableBody.appendChild(row);
    });

    const first = filtered.length ? start + 1 : 0;
    const last = Math.min(start + rowsPerPage, filtered.length);

    document.getElementById("tableCount").textContent =
        `Showing ${first}–${last} of ${filtered.length} patients`;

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
            renderQueueTable();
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
   CALL PATIENT
========================================= */

function callPatient(token) {
    const session = getSession();

    if (!session || session.paused) {
        alert("Please resume the session before calling a patient.");
        return;
    }

    if (session.current) {
        alert("Complete the current consultation before calling another patient.");
        return;
    }

    const patient = session.queue.find(
        item => item.token === token && item.status === "Waiting"
    );

    if (!patient) return;

    session.current = {
        ...patient,
        appointmentId: patient.booked === "Walk-in"
            ? null
            : `APP-DEMO-${patient.token}`,
        calledAt: demoClock
    };

    patient.status = "Called";

    renderAll();

    alert(`Calling token ${String(token).padStart(2, "0")} - ${patient.patient} (demo only).`);
}

document.getElementById("callNextBtn").addEventListener("click", () => {
    const next = getNextPatient();
    if (next) callPatient(next.token);
});

/* =========================================
   SKIP PATIENT
========================================= */

function skipPatient(token) {
    const session = getSession();
    if (!session) return;

    const patient = session.queue.find(item => item.token === token);
    if (!patient || patient.status !== "Waiting") return;

    const confirmed = confirm(`Skip token ${token} - ${patient.patient}?`);
    if (!confirmed) return;

    patient.status = "Skipped";
    renderAll();
}

/* =========================================
   COMPLETE CONSULTATION
========================================= */

document.getElementById("completeConsultationBtn").addEventListener(
    "click",
    () => {
        const session = getSession();

        if (!session || !session.current || session.paused) return;

        const confirmed = confirm(
            `Complete consultation for ${session.current.patient}?`
        );

        if (!confirmed) return;

        const patient = session.queue.find(
            item => item.token === session.current.token
        );

        if (patient) patient.status = "Completed";

        session.completed++;
        session.current = null;

        renderAll();
    }
);

/* =========================================
   PAUSE AND RESUME
========================================= */

document.getElementById("pauseSessionBtn").addEventListener(
    "click",
    () => {
        const session = getSession();
        if (!session) return;

        session.paused = !session.paused;
        renderAll();
    }
);

/* =========================================
   CALL AGAIN
========================================= */

document.getElementById("callAgainBtn").addEventListener(
    "click",
    () => {
        const session = getSession();

        if (!session || !session.current || session.paused) return;

        const patient = session.current;

        alert(
            `Calling again: Token ${String(patient.token).padStart(2, "0")} - ${patient.patient} (demo only).`
        );
    }
);

/* =========================================
   MODAL HELPERS
========================================= */

function openModal(modal) {
    modal.classList.add("show");
}

function closeModal(modal) {
    modal.classList.remove("show");
}

walkinModal.addEventListener("click", event => {
    if (event.target === walkinModal) closeModal(walkinModal);
});

sessionModal.addEventListener("click", event => {
    if (event.target === sessionModal) closeModal(sessionModal);
});

/* =========================================
   ADD WALK-IN
========================================= */

document.getElementById("addWalkinBtn").addEventListener(
    "click",
    () => {
        if (!getSession()) {
            alert("Please select a session first.");
            return;
        }

        document.getElementById("walkinTime").value = demoClock;
        openModal(walkinModal);
    }
);

document.getElementById("closeWalkinModal").addEventListener(
    "click",
    () => closeModal(walkinModal)
);

document.getElementById("cancelWalkin").addEventListener(
    "click",
    () => closeModal(walkinModal)
);

document.getElementById("walkinForm").addEventListener(
    "submit",
    event => {
        event.preventDefault();

        const session = getSession();
        if (!session) return;

        const name = document.getElementById("walkinName").value.trim();
        const patientId = document.getElementById("walkinPatientId").value.trim();
        const checkin = document.getElementById("walkinTime").value;

        if (!name || !patientId || !checkin) {
            alert("Please complete all required fields.");
            return;
        }

        const tokens = [
            ...session.queue.map(item => item.token),
            ...(session.current ? [session.current.token] : [])
        ];

        const nextToken = Math.max(0, ...tokens) + 1;

        session.queue.push({
            token: nextToken,
            patient: name,
            patientId,
            booked: "Walk-in",
            checkin,
            wait: 0,
            status: "Waiting"
        });

        document.getElementById("walkinForm").reset();
        closeModal(walkinModal);

        queueStatusFilter.value = "Waiting";
        queueSearch.value = "";
        currentPage = 1;

        renderAll();

        alert(`Walk-in added. Token number: ${nextToken} (demo only).`);
    }
);

/* =========================================
   OPEN NEW SESSION
========================================= */

document.getElementById("openSessionBtn").addEventListener(
    "click",
    () => {
        document.getElementById("newSessionStart").value = "09:00";
        document.getElementById("newSessionEnd").value = "13:00";
        openModal(sessionModal);
    }
);

document.getElementById("closeSessionModal").addEventListener(
    "click",
    () => closeModal(sessionModal)
);

document.getElementById("cancelSessionModal").addEventListener(
    "click",
    () => closeModal(sessionModal)
);

document.getElementById("newSessionForm").addEventListener(
    "submit",
    event => {
        event.preventDefault();

        const department = document.getElementById("newSessionDepartment").value;
        const doctor = document.getElementById("newSessionDoctor").value.trim();
        const room = document.getElementById("newSessionRoom").value.trim();
        const start = document.getElementById("newSessionStart").value;
        const end = document.getElementById("newSessionEnd").value;

        if (!department || !doctor || !room || !start || !end) {
            alert("Please complete all required fields.");
            return;
        }

        if (minutesFromTime(end) <= minutesFromTime(start)) {
            alert("Session end time must be after the start time.");
            return;
        }

        const newId = `SESSION-${Date.now()}`;

        sessions.push({
            id: newId,
            department,
            doctor,
            room,
            start,
            end,
            capacity: 24,
            completed: 0,
            paused: false,
            current: null,
            queue: []
        });

        selectedSessionId = newId;
        departmentSelect.value = department;

        document.getElementById("newSessionForm").reset();
        closeModal(sessionModal);

        populateSessions();

        alert("New session opened successfully (demo only).");
    }
);

/* =========================================
   FILTER EVENTS
========================================= */

queueSearch.addEventListener("input", () => {
    currentPage = 1;
    renderQueueTable();
});

queueStatusFilter.addEventListener("change", () => {
    currentPage = 1;
    renderQueueTable();
});

/* =========================================
   RENDER EVERYTHING
========================================= */

function renderAll() {
    renderStats();
    renderCurrentPatient();
    renderNextPatient();
    renderQueueTable();
}

/* =========================================
   INITIALIZE
========================================= */

function initializePage() {
    departmentSelect.value = "General Medicine";
    populateSessions();
    updateSidebarButton();
}

initializePage();
