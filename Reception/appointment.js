
/* =========================================
   MEDICARE CONNECT - RECEPTION
   APPOINTMENT MANAGEMENT
========================================= */

const STORAGE_KEY = "medicare_reception_appointments";

const initialAppointments = [
  {
    id: "APP-2026-1208-05",
    patient: "Sahan Fernando",
    doctor: "Dr. Ayesha Fernando",
    service: "Cardiology",
    date: "2026-12-08",
    time: "09:30",
    channel: "C-01",
    room: "Room 04",
    status: "Scheduled"
  },
  {
    id: "APP-2026-1208-06",
    patient: "Dilini Perera",
    doctor: "Dr. Nimesha Perera",
    service: "General Medicine",
    date: "2026-12-08",
    time: "09:45",
    channel: "G-01",
    room: "Room 02",
    status: "Consulting"
  },
  {
    id: "APP-2026-1209-08",
    patient: "Amali Jayasinghe",
    doctor: "Dr. Ayesha Fernando",
    service: "Cardiology",
    date: "2026-12-09",
    time: "10:15",
    channel: "C-01",
    room: "Room 04",
    status: "Confirmed"
  },
  {
    id: "APP-2026-1210-07",
    patient: "Nuwan Silva",
    doctor: "Dr. Nimesha Perera",
    service: "General Medicine",
    date: "2026-12-10",
    time: "10:00",
    channel: "G-01",
    room: "Room 02",
    status: "Confirmed"
  },
  {
    id: "APP-2026-1211-04",
    patient: "Ravindu De Silva",
    doctor: "Dr. Nimesha Perera",
    service: "Laboratory",
    date: "2026-12-11",
    time: "08:30",
    channel: "L-01",
    room: "Room 01",
    status: "Cancelled"
  },
  {
    id: "APP-2026-1212-01",
    patient: "Kumari Wijesinghe",
    doctor: "Dr. Nimesha Perera",
    service: "General Medicine",
    date: "2026-12-12",
    time: "09:00",
    channel: "G-01",
    room: "Room 02",
    status: "Rescheduled"
  }
];

// Read stored demo records safely.
function loadAppointments() {
  try {
    const saved = JSON.parse(localStorage.getItem(STORAGE_KEY));
    if (Array.isArray(saved)) return saved;
  } catch (error) {
    console.warn("Could not read saved appointments:", error);
  }
  return structuredClone(initialAppointments);
}

let appointments = loadAppointments();
let selectedId = appointments[0]?.id || null;
let activeStatus = "all";
let currentPage = 1;
const pageSize = 6;

const $ = id => document.getElementById(id);

function saveAppointments() {
  localStorage.setItem(STORAGE_KEY, JSON.stringify(appointments));
}

function formatDate(dateString) {
  const date = new Date(dateString + "T12:00:00");
  return date.toLocaleDateString("en-GB", {
    day: "2-digit",
    month: "short",
    year: "numeric"
  });
}

function formatShortDate(dateString) {
  return formatDate(dateString).replace(" 2026", "");
}

function formatTime(time) {
  const [hour, minute] = time.split(":").map(Number);
  const period = hour >= 12 ? "PM" : "AM";
  const formattedHour = hour % 12 || 12;
  return `${String(formattedHour).padStart(2, "0")}:${String(minute).padStart(2, "0")} ${period}`;
}

function statusColor(status) {
  if (status === "Cancelled") return "red";
  if (status === "Completed") return "green";
  if (status === "Consulting") return "orange";
  return "blue";
}

function escapeHTML(value) {
  return String(value).replace(/[&<>"']/g, character => ({
    "&": "&amp;",
    "<": "&lt;",
    ">": "&gt;",
    '"': "&quot;",
    "'": "&#39;"
  })[character]);
}

function getSelectedAppointment() {
  return appointments.find(a => a.id === selectedId);
}

/* =========================================
   FILTER APPOINTMENTS
========================================= */

function filteredAppointments() {
  const query = $("searchInput").value.trim().toLowerCase();
  const doctor = $("doctorFilter").value;
  const date = $("dateFilter").value;

  return appointments.filter(a => {
    const matchesSearch = [
      a.patient, a.id, a.doctor, a.service
    ].some(value => value.toLowerCase().includes(query));

    const matchesDoctor =
      doctor === "all" || a.doctor === doctor;

    const matchesDate =
      date === "all" || formatShortDate(a.date) === date;

    const matchesStatus =
      activeStatus === "all" ||
      a.status === activeStatus ||
      (activeStatus === "Confirmed" && a.status === "Scheduled");

    return matchesSearch &&
      matchesDoctor &&
      matchesDate &&
      matchesStatus;
  });
}

/* =========================================
   TABLE RENDERING
========================================= */

function renderTable() {
  const filtered = filteredAppointments();
  const totalPages = Math.max(1, Math.ceil(filtered.length / pageSize));

  currentPage = Math.min(currentPage, totalPages);

  const start = (currentPage - 1) * pageSize;
  const pageData = filtered.slice(start, start + pageSize);

  const tbody = $("appointmentTable");

  if (!pageData.length) {
    tbody.innerHTML = `
      <tr>
        <td colspan="6" style="text-align:center;padding:30px">
          No matching appointments found.
        </td>
      </tr>`;
  } else {
    tbody.innerHTML = pageData.map(a => {
      const locked = ["Consulting", "Completed", "Cancelled"]
        .includes(a.status);

      const actions = locked
        ? `<button class="action-link"
             data-action="view" data-id="${a.id}">View</button>
           · <span>${a.status === "Consulting"
             ? "Changes locked" : a.status}</span>`
        : `<button class="action-link"
             data-action="view" data-id="${a.id}">View</button>
           · <button class="action-link"
             data-action="reschedule" data-id="${a.id}">Reschedule</button>
           · <button class="action-link"
             data-action="cancel" data-id="${a.id}">Cancel</button>`;

      return `
        <tr>
          <td>
            <strong>${escapeHTML(a.patient)}</strong>
            <span class="cell-sub">${escapeHTML(a.id)}</span>
          </td>
          <td>
            ${escapeHTML(a.doctor)}
            <span class="cell-sub">${escapeHTML(a.service)}</span>
          </td>
          <td>${formatShortDate(a.date)} • ${a.time}</td>
          <td>
            ${escapeHTML(a.channel)}
            <span class="cell-sub">${escapeHTML(a.room)}</span>
          </td>
          <td>
            <span class="status ${statusColor(a.status)}">
              ${escapeHTML(a.status)}
            </span>
          </td>
          <td>${actions}</td>
        </tr>`;
    }).join("");
  }

  const first = filtered.length ? start + 1 : 0;
  const last = Math.min(start + pageSize, filtered.length);

  $("paginationInfo").textContent =
    `Showing ${first}–${last} of ${filtered.length} matching appointments`;

  renderPagination(totalPages);
}

function renderPagination(totalPages) {
  const container = $("pagination");
  container.innerHTML = "";

  const addButton = (label, page, disabled, active = false) => {
    const button = document.createElement("button");
    button.textContent = label;
    button.disabled = disabled;
    button.classList.toggle("active", active);
    button.addEventListener("click", () => {
      currentPage = page;
      renderTable();
    });
    container.appendChild(button);
  };

  addButton("‹", currentPage - 1, currentPage === 1);

  for (let page = 1; page <= totalPages; page++) {
    addButton(String(page), page, false, page === currentPage);
  }

  addButton("›", currentPage + 1, currentPage === totalPages);
}

/* =========================================
   SELECT AND VIEW APPOINTMENT
========================================= */

function selectAppointment(id) {
  const appointment = appointments.find(a => a.id === id);
  if (!appointment) return;

  selectedId = id;

  $("selectedBookingLabel").textContent =
    `${appointment.patient} • ${appointment.id} • Draft change`;

  $("currentBooking").innerHTML = `
    <strong>
      Current: ${formatDate(appointment.date)} •
      ${formatTime(appointment.time)}
    </strong>
    <p>${escapeHTML(appointment.doctor)} •
       ${escapeHTML(appointment.service)} •
       ${escapeHTML(appointment.status)}</p>
  `;

  $("rescheduleDoctor").value = appointment.doctor;
  $("newDate").value = appointment.date;
  $("newTime").value = appointment.time;
  $("changeReason").value = "Patient requested change";
  $("patientAgreed").checked = true;
}

function showModal(title, content, showCancel = false) {
  $("modalTitle").textContent = title;
  $("modalContent").innerHTML = content;
  $("confirmCancel").classList.toggle("hidden", !showCancel);
  $("modalBackdrop").classList.remove("hidden");
}

function closeModal() {
  $("modalBackdrop").classList.add("hidden");
}

function viewAppointment(id) {
  const a = appointments.find(item => item.id === id);
  if (!a) return;

  showModal("Appointment details", `
    <p><strong>Booking:</strong> ${escapeHTML(a.id)}</p>
    <p><strong>Patient:</strong> ${escapeHTML(a.patient)}</p>
    <p><strong>Doctor:</strong> ${escapeHTML(a.doctor)}</p>
    <p><strong>Service:</strong> ${escapeHTML(a.service)}</p>
    <p><strong>Date:</strong> ${formatDate(a.date)}</p>
    <p><strong>Time:</strong> ${formatTime(a.time)}</p>
    <p><strong>Channel:</strong> ${escapeHTML(a.channel)}</p>
    <p><strong>Status:</strong> ${escapeHTML(a.status)}</p>
  `);
}

/* =========================================
   RESCHEDULE APPOINTMENT
========================================= */

function rescheduleAppointment(event) {
  event.preventDefault();

  const appointment = getSelectedAppointment();
  if (!appointment) return;

  if (["Cancelled", "Consulting", "Completed"]
    .includes(appointment.status)) {
    showToast("This appointment cannot be rescheduled.");
    return;
  }

  const doctor = $("rescheduleDoctor").value;
  const date = $("newDate").value;
  const time = $("newTime").value;
  const reason = $("changeReason").value.trim();

  if (!date || !time || !reason || !$("patientAgreed").checked) {
    showToast("Complete all required fields and confirm patient agreement.");
    return;
  }

  if (date < "2026-12-08") {
    showToast("Choose a date on or after 08 Dec 2026.");
    return;
  }

  if (date === appointment.date &&
      time === appointment.time &&
      doctor === appointment.doctor) {
    showToast("Choose a different date, time or doctor.");
    return;
  }

  // Demo availability check: prevents duplicate doctor/time bookings.
  const occupied = appointments.some(a =>
    a.id !== appointment.id &&
    a.doctor === doctor &&
    a.date === date &&
    a.time === time &&
    !["Cancelled", "Completed"].includes(a.status)
  );

  if (occupied) {
    showToast("That doctor already has a booking at this time.");
    return;
  }

  appointment.doctor = doctor;
  appointment.date = date;
  appointment.time = time;
  appointment.status = "Rescheduled";
  appointment.changeReason = reason;
  appointment.updatedAt = new Date().toISOString();

  saveAppointments();
  selectAppointment(appointment.id);
  renderTable();

  showToast("Appointment rescheduled in demo storage.");
}

/* =========================================
   CANCEL APPOINTMENT
========================================= */

let pendingCancelId = null;

function requestCancellation(id) {
  const a = appointments.find(item => item.id === id);
  if (!a) return;

  if (["Consulting", "Completed", "Cancelled"]
    .includes(a.status)) {
    showToast("This booking cannot be cancelled.");
    return;
  }

  pendingCancelId = id;

  showModal("Cancel appointment", `
    <p>Cancel the following appointment?</p>
    <p><strong>Patient:</strong> ${escapeHTML(a.patient)}</p>
    <p><strong>Booking:</strong> ${escapeHTML(a.id)}</p>
    <p><strong>Date:</strong> ${formatDate(a.date)}</p>
    <p><strong>Reason for cancellation *</strong></p>
    <input type="text" id="cancelReason"
      placeholder="Enter cancellation reason">
  `, true);
}

function confirmCancellation() {
  const reason = $("cancelReason")?.value.trim();

  if (!reason) {
    showToast("Please enter a cancellation reason.");
    return;
  }

  const a = appointments.find(item => item.id === pendingCancelId);
  if (!a) return;

  a.status = "Cancelled";
  a.cancellationReason = reason;
  a.updatedAt = new Date().toISOString();

  saveAppointments();
  renderTable();

  if (selectedId === a.id) selectAppointment(a.id);

  closeModal();
  pendingCancelId = null;
  showToast("Appointment cancelled in demo storage.");
}

/* =========================================
   TOAST MESSAGE
========================================= */

let toastTimeout;

function showToast(message) {
  const toast = $("toast");
  toast.textContent = message;
  toast.classList.remove("hidden");

  clearTimeout(toastTimeout);
  toastTimeout = setTimeout(() => {
    toast.classList.add("hidden");
  }, 3500);
}

/* =========================================
   EVENTS
========================================= */

$("appointmentTable").addEventListener("click", event => {
  const button = event.target.closest("[data-action]");
  if (!button) return;

  const { action, id } = button.dataset;

  if (action === "view") viewAppointment(id);

  if (action === "reschedule") {
    selectAppointment(id);
    document.querySelector(".bottom-grid")
      .scrollIntoView({ behavior: "smooth" });
  }

  if (action === "cancel") requestCancellation(id);
});

$("searchInput").addEventListener("input", () => {
  currentPage = 1;
  renderTable();
});

$("globalSearch").addEventListener("input", event => {
  $("searchInput").value = event.target.value;
  currentPage = 1;
  renderTable();
});

$("dateFilter").addEventListener("change", () => {
  currentPage = 1;
  renderTable();
});

$("doctorFilter").addEventListener("change", () => {
  currentPage = 1;
  renderTable();
});

document.querySelectorAll(".tab").forEach(tab => {
  tab.addEventListener("click", () => {
    document.querySelectorAll(".tab").forEach(t =>
      t.classList.remove("active")
    );

    tab.classList.add("active");
    activeStatus = tab.dataset.status;
    currentPage = 1;
    renderTable();
  });
});

$("rescheduleForm").addEventListener("submit", rescheduleAppointment);

$("discardChange").addEventListener("click", () => {
  const selected = getSelectedAppointment();
  if (selected) selectAppointment(selected.id);
  showToast("Unsaved changes discarded.");
});

$("closeModal").addEventListener("click", closeModal);
$("confirmCancel").addEventListener("click", confirmCancellation);

$("modalBackdrop").addEventListener("click", event => {
  if (event.target === $("modalBackdrop")) closeModal();
});

$("menuToggle").addEventListener("click", () => {
  $("sidebar").classList.toggle("open");
});

document.addEventListener("keydown", event => {
  if (event.key === "Escape") closeModal();
});

/* =========================================
   INITIALIZE
========================================= */

$("currentDate").textContent =
  "Tue, 08 Dec 2026 • 09:49 • Asia/Colombo";

if (selectedId) selectAppointment(selectedId);
renderTable();
