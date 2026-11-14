
// ============================================
// MEDICARE CONNECT - TODAY'S APPOINTMENTS
// Frontend demo with illustrative patient data
// ============================================

// SIDEBAR

const sidebar = document.getElementById("sidebar");
const overlay = document.getElementById("sidebarOverlay");

document.getElementById("menuToggle").addEventListener("click", () => {
  sidebar.classList.toggle("open");
  overlay.classList.toggle("show");
});

overlay.addEventListener("click", closeSidebar);

function closeSidebar() {
  sidebar.classList.remove("open");
  overlay.classList.remove("show");
}

document.addEventListener("keydown", (event) => {
  if (event.key === "Escape") closeSidebar();
});

// DATE AND TIME

function updateClock() {
  const now = new Date();

  const formatted = new Intl.DateTimeFormat("en-GB", {
    timeZone: "Asia/Colombo",
    weekday: "short",
    day: "2-digit",
    month: "short",
    year: "numeric",
    hour: "2-digit",
    minute: "2-digit",
    hour12: false
  }).format(now);

  document.getElementById("currentDate").textContent =
    formatted + " • Asia/Colombo";
}

updateClock();
setInterval(updateClock, 60000);

// APPOINTMENT SAMPLE DATA

const appointments = [
  {
    time: "09:00",
    token: "09",
    name: "Malini Dias",
    patientId: "MH-PT-0010",
    appointmentId: "APP-2026-1208-01",
    reason: "Routine BP review",
    type: "review",
    checkin: "08:45 ✓",
    status: "completed",
    session: "morning"
  },
  {
    time: "09:15",
    token: "10",
    name: "Sunil De Silva",
    patientId: "MH-PT-0020",
    appointmentId: "APP-2026-1208-02",
    reason: "ECG review",
    type: "review",
    checkin: "09:02 ✓",
    status: "completed",
    session: "morning"
  },
  {
    time: "09:25",
    token: "11",
    name: "Lakshmi Silva",
    patientId: "MH-PT-0021",
    appointmentId: "APP-2026-1208-03",
    reason: "BP follow-up",
    type: "follow-up",
    checkin: "09:10 ✓",
    status: "completed",
    session: "morning"
  },
  {
    time: "09:30",
    token: "12",
    name: "Sahan Fernando",
    patientId: "MH-PT-0001",
    appointmentId: "APP-2026-1208-05",
    reason: "Hypertension follow-up",
    type: "follow-up",
    checkin: "09:52 ✓",
    status: "consulting",
    session: "morning"
  },
  {
    time: "10:15",
    token: "13",
    name: "Amali Jayasinghe",
    patientId: "MH-PT-0004",
    appointmentId: "APP-2026-1208-08",
    reason: "BP review",
    type: "review",
    checkin: "09:55 ✓",
    status: "waiting",
    session: "morning"
  },
  {
    time: "10:30",
    token: "14",
    name: "Ruwan Jayawardena",
    patientId: "MH-PT-0011",
    appointmentId: "APP-2026-1208-09",
    reason: "Report review",
    type: "review",
    checkin: "09:58 ✓",
    status: "waiting",
    session: "morning"
  },
  {
    time: "10:45",
    token: "15",
    name: "Kumari Wijesinghe",
    patientId: "MH-PT-0006",
    appointmentId: "APP-2026-1208-10",
    reason: "Medication follow-up",
    type: "follow-up",
    checkin: "10:00 ✓",
    status: "waiting",
    session: "morning"
  },
  {
    time: "11:00",
    token: "—",
    name: "Ishara Gunawardena",
    patientId: "MH-PT-2486",
    appointmentId: "APP-2026-1208-11",
    reason: "New referral",
    type: "referral",
    checkin: "Not arrived",
    status: "scheduled",
    session: "morning"
  }
];

// These eight records are the visible screenshot sample.
// The original screenshot describes 18 appointments.
// Remaining records must be loaded from the backend.

// FILTER STATE

let selectedStatus = "all";
let currentPage = 1;
const pageSize = 8;

const searchInput = document.getElementById("appointmentSearch");
const sessionFilter = document.getElementById("sessionFilter");
const visitFilter = document.getElementById("visitFilter");
const tableBody = document.getElementById("appointmentsTable");

const demoDate = "2026-12-08";

function getFilteredAppointments() {
  const search = searchInput.value.trim().toLowerCase();
  const session = sessionFilter.value;
  const visitType = visitFilter.value;
  const selectedDate = document.getElementById("scheduleDate").value;

  if (selectedDate !== demoDate) {
    return [];
  }

  return appointments.filter((appointment) => {
    const matchesSearch =
      appointment.name.toLowerCase().includes(search) ||
      appointment.patientId.toLowerCase().includes(search) ||
      appointment.appointmentId.toLowerCase().includes(search) ||
      appointment.reason.toLowerCase().includes(search);

    const matchesStatus =
      selectedStatus === "all" ||
      appointment.status === selectedStatus;

    const matchesSession =
      session === "all" ||
      appointment.session === session;

    const matchesVisit =
      visitType === "all" ||
      appointment.type === visitType;

    return matchesSearch &&
      matchesStatus &&
      matchesSession &&
      matchesVisit;
  });
}

// SAFE HTML OUTPUT

function escapeHTML(value) {
  return String(value).replace(/[&<>"']/g, (character) => {
    const replacements = {
      "&": "&amp;",
      "<": "&lt;",
      ">": "&gt;",
      '"': "&quot;",
      "'": "&#39;"
    };

    return replacements[character];
  });
}

// STATUS

function getStatusHTML(status) {
  const labels = {
    completed: "● Completed",
    waiting: "● Waiting",
    consulting: "● In consultation",
    scheduled: "Scheduled"
  };

  return `<span class="status ${status}">
    ${labels[status] || escapeHTML(status)}
  </span>`;
}

// ACTION LINKS

function getActions(appointment) {
  const id = encodeURIComponent(appointment.patientId);

  const profileLink =
    `<a href="patient_medical_profile.html?id=${id}">View profile</a>`;

  if (appointment.status === "completed") {
    return `
      <a href="patient_consultation.html?patient=${id}">
        View signed note
      </a>
      ${profileLink}
    `;
  }

  if (appointment.status === "consulting") {
    return `
      <a href="patient_consultation.html?patient=${id}">
        Open consultation
      </a>
      ${profileLink}
    `;
  }

  if (appointment.status === "waiting") {
    return `
      <a href="#" class="start-link"
         data-patient="${escapeHTML(appointment.patientId)}">
        Start consultation
      </a>
      ${profileLink}
    `;
  }

  return profileLink;
}

// RENDER TABLE

function renderAppointments() {
  const filtered = getFilteredAppointments();

  const totalPages = Math.max(
    1,
    Math.ceil(filtered.length / pageSize)
  );

  if (currentPage > totalPages) {
    currentPage = totalPages;
  }

  const start = (currentPage - 1) * pageSize;
  const pageItems = filtered.slice(start, start + pageSize);

  tableBody.innerHTML = "";

  if (pageItems.length === 0) {
    tableBody.innerHTML = `
      <tr>
        <td colspan="6" style="text-align:center;padding:35px;">
          No appointments found for the selected filters.
        </td>
      </tr>
    `;
  } else {
    pageItems.forEach((appointment) => {
      const row = document.createElement("tr");

      if (appointment.status === "consulting") {
        row.classList.add("current-row");
      }

      row.innerHTML = `
        <td>
          ${escapeHTML(appointment.time)} •
          ${escapeHTML(appointment.token)}
        </td>

        <td>
          ${escapeHTML(appointment.name)} •
          ${escapeHTML(appointment.patientId)}
          <small>${escapeHTML(appointment.appointmentId)}</small>
        </td>

        <td>${escapeHTML(appointment.reason)}</td>

        <td>${escapeHTML(appointment.checkin)}</td>

        <td>${getStatusHTML(appointment.status)}</td>

        <td>${getActions(appointment)}</td>
      `;

      tableBody.appendChild(row);
    });
  }

  const first = filtered.length ? start + 1 : 0;
  const last = Math.min(start + pageSize, filtered.length);

  document.getElementById("resultCount").textContent =
    `Showing ${first}–${last} of ${filtered.length} loaded appointments`;

  renderPagination(totalPages);
}

// PAGINATION

function renderPagination(totalPages) {
  const container = document.getElementById("pageNumbers");
  container.innerHTML = "";

  for (let page = 1; page <= totalPages; page++) {
    const button = document.createElement("button");

    button.textContent = page;

    if (page === currentPage) {
      button.classList.add("active");
    }

    button.addEventListener("click", () => {
      currentPage = page;
      renderAppointments();
    });

    container.appendChild(button);
  }
}

document.getElementById("prevPage").addEventListener("click", () => {
  if (currentPage > 1) {
    currentPage--;
    renderAppointments();
  }
});

document.getElementById("nextPage").addEventListener("click", () => {
  const total = Math.ceil(
    getFilteredAppointments().length / pageSize
  );

  if (currentPage < total) {
    currentPage++;
    renderAppointments();
  }
});

// FILTER TABS

document.querySelectorAll(".tab").forEach((tab) => {
  tab.addEventListener("click", () => {
    document.querySelectorAll(".tab").forEach((item) => {
      item.classList.remove("active");
    });

    tab.classList.add("active");
    selectedStatus = tab.dataset.status;
    currentPage = 1;

    renderAppointments();
  });
});

// SEARCH AND SELECT FILTERS

[searchInput, sessionFilter, visitFilter].forEach((element) => {
  element.addEventListener("input", () => {
    currentPage = 1;
    renderAppointments();
  });
});

// DATE NAVIGATION

const scheduleDate = document.getElementById("scheduleDate");

function changeDate(days) {
  const date = new Date(scheduleDate.value + "T12:00:00Z");

  date.setUTCDate(date.getUTCDate() + days);

  scheduleDate.value = date.toISOString().slice(0, 10);

  currentPage = 1;
  renderAppointments();
}

document.getElementById("prevDate").addEventListener("click", () => {
  changeDate(-1);
});

document.getElementById("nextDate").addEventListener("click", () => {
  changeDate(1);
});

scheduleDate.addEventListener("change", () => {
  currentPage = 1;
  renderAppointments();
});

// CONSULTATION SAFETY

function startConsultation(patientId) {
  const activeConsultation = appointments.find(
    (appointment) => appointment.status === "consulting"
  );

  if (activeConsultation &&
      activeConsultation.patientId !== patientId) {
    showToast(
      "Finish or hand over the current consultation before starting another."
    );
    return;
  }

  const selected = appointments.find(
    (appointment) => appointment.patientId === patientId
  );

  if (!selected || selected.status !== "waiting") {
    showToast("Only checked-in waiting patients can be selected.");
    return;
  }

  // Actual consultation state must be checked and saved
  // by the authenticated Spring Boot backend.
  showToast("Consultation start requires backend confirmation.");
}

tableBody.addEventListener("click", (event) => {
  const link = event.target.closest(".start-link");

  if (!link) return;

  event.preventDefault();
  startConsultation(link.dataset.patient);
});

document.getElementById("startConsultation").addEventListener(
  "click",
  () => startConsultation("MH-PT-0004")
);

// PRINT

document.getElementById("printBtn").addEventListener("click", () => {
  window.print();
});

// GLOBAL SEARCH

document.getElementById("globalSearch").addEventListener(
  "keydown",
  (event) => {
    if (event.key !== "Enter") return;

    const query = event.target.value.trim();

    if (!query) {
      showToast("Enter a patient name or ID.");
      return;
    }

    window.location.href =
      "patient_search.html?q=" + encodeURIComponent(query);
  }
);

// NOTIFICATION

document.getElementById("notificationBtn").addEventListener(
  "click",
  () => showToast("No live notification service connected.")
);

// TOAST

let toastTimeout;

function showToast(message) {
  const toast = document.getElementById("toast");

  clearTimeout(toastTimeout);

  toast.textContent = message;
  toast.classList.add("show");

  toastTimeout = setTimeout(() => {
    toast.classList.remove("show");
  }, 3000);
}

// INITIAL LOAD

renderAppointments();

console.log("Doctor Today's Appointments loaded.");
