
/* =========================================
   SAMPLE APPOINTMENT DATA
========================================= */

const appointments = [
  {
    id: "APP-2026-1208-01",
    patient: "Malini Dias",
    patientId: "MH-PT-0010",
    department: "Cardiology",
    doctor: "Dr. Ayesha Fernando",
    room: "Room 04",
    time: "09:00",
    arrival: "08:45",
    status: "Completed",
    phone: "+94 77 234 5600",
    token: null
  },
  {
    id: "APP-2026-1208-05",
    patient: "Sahan Fernando",
    patientId: "MH-PT-0001",
    department: "Cardiology",
    doctor: "Dr. Ayesha Fernando",
    room: "Room 04",
    time: "09:30",
    arrival: null,
    status: "Scheduled",
    phone: "+94 77 234 5601",
    token: null
  },
  {
    id: "APP-2026-1208-08",
    patient: "Amali Jayasinghe",
    patientId: "MH-PT-0004",
    department: "Cardiology",
    doctor: "Dr. Ayesha Fernando",
    room: "Room 04",
    time: "10:15",
    arrival: null,
    status: "Scheduled",
    phone: "+94 77 234 5604",
    token: null
  },
  {
    id: "APP-2026-1208-06",
    patient: "Dilini Perera",
    patientId: "MH-PT-0002",
    department: "General Medicine",
    doctor: "Dr. Nimesha Perera",
    room: "Room 02",
    time: "09:45",
    arrival: "09:25",
    status: "Consulting",
    phone: "+94 77 234 5602",
    token: "07"
  },
  {
    id: "APP-2026-1208-07",
    patient: "Nuwan Silva",
    patientId: "MH-PT-0003",
    department: "General Medicine",
    doctor: "Dr. Nimesha Perera",
    room: "Room 02",
    time: "10:00",
    arrival: "09:35",
    status: "Waiting",
    phone: "+94 77 234 5603",
    token: "08"
  },
  {
    id: "APP-2026-1208-12",
    patient: "Kumari Wijesinghe",
    patientId: "MH-PT-0006",
    department: "General Medicine",
    doctor: "Dr. Nimesha Perera",
    room: "Room 02",
    time: "10:30",
    arrival: null,
    status: "Scheduled",
    phone: "+94 77 234 5606",
    token: null
  },
  {
    id: "LAB-2026-1208-03",
    patient: "Ravindu De Silva",
    patientId: "MH-PT-0005",
    department: "Laboratory",
    doctor: "Laboratory team",
    room: "Room 01",
    time: "10:00",
    arrival: null,
    status: "Scheduled",
    phone: "+94 77 234 5605",
    token: null
  }
];

/* =========================================
   ELEMENT REFERENCES
========================================= */

const searchInput = document.getElementById("appointmentSearch");
const departmentFilter = document.getElementById("departmentFilter");
const statusFilter = document.getElementById("statusFilter");

const cardiologyTable = document.getElementById("cardiologyTable");
const generalTable = document.getElementById("generalTable");
const laboratoryList = document.getElementById("laboratoryList");

const modal = document.getElementById("confirmModal");
const identityConfirmed = document.getElementById("identityConfirmed");

let selectedAppointmentId = null;

/* =========================================
   SIDEBAR
========================================= */

/* =========================================
   SIDEBAR DESKTOP COLLAPSE
========================================= */

window.componentsReady.then(() => {
  const sidebar = document.getElementById("sidebar");
  const menuToggle = document.getElementById("menuToggle");

  const mobileBreakpoint = window.matchMedia("(max-width: 1050px)");

  if (!sidebar || !menuToggle) {
    console.error("Sidebar elements not found.");
    return;
  }

  menuToggle.addEventListener("click", () => {
    if (mobileBreakpoint.matches) {
      return;
    }

    sidebar.classList.toggle("collapsed");
    document.body.classList.toggle("sidebar-collapsed");
  });

  mobileBreakpoint.addEventListener("change", event => {
    if (event.matches) {
      sidebar.classList.remove("collapsed");
      document.body.classList.remove("sidebar-collapsed");
    }
  });
});

/* =========================================
   FILTER APPOINTMENTS
========================================= */

function getFilteredAppointments() {
  const keyword = searchInput.value.trim().toLowerCase();
  const department = departmentFilter.value;
  const status = statusFilter.value;

  return appointments.filter(appointment => {
    const searchableText = [
      appointment.patient,
      appointment.patientId,
      appointment.id,
      appointment.phone,
      appointment.doctor
    ].join(" ").toLowerCase();

    const matchesSearch = searchableText.includes(keyword);

    const matchesDepartment =
      department === "all" ||
      appointment.department === department;

    const matchesStatus =
      status === "all" ||
      appointment.status === status;

    return matchesSearch && matchesDepartment && matchesStatus;
  });
}

/* =========================================
   SAFE HTML TEXT
========================================= */

function escapeHTML(value) {
  return String(value).replace(/[&<>"']/g, character => {
    const entities = {
      "&": "&amp;",
      "<": "&lt;",
      ">": "&gt;",
      '"': "&quot;",
      "'": "&#39;"
    };

    return entities[character];
  });
}

/* =========================================
   RENDER TABLE ROW
========================================= */

function createAppointmentRow(appointment) {
  const arrivalText = appointment.arrival
    ? `${appointment.arrival}${appointment.token ? " • Token " + appointment.token : ""}`
    : "Not arrived";

  let actionHTML = "";

  if (appointment.status === "Scheduled") {
    actionHTML = `
      <button class="action-link" data-action="checkin"
        data-id="${escapeHTML(appointment.id)}">
        Check in
      </button>
    `;
  } else if (appointment.status === "Waiting") {
    actionHTML = `
      <a href="patient_queue.html">View queue</a>
    `;
  } else {
    actionHTML = `
      <button class="action-link" data-action="view"
        data-id="${escapeHTML(appointment.id)}">
        View
      </button>
    `;
  }

  return `
    <tr>
      <td>${escapeHTML(appointment.time)}</td>
      <td>
        ${escapeHTML(appointment.patient)}
        <small>${escapeHTML(appointment.patientId)}</small>
      </td>
      <td>${escapeHTML(arrivalText)}</td>
      <td>
        <span class="status ${escapeHTML(appointment.status)}">
          ${escapeHTML(appointment.status)}
        </span>
      </td>
      <td>${actionHTML}</td>
    </tr>
  `;
}

/* =========================================
   RENDER APPOINTMENTS
========================================= */

function renderAppointments() {
  const filtered = getFilteredAppointments();

  const cardiology = filtered.filter(
    item => item.department === "Cardiology"
  );

  const general = filtered.filter(
    item => item.department === "General Medicine"
  );

  const laboratory = filtered.filter(
    item => item.department === "Laboratory"
  );

  cardiologyTable.innerHTML = cardiology.length
    ? cardiology.map(createAppointmentRow).join("")
    : `<tr><td colspan="5">No matching appointments.</td></tr>`;

  generalTable.innerHTML = general.length
    ? general.map(createAppointmentRow).join("")
    : `<tr><td colspan="5">No matching appointments.</td></tr>`;

  laboratoryList.innerHTML = laboratory.length
    ? laboratory.map(item => `
        <div class="detail-box">
          <strong>
            ${escapeHTML(item.time)} •
            ${escapeHTML(item.patient)} •
            ${escapeHTML(item.patientId)}
          </strong>
          <p>
            ${item.arrival
              ? "Arrived at " + escapeHTML(item.arrival)
              : "Not arrived"}
            • ${escapeHTML(item.id)}
          </p>
          <span class="blue-text">
            Collection paused until 10:00 •
          </span>
          <button class="action-link" data-action="checkin"
            data-id="${escapeHTML(item.id)}">
            Confirm arrival
          </button>
        </div>
      `).join("")
    : `<p class="helper-text">No matching laboratory appointments.</p>`;

  document.querySelectorAll(".department-panel").forEach(panel => {
    const selectedDepartment = departmentFilter.value;

    panel.style.display =
      selectedDepartment === "all" ||
      panel.dataset.department === selectedDepartment
        ? "block"
        : "none";
  });
}

/* =========================================
   CHECK-IN MODAL
========================================= */

function openCheckin(appointmentId) {
  const appointment = appointments.find(
    item => item.id === appointmentId
  );

  if (!appointment) return;

  if (appointment.status !== "Scheduled") {
    showToast("This appointment is already processed.");
    return;
  }

  selectedAppointmentId = appointmentId;
  identityConfirmed.checked = false;

  document.getElementById("modalPatient").textContent =
    `${appointment.patient} • ${appointment.patientId} • ` +
    `${appointment.time} • ${appointment.department}`;

  modal.classList.add("open");
}

function closeCheckin() {
  modal.classList.remove("open");
  selectedAppointmentId = null;
  identityConfirmed.checked = false;
}

document.getElementById("cancelModal")
  .addEventListener("click", closeCheckin);

modal.addEventListener("click", event => {
  if (event.target === modal) {
    closeCheckin();
  }
});

/* =========================================
   CONFIRM ARRIVAL
========================================= */

document.getElementById("confirmCheckin")
  .addEventListener("click", () => {

    if (!identityConfirmed.checked) {
      showToast("Please verify patient identity first.");
      return;
    }

    const appointment = appointments.find(
      item => item.id === selectedAppointmentId
    );

    if (!appointment) return;

    if (appointment.status !== "Scheduled") {
      showToast("This appointment cannot be checked in.");
      closeCheckin();
      return;
    }

    const now = new Date();

    appointment.arrival = now.toLocaleTimeString("en-GB", {
      timeZone: "Asia/Colombo",
      hour: "2-digit",
      minute: "2-digit",
      hour12: false
    });

    appointment.status = "Waiting";

    const departmentTokens = appointments
      .filter(item =>
        item.department === appointment.department &&
        item.token !== null
      )
      .map(item => Number(item.token))
      .filter(Number.isFinite);

    const nextToken = Math.max(0, ...departmentTokens) + 1;

    appointment.token = String(nextToken).padStart(2, "0");

    closeCheckin();
    renderAppointments();
    updateNextArrival();

    showToast(
      `${appointment.patient} checked in. Token ${appointment.token}.`
    );
  });

/* =========================================
   NEXT EXPECTED ARRIVAL
========================================= */

function updateNextArrival() {
  const next = appointments
    .filter(item => item.status === "Scheduled")
    .sort((a, b) => a.time.localeCompare(b.time))[0];

  const nameElement = document.getElementById("nextArrivalName");
  const detailsElement = document.getElementById("nextArrivalDetails");
  const phoneElement = document.getElementById("nextArrivalPhone");
  const button = document.getElementById("markArrivedButton");

  if (!next) {
    nameElement.textContent = "No pending arrivals";
    detailsElement.textContent = "All sample arrivals processed";
    phoneElement.textContent = "";
    button.disabled = true;
    return;
  }

  nameElement.textContent = `${next.time} • ${next.patient}`;

  detailsElement.textContent =
    `${next.patientId} • ${next.department} • ${next.room}`;

  phoneElement.textContent = `Phone: ${next.phone}`;

  button.disabled = false;
  button.dataset.id = next.id;
}

document.getElementById("markArrivedButton")
  .addEventListener("click", event => {
    openCheckin(event.currentTarget.dataset.id);
  });

/* =========================================
   ACTION BUTTONS
========================================= */

document.addEventListener("click", event => {
  const actionButton = event.target.closest("[data-action]");

  if (!actionButton) return;

  const action = actionButton.dataset.action;
  const id = actionButton.dataset.id;

  if (action === "checkin") {
    openCheckin(id);
  }

  if (action === "view") {
    const appointment = appointments.find(item => item.id === id);

    if (appointment) {
      showToast(
        `${appointment.patient} • ${appointment.status} • ${appointment.time}`
      );
    }
  }
});

/* =========================================
   SEARCH AND FILTER EVENTS
========================================= */

searchInput.addEventListener("input", renderAppointments);
departmentFilter.addEventListener("change", renderAppointments);
statusFilter.addEventListener("change", renderAppointments);

window.componentsReady.then(() => {
  const globalSearch = document.getElementById("globalSearch");

  if (!globalSearch) return;

  globalSearch.addEventListener("input", event => {
    searchInput.value = event.target.value;
    renderAppointments();
  });
});

/* =========================================
   PRINT DAILY LIST
========================================= */

document.getElementById("printButton")
  .addEventListener("click", () => {
    window.print();
  });

/* =========================================
   ARRIVAL REVIEW
========================================= */

document.getElementById("reviewArrivalButton")
  .addEventListener("click", () => {
    const sahan = appointments.find(
      item => item.patientId === "MH-PT-0001"
    );

    if (sahan && sahan.status === "Scheduled") {
      openCheckin(sahan.id);
    } else {
      showToast("Arrival has already been updated.");
    }
  });

/* =========================================
   TOAST MESSAGE
========================================= */

let toastTimeout;

function showToast(message) {
  const toast = document.getElementById("toast");

  toast.textContent = message;
  toast.classList.add("show");

  clearTimeout(toastTimeout);

  toastTimeout = setTimeout(() => {
    toast.classList.remove("show");
  }, 3000);
}

/* =========================================
   OTHER ACTIONS
========================================= */

document.getElementById("notificationButton")
  .addEventListener("click", () => {
    showToast("No new reception notifications.");
  });

document.addEventListener("keydown", event => {
  if (event.key === "Escape") {
    closeCheckin();
  }
});

/* =========================================
   INITIAL PAGE LOAD
========================================= */

renderAppointments();

/*
  Keep Amali as the initial sample next arrival,
  matching the supplied screenshot.
*/
document.getElementById("markArrivedButton").dataset.id =
  "APP-2026-1208-08";
