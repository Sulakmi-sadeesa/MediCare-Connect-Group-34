
// MediCare Connect - Patient Consultation
// Frontend demo only. No backend clinical signing.

const sidebar = document.getElementById("sidebar");
const overlay = document.getElementById("overlay");
const menuToggle = document.getElementById("menuToggle");
const closeSidebarButton = document.getElementById("closeSidebar");

const mobileBreakpoint = window.matchMedia("(max-width: 1050px)");
let previousFocus = null;

// Open mobile sidebar
function openSidebar() {
  if (!mobileBreakpoint.matches) return;

  previousFocus = document.activeElement;

  sidebar.classList.add("open");
  overlay.classList.add("show");
  document.body.classList.add("sidebar-open");

  menuToggle.setAttribute("aria-expanded", "true");
  menuToggle.setAttribute("aria-label", "Close sidebar");

  closeSidebarButton.focus();
}

// Close mobile sidebar
function closeSidebar(restoreFocus = true) {
  const wasOpen = sidebar.classList.contains("open");

  sidebar.classList.remove("open");
  overlay.classList.remove("show");
  document.body.classList.remove("sidebar-open");

  menuToggle.setAttribute("aria-expanded", "false");
  menuToggle.setAttribute("aria-label", "Open sidebar");

  if (
    wasOpen &&
    restoreFocus &&
    mobileBreakpoint.matches &&
    previousFocus
  ) {
    previousFocus.focus();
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
closeSidebarButton.addEventListener("click", () => {
  closeSidebar();
});

// Close when overlay is clicked
overlay.addEventListener("click", () => {
  closeSidebar();
});

// Escape key and focus trap
document.addEventListener("keydown", (event) => {
  if (!sidebar.classList.contains("open")) return;

  if (event.key === "Escape") {
    closeSidebar();
    return;
  }

  if (event.key !== "Tab") return;

  const focusable = [
    ...sidebar.querySelectorAll(
      'a[href], button:not([disabled]), input:not([disabled]), select:not([disabled]), textarea:not([disabled]), [tabindex]:not([tabindex="-1"])'
    )
  ].filter((element) => element.getClientRects().length > 0);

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
function handleScreenChange() {
  if (!mobileBreakpoint.matches) {
    closeSidebar(false);
  }
}

mobileBreakpoint.addEventListener("change", handleScreenChange);

// Close mobile sidebar after navigation
sidebar.querySelectorAll("a").forEach((link) => {
  link.addEventListener("click", () => {
    closeSidebar(false);
  });
});

// Current time - Asia/Colombo
function updateClock() {
  const clock = document.getElementById("clock");

  const date = new Intl.DateTimeFormat("en-GB", {
    timeZone: "Asia/Colombo",
    weekday: "short",
    day: "2-digit",
    month: "short",
    year: "numeric",
    hour: "2-digit",
    minute: "2-digit"
  }).format(new Date());

  clock.textContent = date + " • Asia/Colombo";
}

updateClock();
setInterval(updateClock, 60000);

// Toast notification
let toastTimer;

function notify(message) {
  const toast = document.getElementById("toast");

  toast.textContent = message;
  toast.classList.add("show");

  clearTimeout(toastTimer);

  toastTimer = setTimeout(() => {
    toast.classList.remove("show");
  }, 3800);
}

// Track form changes
const inputs = [
  ...document.querySelectorAll(
    ".left input, .left textarea, .left select"
  )
];

let dirty = true;

inputs.forEach((input) => {
  input.addEventListener("input", () => {
    dirty = true;

    document.getElementById("draftBadge").textContent =
      "● Draft • Unsaved changes";
  });

  input.addEventListener("change", () => {
    dirty = true;

    document.getElementById("draftBadge").textContent =
      "● Draft • Unsaved changes";
  });
});

// Form field IDs
const draftFields = [
  "complaint",
  "history",
  "duration",
  "negatives",
  "bp",
  "pulse",
  "weight",
  "temperature",
  "examination",
  "assessment",
  "investigations",
  "management",
  "followup",
  "followupType",
  "instructions"
];

// Collect form data
function draftData() {
  return Object.fromEntries(
    draftFields.map((id) => [
      id,
      document.getElementById(id).value
    ])
  );
}

// Save draft in page memory only
let lastDraft = null;

document.getElementById("saveDraft").addEventListener("click", () => {
  lastDraft = draftData();
  dirty = false;

  const time = new Intl.DateTimeFormat("en-GB", {
    timeZone: "Asia/Colombo",
    hour: "2-digit",
    minute: "2-digit"
  }).format(new Date());

  document.getElementById("saveStatus").textContent =
    "Draft saved in this page at " +
    time +
    " • Not submitted to server.";

  document.getElementById("draftBadge").textContent =
    "● Draft • Saved locally in page";

  notify(
    "Draft captured in this page only. Backend save is not connected."
  );
});

// Add diagnosis
document.getElementById("addDiagnosis").addEventListener("click", () => {
  const diagnosis = prompt(
    "Enter diagnosis / problem description:"
  );

  if (!diagnosis || !diagnosis.trim()) {
    return;
  }

  const field = document.getElementById("assessment");

  field.value +=
    (field.value.trim() ? "\n" : "") +
    diagnosis.trim();

  field.dispatchEvent(new Event("input", {
    bubbles: true
  }));

  notify("Diagnosis added to the unsigned draft.");
});

// Finalize consultation validation
document.getElementById("finalize").addEventListener("click", () => {
  const missing = [
    ...document.querySelectorAll('[data-required="true"]')
  ].filter((field) => !field.value.trim());

  if (missing.length > 0) {
    missing[0].focus();

    notify(
      "Complete all required (*) fields before final review."
    );

    return;
  }

  const requiredChecks = [
    "identityConfirmed",
    "historyConfirmed",
    "reviewConfirmed",
    "allergyConfirmed",
    "instructionsConfirmed"
  ];

  const incomplete = requiredChecks.some((id) => {
    return !document.getElementById(id).checked;
  });

  if (incomplete) {
    notify(
      "Complete every review checkbox before finalization."
    );

    return;
  }

  notify(
    "Review checks passed. Actual clinical signing requires an authenticated backend; no record was finalized."
  );
});

// Global patient search
document.getElementById("globalSearch").addEventListener("keydown", (event) => {
  if (event.key === "Enter") {
    const query = event.target.value.trim();

    window.location.href =
      "patient_search.html?q=" +
      encodeURIComponent(query);
  }
});
