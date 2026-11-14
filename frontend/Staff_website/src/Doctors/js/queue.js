
// MediCare Connect Doctor Queue
// Frontend demonstration with illustrative data

const sidebar = document.getElementById("sidebar");
const overlay = document.getElementById("sidebarOverlay");
const menuToggle = document.getElementById("menuToggle");
const closeSidebarButton = document.getElementById("closeSidebar");

const mobileView = window.matchMedia("(max-width: 1050px)");
let previousFocus = null;

// Sidebar
function openSidebar() {
  if (!mobileView.matches) return;

  previousFocus = document.activeElement;

  sidebar.classList.add("open");
  overlay.classList.add("show");
  document.body.classList.add("sidebar-open");

  menuToggle.setAttribute("aria-expanded", "true");
  menuToggle.setAttribute("aria-label", "Close sidebar");

  closeSidebarButton.focus();
}

function closeSidebar(restoreFocus = true) {
  const wasOpen = sidebar.classList.contains("open");

  sidebar.classList.remove("open");
  overlay.classList.remove("show");
  document.body.classList.remove("sidebar-open");

  menuToggle.setAttribute("aria-expanded", "false");
  menuToggle.setAttribute("aria-label", "Open sidebar");

  if (wasOpen && restoreFocus && mobileView.matches) {
    if (previousFocus && previousFocus.isConnected) {
      previousFocus.focus();
    } else {
      menuToggle.focus();
    }
  }
}

menuToggle.addEventListener("click", () => {
  if (sidebar.classList.contains("open")) {
    closeSidebar();
  } else {
    openSidebar();
  }
});

closeSidebarButton.addEventListener("click", () => {
  closeSidebar();
});

overlay.addEventListener("click", () => {
  closeSidebar();
});

document.addEventListener("keydown", event => {
  if (event.key === "Escape") {
    closeSidebar();
    return;
  }

  if (
    event.key !== "Tab" ||
    !sidebar.classList.contains("open")
  ) return;

  const focusable = [
    ...sidebar.querySelectorAll(
      'a[href], button:not([disabled]), [tabindex]:not([tabindex="-1"])'
    )
  ].filter(element => element.getClientRects().length > 0);

  if (!focusable.length) return;

  const first = focusable[0];
  const last = focusable[focusable.length - 1];

  if (event.shiftKey && document.activeElement === first) {
    event.preventDefault();
    last.focus();
  } else if (!event.shiftKey && document.activeElement === last) {
    event.preventDefault();
    first.focus();
  }
});

mobileView.addEventListener("change", () => {
  if (!mobileView.matches) {
    closeSidebar(false);
  }
});

sidebar.querySelectorAll("a").forEach(link => {
  link.addEventListener("click", () => {
    closeSidebar(false);
  });
});

// Clock
function updateClock() {
  const formatted = new Intl.DateTimeFormat("en-GB", {
    timeZone: "Asia/Colombo",
    weekday: "short",
    day: "2-digit",
    month: "short",
    year: "numeric",
    hour: "2-digit",
    minute: "2-digit",
    hour12: false
  }).format(new Date());

  document.getElementById("currentDate").textContent =
    formatted + " • Asia/Colombo";
}

updateClock();
setInterval(updateClock, 60000);

// Sample queue data
const queue = [
  {
    token: "13",
    name: "Amali Jayasinghe",
    patientId: "MH-PT-0004",
    appointmentId: "APP-2026-1208-08",
    appointment: "10:15 • BP review",
    arrival: "09:55",
    wait: "10 min",
    status: "waiting"
  },
  {
    token: "14",
    name: "Ruwan Jayawardena",
    patientId: "MH-PT-0011",
    appointmentId: "APP-2026-1208-09",
    appointment: "10:30 • Report review",
    arrival: "09:58",
    wait: "7 min",
    status: "waiting"
  },
  {
    token: "15",
    name: "Kumari Wijesinghe",
    patientId: "MH-PT-0006",
    appointmentId: "APP-2026-1208-10",
    appointment: "10:45 • Follow-up",
    arrival: "10:00",
    wait: "5 min",
    status: "waiting"
  },
  {
    token: "16",
    name: "Tharindu Senanayake",
    patientId: "MH-PT-2485",
    appointmentId: "APP-2026-1208-13",
    appointment: "11:20 • BP review",
    arrival: "09:50",
    wait: "15 min",
    status: "waiting"
  },
  {
    token: "17",
    name: "Ravindu De Silva",
    patientId: "MH-PT-0005",
    appointmentId: "APP-2026-1208-14",
    appointment: "11:25 • Follow-up",
    arrival: "09:52",
    wait: "13 min",
    status: "waiting"
  },
  {
    token: "18",
    name: "Nimali Ranasinghe",
    patientId: "MH-PT-0022",
    appointmentId: "APP-2026-1208-15",
    appointment: "11:30 • Follow-up",
    arrival: "10:01",
    wait: "4 min",
    status: "waiting"
  },
  {
    token: "19",
    name: "Gayan Perera",
    patientId: "MH-PT-0023",
    appointmentId: "APP-2026-1208-16",
    appointment: "11:40 • Review",
    arrival: "09:56",
    wait: "9 min",
    status: "waiting"
  },
  {
    token: "12",
    name: "Sahan Fernando",
    patientId: "MH-PT-0001",
    appointmentId: "APP-2026-1208-05",
    appointment: "09:30 • Hypertension follow-up",
    arrival: "09:52",
    wait: "0 min",
    status: "consulting"
  },
  {
    token: "09",
    name: "Malini Dias",
    patientId: "MH-PT-0010",
    appointmentId: "APP-2026-1208-01",
    appointment: "09:00 • BP review",
    arrival: "08:45",
    wait: "0 min",
    status: "completed"
  },
  {
    token: "10",
    name: "Sunil De Silva",
    patientId: "MH-PT-0020",
    appointmentId: "APP-2026-1208-02",
    appointment: "09:15 • ECG review",
    arrival: "09:02",
    wait: "0 min",
    status: "completed"
  },
  {
    token: "11",
    name: "Lakshmi Silva",
    patientId: "MH-PT-0021",
    appointmentId: "APP-2026-1208-03",
    appointment: "09:25 • BP follow-up",
    arrival: "09:10",
    wait: "0 min",
    status: "completed"
  }
];

// Application state
let selectedFilter = "waiting";
let sessionPaused = false;
let nextPatientCalled = false;

// Escape HTML
function escapeHTML(value) {
  return String(value).replace(/[&<>"']/g, character => {
    const map = {
      "&": "&amp;",
      "<": "&lt;",
      ">": "&gt;",
      '"': "&quot;",
      "'": "&#39;"
    };

    return map[character];
  });
}

// Render queue
function renderQueue() {
  const filtered = queue.filter(
    patient => patient.status === selectedFilter
  );

  const tbody = document.getElementById("queueTable");
  tbody.innerHTML = "";

  if (filtered.length === 0) {
    tbody.innerHTML = `
      <tr>
        <td colspan="7" style="text-align:center;padding:30px;">
          No patients in this category.
        </td>
      </tr>
    `;
    return;
  }

  filtered.forEach(patient => {
    const row = document.createElement("tr");
    const id = encodeURIComponent(patient.patientId);

    const statusLabels = {
      waiting: "● Waiting",
      consulting: "● In consultation",
      completed: "● Completed"
    };

    row.innerHTML = `
      <td>${escapeHTML(patient.token)}</td>

      <td>
        ${escapeHTML(patient.name)}
        <small>${escapeHTML(patient.patientId)}</small>
      </td>

      <td>
        ${escapeHTML(patient.appointmentId)}
        <small>${escapeHTML(patient.appointment)}</small>
      </td>

      <td>${escapeHTML(patient.arrival)}</td>
      <td>${escapeHTML(patient.wait)}</td>

      <td>
        <span class="queue-status ${patient.status}">
          ${statusLabels[patient.status]}
        </span>
      </td>

      <td>
        <a href="patient_medical_profile.html?id=${id}">
          View profile
        </a>
      </td>
    `;

    tbody.appendChild(row);
  });
}

// Update statistics
function updateStatistics() {
  const waiting = queue.filter(
    patient => patient.status === "waiting"
  ).length;

  const completed = queue.filter(
    patient => patient.status === "completed"
  ).length;

  const consulting = queue.find(
    patient => patient.status === "consulting"
  );

  document.getElementById("waitingCount").textContent = waiting;
  document.getElementById("completedCount").textContent = completed;

  document.getElementById("nowServing").textContent =
    consulting ? consulting.token : "—";

  document.getElementById("servingDescription").textContent =
    consulting
      ? consulting.name + " • In consultation"
      : "No active consultation";

  document.querySelectorAll(".tab").forEach(tab => {
    const count = queue.filter(
      patient => patient.status === tab.dataset.filter
    ).length;

    const labels = {
      waiting: "Waiting",
      consulting: "In consultation",
      completed: "Completed"
    };

    tab.textContent =
      `${labels[tab.dataset.filter]} • ${count}`;
  });
}

// Filter tabs
document.querySelectorAll(".tab").forEach(tab => {
  tab.addEventListener("click", () => {
    document.querySelectorAll(".tab").forEach(item => {
      item.classList.remove("active");
    });

    tab.classList.add("active");
    selectedFilter = tab.dataset.filter;
    renderQueue();
  });
});

// Pause or resume session
function toggleSession() {
  sessionPaused = !sessionPaused;

  const text = sessionPaused
    ? "▶ Resume session"
    : "Ⅱ Pause session";

  document.getElementById("pauseTopBtn").textContent = text;
  document.getElementById("pauseBottomBtn").textContent = text;

  const status = document.getElementById("sessionStatus");

  status.textContent = sessionPaused
    ? "● Session paused"
    : "● Session active";

  status.style.color =
    sessionPaused ? "#c35a09" : "#00865c";

  status.style.background =
    sessionPaused ? "#fff7e7" : "#e8faf2";

  showToast(
    sessionPaused
      ? "Demo session paused. No backend update was saved."
      : "Demo session resumed. No backend update was saved."
  );
}

document.getElementById("pauseTopBtn")
  .addEventListener("click", toggleSession);

document.getElementById("pauseBottomBtn")
  .addEventListener("click", toggleSession);

// Call next patient
document.getElementById("callNextBtn")
  .addEventListener("click", () => {
    if (sessionPaused) {
      showToast("Resume the session before calling a patient.");
      return;
    }

    const active = queue.find(
      patient => patient.status === "consulting"
    );

    if (active) {
      showToast(
        "Finish or hand over the current consultation first."
      );
      return;
    }

    const next = queue.find(
      patient => patient.status === "waiting"
    );

    if (!next) {
      showToast("There are no waiting patients.");
      return;
    }

    nextPatientCalled = true;

    showToast(
      `Demo call: Token ${next.token} • ${next.name}. No real notification sent.`
    );
  });

// Start next consultation
document.getElementById("startNextBtn")
  .addEventListener("click", () => {
    if (sessionPaused) {
      showToast("Resume the session first.");
      return;
    }

    const active = queue.find(
      patient => patient.status === "consulting"
    );

    if (active) {
      showToast(
        "The current consultation must be completed or handed over."
      );
      return;
    }

    if (!nextPatientCalled) {
      showToast(
        "Call the next patient before starting consultation."
      );
      return;
    }

    showToast(
      "Consultation start requires authenticated backend confirmation."
    );
  });

// Complete visit
document.getElementById("completeVisitBtn")
  .addEventListener("click", () => {
    showToast(
      "Finalize and sign the clinical note before completing the visit."
    );
  });

// Contact nurse
document.getElementById("contactNurseBtn")
  .addEventListener("click", () => {
    showToast(
      "Contact the duty nurse through the clinic's approved communication channel."
    );
  });

// Global search
document.getElementById("globalSearch")
  .addEventListener("keydown", event => {
    if (event.key !== "Enter") return;

    const query = event.target.value.trim();

    if (!query) {
      showToast("Enter a patient name or ID.");
      return;
    }

    window.location.href =
      "patient_search.html?q=" + encodeURIComponent(query);
  });

// Notifications
document.getElementById("notificationBtn")
  .addEventListener("click", () => {
    showToast("No live notification service connected.");
  });

// Toast message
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

// Initial load
renderQueue();
updateStatistics();

console.log("Doctor Queue page loaded.");
