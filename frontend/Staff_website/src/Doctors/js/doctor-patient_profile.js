
// MediCare Connect Patient Medical Profile
// Frontend demonstration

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

// Close when overlay is clicked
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

// Reset sidebar when switching to desktop
mobileView.addEventListener("change", () => {
  if (!mobileView.matches) {
    closeSidebar(false);
  }
});

// Close after navigation
sidebar.querySelectorAll("a").forEach(link => {
  link.addEventListener("click", () => {
    closeSidebar(false);
  });
});

// Current Colombo date and time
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

// Profile tabs
const tabs = document.querySelectorAll(".tab");

tabs.forEach(tab => {
  tab.addEventListener("click", () => {
    tabs.forEach(item => {
      item.classList.remove("active");
    });

    tab.classList.add("active");

    const targetId = tab.dataset.tab;

    if (targetId === "history") {
      window.location.href =
        "medical_history.html?id=MH-PT-0001";
      return;
    }

    const target = document.getElementById(targetId);

    if (target) {
      target.scrollIntoView({
        behavior: "smooth",
        block: "start"
      });
    }
  });
});

// Report links
document.querySelectorAll(".report-link").forEach(link => {
  link.addEventListener("click", event => {
    event.preventDefault();

    const reportId = link.dataset.report;

    showToast(
      `Report ${reportId}: Connect the backend to open the original PDF.`
    );
  });
});

// Global search
document.getElementById("globalSearch")
  .addEventListener("keydown", event => {
    if (event.key !== "Enter") return;

    const query = event.target.value.trim();

    if (!query) {
      showToast("Please enter a patient name or ID.");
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

// Toast messages
let toastTimeout;

function showToast(message) {
  const toast = document.getElementById("toast");

  clearTimeout(toastTimeout);

  toast.textContent = message;
  toast.classList.add("show");

  toastTimeout = setTimeout(() => {
    toast.classList.remove("show");
  }, 3500);
}

// Selected patient
const urlParams = new URLSearchParams(window.location.search);
const patientId = urlParams.get("id") || "MH-PT-0001";

// This static page displays Sahan Fernando only.
if (patientId !== "MH-PT-0001") {
  showToast(
    "This demo displays Sahan Fernando only. Connect the patient API to load the selected record."
  );
}

console.log("Patient Medical Profile loaded:", patientId);
