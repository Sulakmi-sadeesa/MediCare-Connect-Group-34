
// MediCare Connect - Create Prescription
// Frontend demonstration only

// Sidebar
const sidebar = document.getElementById("sidebar");
const overlay = document.getElementById("overlay");
const menuToggle = document.getElementById("menuToggle");
const closeSidebarButton = document.getElementById("closeSidebar");
const mobileBreakpoint = window.matchMedia("(max-width: 1050px)");

let previousFocus = null;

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

mobileBreakpoint.addEventListener("change", () => {
  if (!mobileBreakpoint.matches) {
    closeSidebar(false);
  }
});

sidebar.querySelectorAll("a").forEach(link => {
  link.addEventListener("click", () => closeSidebar(false));
});

// Clock
function updateClock() {
  document.getElementById("clock").textContent =
    new Intl.DateTimeFormat("en-GB", {
      timeZone: "Asia/Colombo",
      weekday: "short",
      day: "2-digit",
      month: "short",
      year: "numeric",
      hour: "2-digit",
      minute: "2-digit"
    }).format(new Date()) + " • Asia/Colombo";
}

updateClock();
setInterval(updateClock, 60000);

// Toast
let toastTimer;

function notify(message) {
  const toast = document.getElementById("toast");

  toast.textContent = message;
  toast.classList.add("show");

  clearTimeout(toastTimer);

  toastTimer = setTimeout(() => {
    toast.classList.remove("show");
  }, 4000);
}

// Sample medicines - not prescribing advice
const sampleMedicines = [
  {
    name: "Amlodipine",
    strength: "5 mg",
    form: "Tablet",
    dose: "1 tablet",
    route: "Oral",
    frequency: "Once daily",
    duration: "30 days",
    quantity: "30 tablets",
    instructions:
      "Proposed repeat of recorded regimen; confirm directions during clinician review."
  },
  {
    name: "Atorvastatin",
    strength: "10 mg",
    form: "Tablet",
    dose: "1 tablet",
    route: "Oral",
    frequency: "Once daily at night",
    duration: "30 days",
    quantity: "30 tablets",
    instructions:
      "From recorded external list; confirm indication and current use before issue."
  }
];

let medicines = structuredClone(sampleMedicines);
let draftDirty = true;

// Escape HTML
function escapeHTML(value) {
  return String(value ?? "").replace(/[&<>"']/g, char => ({
    "&": "&amp;",
    "<": "&lt;",
    ">": "&gt;",
    '"': "&quot;",
    "'": "&#39;"
  })[char]);
}

// Render select
function selectField(index, field, options, selected) {
  const values = [...new Set([...options, selected])];

  return `
    <select data-index="${index}" data-field="${field}">
      ${values.map(value => `
        <option value="${escapeHTML(value)}"
          ${value === selected ? "selected" : ""}>
          ${escapeHTML(value)}
        </option>
      `).join("")}
    </select>
  `;
}

// Render medicine editor
function renderMedicines() {
  const container = document.getElementById("medicineContainer");

  container.innerHTML = medicines.map((med, index) => `
    <section class="card medicine-card">
      <div class="sectionhead">
        <h2>${escapeHTML(med.name || "New medicine")}</h2>
        <button class="btn outline removeMedicine"
          type="button" data-index="${index}">
          ♧ Remove row
        </button>
      </div>

      <p class="subtitle">Proposed medicine • Editable draft</p>

      <div class="three">
        <label>Medicine *
          <input data-index="${index}" data-field="name"
            value="${escapeHTML(med.name)}">
        </label>

        <label>Strength *
          <input data-index="${index}" data-field="strength"
            value="${escapeHTML(med.strength)}">
        </label>

        <label>Form *
          ${selectField(index, "form",
            ["Tablet", "Capsule", "Liquid", "Other"], med.form)}
        </label>

        <label>Dose *
          <input data-index="${index}" data-field="dose"
            value="${escapeHTML(med.dose)}">
        </label>

        <label>Route *
          ${selectField(index, "route",
            ["Oral", "Topical", "Other"], med.route)}
        </label>

        <label>Frequency *
          <input data-index="${index}" data-field="frequency"
            value="${escapeHTML(med.frequency)}">
        </label>
      </div>

      <div class="two">
        <label>Duration *
          <input data-index="${index}" data-field="duration"
            value="${escapeHTML(med.duration)}">
        </label>

        <label>Quantity *
          <input data-index="${index}" data-field="quantity"
            value="${escapeHTML(med.quantity)}">
        </label>
      </div>

      <label>Medicine instructions
        <textarea data-index="${index}"
          data-field="instructions"
          rows="2">${escapeHTML(med.instructions)}</textarea>
      </label>
    </section>
  `).join("");

  updatePreview();
}

// Live preview
function updatePreview() {
  const preview = document.getElementById("prescriptionPreview");

  preview.innerHTML = medicines.length
    ? medicines.map(med => `
      <div class="previewmedicine">
        <b>${escapeHTML(med.name)} ${escapeHTML(med.strength)}
          • ${escapeHTML(med.form)}</b>
        <p>${escapeHTML(med.dose)} • ${escapeHTML(med.route)}
          • ${escapeHTML(med.frequency)}</p>
        <p>${escapeHTML(med.duration)}
          • Quantity ${escapeHTML(med.quantity)}</p>
        <a>Proposed repeat • Review required</a>
      </div>
    `).join("")
    : '<p class="note">No medicines added yet.</p>';

  const count = medicines.length;

  document.getElementById("medicineCount").textContent =
    `${count} proposed medicine${count === 1 ? "" : "s"} • Draft only`;

  const reviewDate = document.getElementById("reviewDate").value;

  if (reviewDate) {
    const [year, month, day] = reviewDate.split("-").map(Number);
    const date = new Date(Date.UTC(year, month - 1, day));

    document.getElementById("previewReviewDate").textContent =
      "Review date: " + date.toLocaleDateString("en-GB", {
        day: "2-digit",
        month: "short",
        year: "numeric",
        timeZone: "UTC"
      });
  } else {
    document.getElementById("previewReviewDate").textContent =
      "Review date: Not selected";
  }
}

// Medicine field changes
document.getElementById("medicineContainer")
  .addEventListener("input", handleMedicineChange);

document.getElementById("medicineContainer")
  .addEventListener("change", handleMedicineChange);

function handleMedicineChange(event) {
  const field = event.target.dataset.field;
  const index = Number(event.target.dataset.index);

  if (!field || !medicines[index]) return;

  medicines[index][field] = event.target.value;
  markDirty();
  updatePreview();

  if (field === "name") {
    const card = event.target.closest(".medicine-card");
    card.querySelector("h2").textContent =
      event.target.value || "New medicine";
  }
}

// Remove medicine
document.getElementById("medicineContainer")
  .addEventListener("click", event => {
    const button = event.target.closest(".removeMedicine");
    if (!button) return;

    const index = Number(button.dataset.index);

    medicines.splice(index, 1);
    markDirty();
    renderMedicines();
    notify("Medicine removed from the draft.");
  });

// Add medicine
function addMedicine() {
  const search = document.getElementById("medicineSearch");
  const name = search.value.trim();

  medicines.push({
    name: name,
    strength: "",
    form: "Tablet",
    dose: "",
    route: "Oral",
    frequency: "",
    duration: "",
    quantity: "",
    instructions: ""
  });

  search.value = "";
  markDirty();
  renderMedicines();

  const cards = document.querySelectorAll(".medicine-card");
  const lastCard = cards[cards.length - 1];

  lastCard.scrollIntoView({
    behavior: "smooth",
    block: "center"
  });

  lastCard.querySelector("input").focus();
}

document.getElementById("addMedicine")
  .addEventListener("click", addMedicine);

document.getElementById("addAnother")
  .addEventListener("click", addMedicine);

// Repeat sample history
document.getElementById("repeatHistory")
  .addEventListener("click", () => {
    if (
      medicines.length > 0 &&
      !confirm("Replace the current draft with illustrative history medicines?")
    ) {
      return;
    }

    medicines = structuredClone(sampleMedicines);
    markDirty();
    renderMedicines();
    notify("Illustrative history medicines loaded for review.");
  });

// Track draft state
function markDirty() {
  draftDirty = true;

  document.getElementById("draftStatus").textContent =
    "● Draft • Unsaved changes";
}

document.getElementById("generalInstructions")
  .addEventListener("input", markDirty);

document.getElementById("reviewDate")
  .addEventListener("change", () => {
    markDirty();
    updatePreview();
  });

document.getElementById("repeatAuth")
  .addEventListener("change", markDirty);

// Review checklist
const reviewChecks = document.querySelectorAll(".reviewCheck");

reviewChecks.forEach(checkbox => {
  checkbox.addEventListener("change", updateReviewStatus);
});

function updateReviewStatus() {
  const completed = [...reviewChecks].every(check => check.checked);
  const warning = document.getElementById("reviewWarning");

  if (completed) {
    warning.innerHTML = `
      <b>Manual review checklist completed</b>
      <p>All review boxes are checked. This does not represent
      automated safety clearance or a clinical signature.</p>
    `;
  } else {
    warning.innerHTML = `
      <b>Review not yet completed</b>
      <p>No safety check has been validated by this demo.
      Use appropriate clinical references and document your
      review before issuing.</p>
    `;
  }
}

// Collect draft
function collectDraft() {
  return {
    prescriptionId: "RX-2026-00186",
    patientId: "MH-PT-0001",
    consultationId: "CON-2026-00186",
    status: "DRAFT",
    medicines: structuredClone(medicines),
    instructions: document.getElementById("generalInstructions").value,
    reviewDate: document.getElementById("reviewDate").value,
    repeatAuthorisation: document.getElementById("repeatAuth").value
  };
}

// Save draft - page memory only
let savedDraft = null;

document.getElementById("saveDraft").addEventListener("click", () => {
  savedDraft = collectDraft();
  draftDirty = false;

  document.getElementById("draftStatus").textContent =
    "● Draft • Saved in page";

  notify("Draft captured in page memory only. Backend save is not connected.");
});

// Validate required fields
function validateMedicines() {
  if (medicines.length === 0) {
    notify("Add at least one medicine.");
    return false;
  }

  const requiredFields = [
    "name", "strength", "form", "dose",
    "route", "frequency", "duration", "quantity"
  ];

  for (let index = 0; index < medicines.length; index++) {
    const med = medicines[index];

    for (const field of requiredFields) {
      if (!String(med[field] || "").trim()) {
        notify(`Complete ${field} for medicine ${index + 1}.`);

        const input = document.querySelector(
          `[data-index="${index}"][data-field="${field}"]`
        );

        if (input) input.focus();
        return false;
      }
    }
  }

  return true;
}

// Sign and issue - demo validation only
document.getElementById("issuePrescription")
  .addEventListener("click", () => {
    if (!validateMedicines()) return;

    const allReviewed = [...reviewChecks]
      .every(checkbox => checkbox.checked);

    if (!allReviewed) {
      notify("Complete the clinician review checklist first.");
      return;
    }

    if (!document.getElementById("reviewDate").value) {
      notify("Select a review date.");
      return;
    }

    notify(
      "Review checks passed. Actual signing and issuing require an authenticated clinical backend. Nothing has been issued."
    );
  });

// Global search
document.getElementById("globalSearch")
  .addEventListener("keydown", event => {
    if (event.key === "Enter") {
      const query = event.target.value.trim();

      window.location.href =
        "patient_search.html?q=" + encodeURIComponent(query);
    }
  });

// Initial render
renderMedicines();
updateReviewStatus();
