
// MediCare Connect Doctor Dashboard
// Frontend demonstration functionality

const sidebar = document.getElementById("sidebar");
const overlay = document.getElementById("sidebarOverlay");
const menuToggle = document.getElementById("menuToggle");
const closeSidebarBtn = document.getElementById("closeSidebar");

const mobileView = window.matchMedia("(max-width: 1050px)");

let previousFocus = null;

// Open sidebar
function openSidebar() {
  if (!mobileView.matches) return;

  previousFocus = document.activeElement;

  sidebar.classList.add("open");
  overlay.classList.add("show");
  document.body.classList.add("sidebar-open");

  menuToggle.setAttribute("aria-expanded", "true");
  menuToggle.setAttribute("aria-label", "Close sidebar");

  closeSidebarBtn.focus();
}

// Close sidebar
function closeSidebar(restoreFocus = true) {
  const wasOpen = sidebar.classList.contains("open");

  sidebar.classList.remove("open");
  overlay.classList.remove("show");
  document.body.classList.remove("sidebar-open");

  menuToggle.setAttribute("aria-expanded", "false");
  menuToggle.setAttribute("aria-label", "Open sidebar");

  if (wasOpen && restoreFocus && mobileView.matches) {
    if (previousFocus) {
      previousFocus.focus();
    }
  }
}

// Toggle sidebar
menuToggle.addEventListener("click", () => {
  if (sidebar.classList.contains("open")) {
    closeSidebar();
  } else {
    openSidebar();
  }
});

// Close button
closeSidebarBtn.addEventListener("click", () => {
  closeSidebar();
});

// Overlay click
overlay.addEventListener("click", () => {
  closeSidebar();
});

// Keyboard navigation
document.addEventListener("keydown", event => {
  if (!sidebar.classList.contains("open")) return;

  if (event.key === "Escape") {
    closeSidebar();
    return;
  }

  if (event.key !== "Tab") return;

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
  } else if (
    !event.shiftKey &&
    document.activeElement === last
  ) {
    event.preventDefault();
    first.focus();
  }
});

// Close when switching to desktop
mobileView.addEventListener("change", () => {
  if (!mobileView.matches) {
    closeSidebar(false);
  }
});

// Close after sidebar navigation
sidebar.querySelectorAll("a").forEach(link => {
  link.addEventListener("click", () => {
    closeSidebar(false);
  });
});

// Current date and time
function updateDateTime() {
  const now = new Date();

  const date = new Intl.DateTimeFormat("en-GB", {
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
    date + " • Asia/Colombo";
}

updateDateTime();
setInterval(updateDateTime, 60000);

// Search patient
const globalSearch = document.getElementById("globalSearch");

globalSearch.addEventListener("keydown", event => {
  if (event.key === "Enter") {
    const searchValue = globalSearch.value.trim();

    if (searchValue === "") {
      showToast("Please enter a patient name or ID.");
      return;
    }

    window.location.href =
      "patient_search.html?q=" + encodeURIComponent(searchValue);
  }
});

// Notifications
document.getElementById("notificationBtn")
  .addEventListener("click", () => {
    showToast("You have 4 outstanding clinical tasks.");
  });

// Toast notification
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

// Dashboard sample data
const dashboardData = {
  appointments: 18,
  waiting: 7,
  consulting: 1,
  completed: 3,
  scheduled: 7,
  channel: "C-01",
  room: "Room 04",
  doctor: "Dr. Ayesha Fernando"
};

// Progress bar
function updateProgress() {
  const percentage = dashboardData.appointments > 0
    ? (dashboardData.completed / dashboardData.appointments) * 100
    : 0;

  const progressFill = document.querySelector(".progress-fill");
  const progressTrack = document.querySelector(".progress-track");

  if (progressFill) {
    progressFill.style.width =
      Math.min(100, Math.max(0, percentage)) + "%";
  }

  if (progressTrack) {
    progressTrack.setAttribute(
      "aria-valuenow",
      String(dashboardData.completed)
    );
  }
}

updateProgress();

// Current selected patient
const currentPatient = {
  id: "MH-PT-0001",
  name: "Sahan Fernando",
  token: 12,
  consultationId: "CON-2026-00186"
};

// Demo-only patient navigation context
// Do not store clinical records in browser storage
sessionStorage.setItem(
  "doctorSelectedPatientId",
  currentPatient.id
);

console.log("MediCare Connect Doctor Dashboard loaded.");
