
"use strict";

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
      {token:8,patient:"Nuwan Silva",patientId:"MH-PT-0003",booked:"10:00",checkin:"09:35",wait:14,status:"Waiting"},
      {token:9,patient:"Amali Jayasinghe",patientId:"MH-PT-0004",booked:"10:15",checkin:"09:40",wait:9,status:"Waiting"},
      {token:10,patient:"Kumari Wijesinghe",patientId:"MH-PT-0006",booked:"10:30",checkin:"09:42",wait:7,status:"Waiting"},
      {token:11,patient:"Tharindu Senanayake",patientId:"MH-PT-2485",booked:"Walk-in",checkin:"09:44",wait:5,status:"Waiting"},
      {token:12,patient:"Ishara Gunawardena",patientId:"MH-PT-2486",booked:"11:00",checkin:"09:47",wait:2,status:"Waiting"},
      {token:13,patient:"Ravindu Fernando",patientId:"MH-PT-2487",booked:"11:15",checkin:"09:48",wait:1,status:"Waiting"},
      {token:14,patient:"Sanduni Perera",patientId:"MH-PT-2488",booked:"11:30",checkin:"09:48",wait:1,status:"Waiting"},
      {token:15,patient:"Dinesh Silva",patientId:"MH-PT-2489",booked:"11:45",checkin:"09:49",wait:0,status:"Waiting"}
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
      {token:4,patient:"Sahan Fernando",patientId:"MH-PT-0001",booked:"10:00",checkin:"09:35",wait:14,status:"Waiting"},
      {token:5,patient:"Malith Perera",patientId:"MH-PT-0045",booked:"10:15",checkin:"09:40",wait:9,status:"Waiting"}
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

let selectedSessionId = "GM-001";
let currentPage = 1;
const rowsPerPage = 5;
const demoClock = "09:49";

const el = id => document.getElementById(id);
const departmentSelect = el("departmentSelect");
const sessionSelect = el("sessionSelect");
const queueSearch = el("queueSearch");
const queueStatusFilter = el("queueStatusFilter");
const queueTableBody = el("queueTableBody");
const pagination = el("pagination");
const walkinModal = el("walkinModal");
const sessionModal = el("sessionModal");

function getSession() {
  return sessions.find(s => s.id === selectedSessionId) || null;
}

function setText(id, value) {
  const element = el(id);
  if (element) element.textContent = String(value);
}

function escapeHTML(value) {
  return String(value ?? "").replace(/[&<>"']/g, c => ({
    "&": "&amp;",
    "<": "&lt;",
    ">": "&gt;",
    '"': "&quot;",
    "'": "&#39;"
  })[c]);
}

function formatTime(time) {
  if (!time || time === "Walk-in") return time || "—";
  const [h, m] = time.split(":").map(Number);
  return `${String(h % 12 || 12).padStart(2,"0")}:${String(m).padStart(2,"0")} ${h >= 12 ? "PM" : "AM"}`;
}

function minutesFromTime(time) {
  const [h, m] = time.split(":").map(Number);
  return h * 60 + m;
}

function formatDuration(minutes) {
  const h = Math.floor(minutes / 60);
  const m = minutes % 60;
  return `${String(h).padStart(2,"0")}:${String(m).padStart(2,"0")}`;
}

function tokenText(token) {
  return String(token).padStart(2, "0");
}

const mobileMedia = window.matchMedia("(max-width: 1050px)");
const sidebar = el("sidebar");
const sidebarOverlay = el("sidebarOverlay");
const sidebarToggle = el("sidebarToggle");
const menuBtn = el("menuBtn");

function updateSidebarState() {
  const mobile = mobileMedia.matches;
  const open = document.body.classList.contains("sidebar-open");

  sidebarToggle?.setAttribute("aria-expanded", String(!mobile && open));
  menuBtn?.setAttribute("aria-expanded", String(mobile && open));
  menuBtn?.setAttribute("aria-label", mobile && open ? "Close sidebar" : "Open sidebar");

  if (menuBtn) {
    menuBtn.innerHTML = mobile && open
      ? '<i class="fa-solid fa-xmark"></i>'
      : '<i class="fa-solid fa-bars"></i>';
  }

  sidebarOverlay?.setAttribute("aria-hidden", String(!(mobile && open)));
  if (sidebar) sidebar.inert = !open;
}

function toggleSidebar() {
  document.body.classList.toggle("sidebar-open");
  updateSidebarState();
}

function closeSidebar() {
  if (!mobileMedia.matches) return;
  document.body.classList.remove("sidebar-open");
  updateSidebarState();
}

sidebarToggle?.addEventListener("click", toggleSidebar);
menuBtn?.addEventListener("click", toggleSidebar);
sidebarOverlay?.addEventListener("click", closeSidebar);

sidebar?.querySelectorAll("a").forEach(link => {
  link.addEventListener("click", closeSidebar);
});

function resetSidebar() {
  document.body.classList.toggle("sidebar-open", !mobileMedia.matches);
  updateSidebarState();
}

if (mobileMedia.addEventListener) {
  mobileMedia.addEventListener("change", resetSidebar);
} else {
  mobileMedia.addListener(resetSidebar);
}

function populateSessions() {
  const available = sessions.filter(
    s => s.department === departmentSelect.value
  );

  sessionSelect.innerHTML = "";

  if (!available.length) {
    sessionSelect.add(new Option("No active sessions", ""));
    selectedSessionId = null;
  } else {
    available.forEach(s => {
      sessionSelect.add(
        new Option(`${s.doctor} • ${s.start}–${s.end}`, s.id)
      );
    });

    if (!available.some(s => s.id === selectedSessionId)) {
      selectedSessionId = available[0].id;
    }
    sessionSelect.value = selectedSessionId;
  }

  currentPage = 1;
  renderAll();
}

departmentSelect.addEventListener("change", populateSessions);
sessionSelect.addEventListener("change", () => {
  selectedSessionId = sessionSelect.value;
  currentPage = 1;
  renderAll();
});

function renderStats() {
  const s = getSession();

  if (!s) {
    setText("waitingCount", "0");
    setText("averageWait", "0 min");
    setText("completedCount", "0 / 0");
    setText("sessionDuration", "00:00");
    setText("waitingSubtitle", "No session selected");
    setText("completedSubtitle", "No session");
    setText("sessionStartLabel", "Not started");
    return;
  }

  const waiting = s.queue.filter(p => p.status === "Waiting");
  const average = waiting.length
    ? Math.round(waiting.reduce((sum, p) => sum + p.wait, 0) / waiting.length)
    : 0;
  const percentage = s.capacity
    ? Math.round(s.completed / s.capacity * 100)
    : 0;
  const duration = s.id === "GM-001"
    ? 42
    : Math.max(0, minutesFromTime(demoClock) - minutesFromTime(s.start));

  setText("waitingCount", waiting.length);
  setText("averageWait", s.id === "GM-001" && waiting.length === 8 ? "14 min" : `${average} min`);
  setText("waitingSubtitle", `${s.department} • ${s.room}`);
  setText("completedCount", `${s.completed} / ${s.capacity}`);
  setText("completedSubtitle", `${percentage}% of this session complete`);
  setText("sessionDuration", formatDuration(duration));
  setText("sessionStartLabel", `Started at ${formatTime(s.start)}`);
}

function renderCurrentPatient() {
  const s = getSession();
  const pauseBtn = el("pauseSessionBtn");
  const completeBtn = el("completeConsultationBtn");
  const againBtn = el("callAgainBtn");
  const status = el("sessionStatus");

  if (!s) {
    setText("currentToken", "—");
    setText("currentPatientName", "No session selected");
    setText("currentPatientInfo", "");
    setText("currentPatientTime", "");
    setText("consultingRoom", "No active channel");
    status.textContent = "No session";
    pauseBtn.disabled = true;
    completeBtn.disabled = true;
    againBtn.disabled = true;
    return;
  }

  setText("consultingRoom", `${s.room} • ${s.doctor}`);
  status.classList.toggle("paused", s.paused);
  status.innerHTML = s.paused
    ? '<i class="fa-solid fa-circle"></i> Paused'
    : '<i class="fa-solid fa-circle"></i> In progress';

  pauseBtn.innerHTML = s.paused
    ? '<i class="fa-solid fa-play"></i> Resume session'
    : '<i class="fa-solid fa-pause"></i> Pause session';

  if (s.current) {
    setText("currentToken", tokenText(s.current.token));
    setText("currentPatientName", s.current.patient);
    setText("currentPatientInfo", `${s.current.patientId} • ${s.current.appointmentId || "Walk-in"}`);
    setText("currentPatientTime", `Called at ${formatTime(s.current.calledAt)} • Consultation in progress`);
  } else {
    setText("currentToken", "—");
    setText("currentPatientName", "No patient consulting");
    setText("currentPatientInfo", "Call the next patient to begin.");
    setText("currentPatientTime", "");
  }

  pauseBtn.disabled = false;
  completeBtn.disabled = !s.current || s.paused;
  againBtn.disabled = !s.current || s.paused;
}

function getNextPatient() {
  const s = getSession();
  return s?.queue.find(p => p.status === "Waiting") || null;
}

function renderNextPatient() {
  const s = getSession();
  const next = getNextPatient();
  const info = el("nextPatientInfo");
  const button = el("callNextBtn");

  if (!next) {
    info.innerHTML = "<strong>No patients waiting</strong>";
    setText("nextAppointment", "The queue is currently empty.");
    button.disabled = true;
    return;
  }

  info.innerHTML = `
    <strong>Token ${tokenText(next.token)} • ${escapeHTML(next.patient)}</strong>
    <p>${escapeHTML(next.patientId)} • Arrived at ${escapeHTML(formatTime(next.checkin))}</p>
    <span class="waiting-status">● Waiting</span>
  `;

  setText("nextAppointment", `Appointment: ${formatTime(next.booked)} • ${s.department}`);
  button.disabled = s.paused || Boolean(s.current);
}

function getFilteredQueue() {
  const s = getSession();
  if (!s) return [];

  const search = queueSearch.value.toLowerCase().trim();
  const status = queueStatusFilter.value;

  return s.queue.filter(p => {
    const matchesSearch =
      p.patient.toLowerCase().includes(search) ||
      p.patientId.toLowerCase().includes(search) ||
      String(p.token).includes(search);
    return matchesSearch && (status === "all" || p.status === status);
  });
}

function renderQueueTable() {
  const filtered = getFilteredQueue();
  const totalPages = Math.max(1, Math.ceil(filtered.length / rowsPerPage));
  currentPage = Math.min(currentPage, totalPages);
  const start = (currentPage - 1) * rowsPerPage;
  const visible = filtered.slice(start, start + rowsPerPage);

  queueTableBody.innerHTML = "";

  if (!visible.length) {
    queueTableBody.innerHTML = `
      <tr><td colspan="7" style="text-align:center;padding:25px">
        No patients found in this queue.
      </td></tr>`;
  }

  visible.forEach(p => {
    const row = document.createElement("tr");
    const actions = p.status === "Waiting"
      ? `<button type="button" class="table-action" data-action="call">Call</button>
         <span>·</span>
         <button type="button" class="table-action" data-action="skip">Skip</button>`
      : `<span>—</span>`;

    row.innerHTML = `
      <td>${tokenText(p.token)}</td>
      <td>
        <span class="patient-name">${escapeHTML(p.patient)}</span>
        <span class="patient-id">${escapeHTML(p.patientId)}</span>
      </td>
      <td>${escapeHTML(formatTime(p.booked))}</td>
      <td>${escapeHTML(formatTime(p.checkin))}</td>
      <td>${Number(p.wait)} min</td>
      <td><span class="queue-status ${p.status.toLowerCase()}">${escapeHTML(p.status)}</span></td>
      <td><div class="action-group">${actions}</div></td>`;

    row.querySelectorAll("[data-action]").forEach(button => {
      button.addEventListener("click", () => {
        if (button.dataset.action === "call") callPatient(p.token);
        else skipPatient(p.token);
      });
    });
    queueTableBody.appendChild(row);
  });

  const first = filtered.length ? start + 1 : 0;
  const last = Math.min(start + rowsPerPage, filtered.length);
  setText("tableCount", `Showing ${first}–${last} of ${filtered.length} patients`);
  renderPagination(totalPages);
}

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

function callPatient(token) {
  const s = getSession();

  if (!s || s.paused) {
    alert("Please resume the session before calling a patient.");
    return;
  }
  if (s.current) {
    alert("Complete the current consultation before calling another patient.");
    return;
  }

  const p = s.queue.find(item => item.token === token && item.status === "Waiting");
  if (!p) return;

  s.current = {
    ...p,
    appointmentId: p.booked === "Walk-in" ? null : `APP-DEMO-${p.token}`,
    calledAt: demoClock
  };
  p.status = "Called";
  renderAll();
  alert(`Calling token ${tokenText(token)} - ${p.patient} (demo only).`);
}

el("callNextBtn").addEventListener("click", () => {
  const next = getNextPatient();
  if (next) callPatient(next.token);
});

function skipPatient(token) {
  const s = getSession();
  if (!s) return;
  const p = s.queue.find(item => item.token === token);
  if (!p || p.status !== "Waiting") return;
  if (!confirm(`Skip token ${token} - ${p.patient}?`)) return;
  p.status = "Skipped";
  renderAll();
}

el("completeConsultationBtn").addEventListener("click", () => {
  const s = getSession();
  if (!s || !s.current || s.paused) return;
  if (!confirm(`Complete consultation for ${s.current.patient}?`)) return;

  const p = s.queue.find(item => item.token === s.current.token);
  if (p) p.status = "Completed";
  s.completed++;
  s.current = null;
  renderAll();
});

el("pauseSessionBtn").addEventListener("click", () => {
  const s = getSession();
  if (!s) return;
  s.paused = !s.paused;
  renderAll();
});

el("callAgainBtn").addEventListener("click", () => {
  const s = getSession();
  if (!s || !s.current || s.paused) return;
  alert(`Calling again: Token ${tokenText(s.current.token)} - ${s.current.patient} (demo only).`);
});

function openModal(modal) {
  if (!modal) return;
  modal.classList.add("show");
  document.body.style.overflow = "hidden";
}

function closeModal(modal) {
  if (!modal) return;
  modal.classList.remove("show");
  if (!document.querySelector(".modal-overlay.show")) {
    document.body.style.overflow = "";
  }
}

walkinModal.addEventListener("click", event => {
  if (event.target === walkinModal) closeModal(walkinModal);
});
sessionModal.addEventListener("click", event => {
  if (event.target === sessionModal) closeModal(sessionModal);
});

el("addWalkinBtn").addEventListener("click", () => {
  if (!getSession()) {
    alert("Please select a session first.");
    return;
  }
  el("walkinTime").value = demoClock;
  openModal(walkinModal);
});

el("closeWalkinModal").addEventListener("click", () => closeModal(walkinModal));
el("cancelWalkin").addEventListener("click", () => closeModal(walkinModal));

el("walkinForm").addEventListener("submit", event => {
  event.preventDefault();
  const s = getSession();
  if (!s) return;

  const name = el("walkinName").value.trim();
  const patientId = el("walkinPatientId").value.trim();
  const checkin = el("walkinTime").value;

  if (!name || !patientId || !checkin) {
    alert("Please complete all required fields.");
    return;
  }

  const nextToken = Math.max(
    0,
    s.current?.token || 0,
    ...s.queue.map(p => p.token)
  ) + 1;

  s.queue.push({
    token: nextToken,
    patient: name,
    patientId,
    booked: "Walk-in",
    checkin,
    wait: Math.max(0, minutesFromTime(demoClock) - minutesFromTime(checkin)),
    status: "Waiting"
  });

  el("walkinForm").reset();
  closeModal(walkinModal);
  queueStatusFilter.value = "Waiting";
  queueSearch.value = "";
  currentPage = 1;
  renderAll();
  alert(`Walk-in added with token ${tokenText(nextToken)} (demo only).`);
});

el("openSessionBtn").addEventListener("click", () => {
  el("newSessionDepartment").value = departmentSelect.value;
  el("newSessionStart").value = "09:00";
  el("newSessionEnd").value = "13:00";
  openModal(sessionModal);
});

el("closeSessionModal").addEventListener("click", () => closeModal(sessionModal));
el("cancelSessionModal").addEventListener("click", () => closeModal(sessionModal));

el("newSessionForm").addEventListener("submit", event => {
  event.preventDefault();

  const department = el("newSessionDepartment").value;
  const doctor = el("newSessionDoctor").value.trim();
  const room = el("newSessionRoom").value.trim();
  const start = el("newSessionStart").value;
  const end = el("newSessionEnd").value;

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
  el("newSessionForm").reset();
  closeModal(sessionModal);
  populateSessions();
  alert("New session opened successfully (demo only).");
});

queueSearch.addEventListener("input", () => {
  currentPage = 1;
  renderQueueTable();
});

queueStatusFilter.addEventListener("change", () => {
  currentPage = 1;
  renderQueueTable();
});

const globalSearch = el("globalSearch");

globalSearch?.addEventListener("keydown", event => {
  if (event.key === "Enter") {
    queueSearch.value = globalSearch.value;
    queueStatusFilter.value = "all";
    currentPage = 1;
    renderQueueTable();
    document.querySelector(".waiting-list-card")?.scrollIntoView({
      behavior: "smooth",
      block: "start"
    });
  }
});

el("notificationButton")?.addEventListener("click", () => {
  window.location.href = "notifications.html";
});

document.addEventListener("keydown", event => {
  if (event.key === "Escape") {
    closeSidebar();
    closeModal(walkinModal);
    closeModal(sessionModal);
  }

  if ((event.ctrlKey || event.metaKey) && event.key.toLowerCase() === "k") {
    event.preventDefault();
    const target = globalSearch &&
      getComputedStyle(globalSearch.parentElement).display !== "none"
      ? globalSearch
      : queueSearch;
    target?.focus();
  }
});

function renderAll() {
  renderStats();
  renderCurrentPatient();
  renderNextPatient();
  renderQueueTable();
}

function initializePage() {
  departmentSelect.value = "General Medicine";
  populateSessions();
  resetSidebar();
}

initializePage();
