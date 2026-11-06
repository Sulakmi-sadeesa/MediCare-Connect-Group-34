
"use strict";

/* ==========================================
   MEDICARE CONNECT
   APPOINTMENT MANAGEMENT
   Frontend demo - no backend connection
========================================== */

/* ==========================================
   1. APPOINTMENT DATA
========================================== */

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

/* ==========================================
   2. PAGE STATE
========================================== */

let selectedDate = "2026-12-08";
let calendarYear = 2026;
let calendarMonth = 11;
let currentPage = 1;
let selectedAppointmentId = "APP-2026-1208-05";

const rowsPerPage = 5;

/* ==========================================
   3. HTML ELEMENTS
========================================== */

const sidebar = document.getElementById("sidebar");
const sidebarToggle = document.getElementById("sidebarToggle");
const menuBtn = document.getElementById("menuBtn");
const sidebarOverlay = document.getElementById("sidebarOverlay");

const appointmentSearch = document.getElementById(
  "appointmentSearch"
);
const doctorFilter = document.getElementById("doctorFilter");
const statusFilter = document.getElementById("statusFilter");

const appointmentTableBody = document.getElementById(
  "appointmentTableBody"
);
const pagination = document.getElementById("pagination");

const recordDate = document.getElementById("recordDate");
const recordDateBtn = document.getElementById("recordDateBtn");
const recordDateLabel = document.getElementById(
  "recordDateLabel"
);

const calendarDays = document.getElementById("calendarDays");
const calendarMonthLabel = document.getElementById(
  "calendarMonth"
);
const calendarSubtitle = document.getElementById(
  "calendarSubtitle"
);

const rescheduleForm = document.getElementById(
  "rescheduleForm"
);
const rescheduleDoctor = document.getElementById(
  "rescheduleDoctor"
);
const newDate = document.getElementById("newDate");
const newTime = document.getElementById("newTime");
const rescheduleReason = document.getElementById(
  "rescheduleReason"
);
const formMessage = document.getElementById("formMessage");

const createModal = document.getElementById("createModal");
const createForm = document.getElementById("createForm");

const globalSearch = document.getElementById("globalSearch");
const notificationButton = document.getElementById(
  "notificationButton"
);

/* ==========================================
   4. NAVBAR AND RESPONSIVE SIDEBAR
========================================== */

const mobileMedia = window.matchMedia("(max-width: 1050px)");

function isMobileLayout() {
  return mobileMedia.matches;
}

function updateSidebarState() {
  const mobile = isMobileLayout();

  const open = document.body.classList.contains(
    "sidebar-open"
  );

  const collapsed = document.body.classList.contains(
    "sidebar-collapsed"
  );

  if (sidebar) {
    sidebar.classList.toggle("open", mobile && open);
  }

  if (sidebarOverlay) {
    sidebarOverlay.classList.toggle("show", mobile && open);
  }

  if (menuBtn) {
    menuBtn.setAttribute(
      "aria-expanded",
      String(mobile && open)
    );
  }

  if (sidebarToggle) {
    sidebarToggle.setAttribute(
      "aria-expanded",
      String(mobile ? open : !collapsed)
    );
  }
}

function closeSidebar() {
  document.body.classList.remove("sidebar-open");
  updateSidebarState();
}

function toggleSidebar() {
  if (isMobileLayout()) {
    document.body.classList.toggle("sidebar-open");
  } else {
    document.body.classList.toggle("sidebar-collapsed");
  }

  updateSidebarState();
}

if (sidebarToggle) {
  sidebarToggle.addEventListener("click", toggleSidebar);
}

if (menuBtn) {
  menuBtn.addEventListener("click", toggleSidebar);
}

if (sidebarOverlay) {
  sidebarOverlay.addEventListener("click", closeSidebar);
}

if (sidebar) {
  sidebar.querySelectorAll("a").forEach(link => {
    link.addEventListener("click", closeSidebar);
  });
}

function handleLayoutChange() {
  document.body.classList.remove("sidebar-open");
  document.body.classList.remove("sidebar-collapsed");
  updateSidebarState();
}

if (mobileMedia.addEventListener) {
  mobileMedia.addEventListener("change", handleLayoutChange);
} else {
  mobileMedia.addListener(handleLayoutChange);
}

/* ==========================================
   5. HELPER FUNCTIONS
========================================== */

function escapeHTML(value) {
  return String(value ?? "").replace(/[&<>"']/g, char => ({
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

  const hour12 = String(hours % 12 || 12).padStart(2, "0");
  const minute = String(minutes).padStart(2, "0");

  return `${hour12}:${minute} ${hours >= 12 ? "PM" : "AM"}`;
}

function showFormMessage(message, error = false) {
  if (!formMessage) return;

  formMessage.textContent = message;
  formMessage.classList.toggle("error", error);
}

/* ==========================================
   6. CALENDAR
========================================== */

function renderCalendar() {
  if (!calendarDays || !calendarMonthLabel) return;

  calendarDays.innerHTML = "";

  const firstDay = new Date(calendarYear, calendarMonth, 1);
  const startOffset = (firstDay.getDay() + 6) % 7;

  const monthTitle = firstDay.toLocaleDateString("en-GB", {
    month: "long",
    year: "numeric"
  });

  calendarMonthLabel.textContent = monthTitle;

  if (calendarSubtitle) {
    calendarSubtitle.textContent =
      `${monthTitle} • Choose a booking date`;
  }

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
    button.setAttribute(
      "aria-label",
      formatDate(dateValue)
    );

    if (date.getMonth() !== calendarMonth) {
      button.classList.add("outside");
    }

    if (dateValue === selectedDate) {
      button.classList.add("selected");
      button.setAttribute("aria-pressed", "true");
    } else {
      button.setAttribute("aria-pressed", "false");
    }

    button.addEventListener("click", () => {
      selectDate(dateValue);
    });

    calendarDays.appendChild(button);
  }
}

function selectDate(value) {
  if (!value) return;

  selectedDate = value;

  const date = parseLocalDate(value);
  calendarYear = date.getFullYear();
  calendarMonth = date.getMonth();

  if (recordDate) recordDate.value = value;
  if (recordDateLabel) {
    recordDateLabel.textContent = formatDate(value);
  }

  currentPage = 1;

  renderCalendar();
  renderAppointments();
}

document.getElementById("prevMonth")?.addEventListener(
  "click",
  () => {
    const date = new Date(calendarYear, calendarMonth - 1, 1);
    calendarYear = date.getFullYear();
    calendarMonth = date.getMonth();
    renderCalendar();
  }
);

document.getElementById("nextMonth")?.addEventListener(
  "click",
  () => {
    const date = new Date(calendarYear, calendarMonth + 1, 1);
    calendarYear = date.getFullYear();
    calendarMonth = date.getMonth();
    renderCalendar();
  }
);

if (recordDateBtn && recordDate) {
  recordDateBtn.addEventListener("click", () => {
    if (typeof recordDate.showPicker === "function") {
      recordDate.showPicker();
    } else {
      recordDate.focus();
      recordDate.click();
    }
  });

  recordDate.addEventListener("change", () => {
    if (recordDate.value) {
      selectDate(recordDate.value);
    }
  });
}

/* ==========================================
   7. APPOINTMENT FILTERS
========================================== */

function getFilteredAppointments() {
  const search = appointmentSearch
    ? appointmentSearch.value.toLowerCase().trim()
    : "";

  const doctor = doctorFilter ? doctorFilter.value : "all";
  const status = statusFilter ? statusFilter.value : "all";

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

    return (
      matchesDate &&
      matchesSearch &&
      matchesDoctor &&
      matchesStatus
    );
  });
}

/* ==========================================
   8. APPOINTMENT TABLE
========================================== */

function renderAppointments() {
  if (!appointmentTableBody) return;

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

  if (pageItems.length === 0) {
    appointmentTableBody.innerHTML = `
      <tr>
        <td colspan="6"
            style="text-align:center;padding:25px;">
          No appointments found for this date.
        </td>
      </tr>
    `;
  }

  pageItems.forEach(item => {
    const row = document.createElement("tr");

    const statusClass = item.status
      .toLowerCase()
      .replace(/\s+/g, "-");

    let actions = "";

    if (
      item.status === "Completed" ||
      item.status === "Cancelled" ||
      item.status === "No-show"
    ) {
      actions = `
        <button
          type="button"
          class="table-action"
          data-action="view">
          View details
        </button>
      `;
    } else if (item.status === "Waiting") {
      actions = `
        <button
          type="button"
          class="table-action"
          data-action="view">
          View
        </button>
        <span>·</span>
        <button
          type="button"
          class="table-action"
          data-action="reschedule">
          Reschedule
        </button>
      `;
    } else {
      actions = `
        <button
          type="button"
          class="table-action"
          data-action="reschedule">
          Reschedule
        </button>
        <span>·</span>
        <button
          type="button"
          class="table-action"
          data-action="cancel">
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

      <td>
        ${escapeHTML(formatDate(item.date))}
        •
        ${escapeHTML(formatTime(item.time))}
      </td>

      <td>
        <span class="status ${statusClass}">
          ${escapeHTML(item.status)}
        </span>
      </td>

      <td>
        <div class="action-group">
          ${actions}
        </div>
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
  const last = Math.min(
    startIndex + rowsPerPage,
    filtered.length
  );

  const tableCount = document.getElementById("tableCount");

  if (tableCount) {
    tableCount.textContent =
      `Showing ${first}–${last} of ${filtered.length} appointments`;
  }

  renderPagination(totalPages);
}

/* ==========================================
   9. PAGINATION
========================================== */

function renderPagination(totalPages) {
  if (!pagination) return;

  pagination.innerHTML = "";

  function addButton(
    label,
    page,
    active = false,
    disabled = false
  ) {
    const button = document.createElement("button");

    button.type = "button";
    button.textContent = label;
    button.disabled = disabled;

    if (active) {
      button.classList.add("active");
    }

    button.addEventListener("click", () => {
      currentPage = page;
      renderAppointments();
    });

    pagination.appendChild(button);
  }

  addButton(
    "‹",
    currentPage - 1,
    false,
    currentPage === 1
  );

  for (let page = 1; page <= totalPages; page++) {
    addButton(
      String(page),
      page,
      page === currentPage
    );
  }

  addButton(
    "›",
    currentPage + 1,
    false,
    currentPage === totalPages
  );
}

/* ==========================================
   10. SELECT APPOINTMENT
========================================== */

function selectAppointment(id, scroll = true) {
  const item = appointments.find(
    appointment => appointment.id === id
  );

  if (!item) return;

  selectedAppointmentId = id;

  const selectedLabel = document.getElementById(
    "selectedAppointment"
  );

  if (selectedLabel) {
    selectedLabel.textContent =
      `Selected: ${item.patient} • ${item.id}`;
  }

  if (rescheduleDoctor) {
    rescheduleDoctor.value = item.doctor;
  }

  const nextDate = parseLocalDate(item.date);
  nextDate.setDate(nextDate.getDate() + 1);

  if (newDate) newDate.value = toISODate(nextDate);
  if (newTime) newTime.value = "10:00";

  if (rescheduleReason) {
    rescheduleReason.value = "Patient requested change";
  }

  showFormMessage("");

  if (scroll) {
    document.querySelector(".reschedule-card")
      ?.scrollIntoView({
        behavior: "smooth",
        block: "start"
      });
  }
}

/* ==========================================
   11. RESCHEDULE APPOINTMENT
========================================== */

if (rescheduleForm) {
  rescheduleForm.addEventListener("submit", event => {
    event.preventDefault();

    const item = appointments.find(
      appointment => appointment.id === selectedAppointmentId
    );

    if (!item) {
      showFormMessage(
        "Please select an appointment.",
        true
      );
      return;
    }

    if (
      item.status === "Completed" ||
      item.status === "Cancelled" ||
      item.status === "No-show"
    ) {
      showFormMessage(
        "This appointment cannot be rescheduled.",
        true
      );
      return;
    }

    if (
      !newDate?.value ||
      !newTime?.value ||
      !rescheduleDoctor?.value
    ) {
      showFormMessage(
        "Please complete all required fields.",
        true
      );
      return;
    }

    item.doctor = rescheduleDoctor.value;
    item.date = newDate.value;
    item.time = newTime.value;
    item.status = "Confirmed";

    selectDate(item.date);

    showFormMessage(
      "Appointment rescheduled successfully (demo only)."
    );
  });
}

document.getElementById("cancelReschedule")
  ?.addEventListener("click", () => {
    selectAppointment(selectedAppointmentId, false);
  });

/* ==========================================
   12. CANCEL APPOINTMENT
========================================== */

function cancelAppointment(id) {
  const item = appointments.find(
    appointment => appointment.id === id
  );

  if (!item) return;

  if (
    item.status === "Completed" ||
    item.status === "Cancelled" ||
    item.status === "No-show"
  ) {
    alert("This appointment cannot be cancelled.");
    return;
  }

  const confirmed = window.confirm(
    `Cancel appointment ${item.id} for ${item.patient}?`
  );

  if (!confirmed) return;

  item.status = "Cancelled";

  renderAppointments();

  alert("Appointment cancelled (demo only).");
}

/* ==========================================
   13. VIEW APPOINTMENT
========================================== */

function viewAppointment(id) {
  const item = appointments.find(
    appointment => appointment.id === id
  );

  if (!item) return;

  alert(
    `Appointment: ${item.id}\n` +
    `Patient: ${item.patient}\n` +
    `Patient ID: ${item.patientId}\n` +
    `Doctor: ${item.doctor}\n` +
    `Date: ${formatDate(item.date)}\n` +
    `Time: ${formatTime(item.time)}\n` +
    `Status: ${item.status}`
  );
}

/* ==========================================
   14. CREATE APPOINTMENT MODAL
========================================== */

function openCreateModal() {
  if (!createModal) return;

  createModal.classList.add("show");
  createModal.setAttribute("aria-hidden", "false");

  document.body.style.overflow = "hidden";

  const createDate = document.getElementById(
    "createDate"
  );

  if (createDate) {
    createDate.value = selectedDate;
  }

  document.getElementById("createPatient")?.focus();
}

function closeCreateModal() {
  if (!createModal) return;

  createModal.classList.remove("show");
  createModal.setAttribute("aria-hidden", "true");

  document.body.style.overflow = "";
}

document.getElementById("createAppointmentBtn")
  ?.addEventListener("click", openCreateModal);

document.getElementById("closeModal")
  ?.addEventListener("click", closeCreateModal);

document.getElementById("modalCancel")
  ?.addEventListener("click", closeCreateModal);

if (createModal) {
  createModal.addEventListener("click", event => {
    if (event.target === createModal) {
      closeCreateModal();
    }
  });
}

/* ==========================================
   15. CREATE APPOINTMENT
========================================== */

if (createForm) {
  createForm.addEventListener("submit", event => {
    event.preventDefault();

    const patient = document.getElementById(
      "createPatient"
    ).value.trim();

    const patientId = document.getElementById(
      "createPatientId"
    ).value.trim();

    const doctor = document.getElementById(
      "createDoctor"
    ).value;

    const date = document.getElementById(
      "createDate"
    ).value;

    const time = document.getElementById(
      "createTime"
    ).value;

    if (
      !patient ||
      !patientId ||
      !doctor ||
      !date ||
      !time
    ) {
      alert("Please complete all required fields.");
      return;
    }

    const dateCode = date
      .replaceAll("-", "")
      .slice(2);

    const existingNumbers = appointments
      .filter(item => item.id.startsWith(
        `APP-${dateCode}-`
      ))
      .map(item => Number(
        item.id.split("-").at(-1)
      ));

    const nextNumber = Math.max(
      0,
      ...existingNumbers
    ) + 1;

    const id =
      `APP-${dateCode}-${String(nextNumber).padStart(2, "0")}`;

    appointments.push({
      id,
      patient,
      patientId,
      doctor,
      date,
      time,
      status: "Confirmed"
    });

    createForm.reset();

    closeCreateModal();
    selectDate(date);

    alert(
      "Appointment created successfully (demo only)."
    );
  });
}

/* ==========================================
   16. SEARCH AND FILTER EVENTS
========================================== */

if (appointmentSearch) {
  appointmentSearch.addEventListener("input", () => {
    currentPage = 1;
    renderAppointments();
  });
}

if (doctorFilter) {
  doctorFilter.addEventListener("change", () => {
    currentPage = 1;
    renderAppointments();
  });
}

if (statusFilter) {
  statusFilter.addEventListener("change", () => {
    currentPage = 1;
    renderAppointments();
  });
}

/* ==========================================
   17. GLOBAL SEARCH
========================================== */

if (globalSearch && appointmentSearch) {
  globalSearch.addEventListener("keydown", event => {
    if (event.key === "Enter") {
      appointmentSearch.value = globalSearch.value;
      currentPage = 1;

      renderAppointments();

      document.querySelector(".records-card")
        ?.scrollIntoView({
          behavior: "smooth",
          block: "start"
        });
    }
  });
}

/* ==========================================
   18. KEYBOARD SHORTCUTS
========================================== */

document.addEventListener("keydown", event => {
  if (event.key === "Escape") {
    closeSidebar();
    closeCreateModal();
  }

  if (
    (event.ctrlKey || event.metaKey) &&
    event.key.toLowerCase() === "k"
  ) {
    event.preventDefault();

    if (globalSearch &&
        getComputedStyle(globalSearch).display !== "none") {
      globalSearch.focus();
    } else {
      appointmentSearch?.focus();
    }
  }
});

/* ==========================================
   19. NOTIFICATION BUTTON
========================================== */

if (notificationButton) {
  notificationButton.addEventListener("click", () => {
    window.location.href = "notifications.html";
  });
}

/* ==========================================
   20. INITIALIZE PAGE
========================================== */

function initializePage() {
  if (recordDate) {
    recordDate.value = selectedDate;
  }

  if (recordDateLabel) {
    recordDateLabel.textContent = formatDate(selectedDate);
  }

  renderCalendar();
  renderAppointments();

  selectAppointment(
    selectedAppointmentId,
    false
  );

  updateSidebarState();
}

initializePage();
