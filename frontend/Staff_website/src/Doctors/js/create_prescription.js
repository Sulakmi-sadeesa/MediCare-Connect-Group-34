const PRESCRIPTION_API =
  window.MEDICARE_API_BASE_URL || "http://localhost:8080";
const prescriptionToken =
  sessionStorage.getItem("medicare_token") ||
  localStorage.getItem("medicare_token");
let medicines = [];
let selectedPatient = null;
let issuedPrescriptionId = null;
let toastTimer;

function escapeHTML(value) {
  return String(value ?? "").replace(/[&<>"']/g, char => ({
    "&": "&amp;",
    "<": "&lt;",
    ">": "&gt;",
    '"': "&quot;",
    "'": "&#39;"
  })[char]);
}

function notify(message) {
  const toast = document.getElementById("toast");
  toast.textContent = message;
  toast.classList.add("show");
  clearTimeout(toastTimer);
  toastTimer = setTimeout(() => toast.classList.remove("show"), 4000);
}

async function prescriptionRequest(path, options = {}) {
  const response = await fetch(`${PRESCRIPTION_API}${path}`, {
    ...options,
    headers: {
      Authorization: `Bearer ${prescriptionToken}`,
      Accept: "application/json",
      ...(options.body ? { "Content-Type": "application/json" } : {}),
      ...options.headers
    },
    cache: "no-store"
  });

  if (response.status === 401) {
    ["medicare_token", "medicare_user"].forEach(key => {
      sessionStorage.removeItem(key);
      localStorage.removeItem(key);
    });
    window.location.replace("../Authentication/index.html");
    throw new Error("Your session expired. Please sign in again.");
  }

  const text = await response.text();
  let body = {};
  if (text) {
    try {
      body = JSON.parse(text);
    } catch {
      throw new Error("The server returned an invalid response.");
    }
  }
  if (!response.ok) {
    throw new Error(body.message || body.error || body.detail ||
      `Request failed (HTTP ${response.status}).`);
  }
  return body;
}

function currentPatientCode() {
  return selectedPatient?.patientCode || selectedPatient?.patientId || "";
}

function updatePatientDisplay(patient) {
  selectedPatient = patient;
  document.getElementById("patientName").textContent =
    patient.fullName || patient.name || "Patient";
  document.getElementById("patientIdentifier").textContent =
    `Clinic patient ID: ${currentPatientCode()}`;
  document.getElementById("patientStatus").textContent = "Patient loaded";
  document.getElementById("patientLoadStatus").textContent =
    "Patient record loaded from the clinical API.";
  document.getElementById("previewPatient").textContent =
    `${patient.fullName || patient.name || "Patient"} · ${currentPatientCode()}`;
  document.getElementById("reviewPatientProfile").href =
    `patient_medical_profile.html?id=${encodeURIComponent(patient.id)}`;
}

async function loadPatient() {
  const status = document.getElementById("patientLoadStatus");
  const inputCode = document.getElementById("patientCode").value.trim();
  if (!inputCode) {
    status.textContent = "Enter a clinic patient ID.";
    return;
  }

  const button = document.getElementById("loadPatient");
  button.disabled = true;
  status.textContent = "Loading patient record...";
  try {
    const patient = await prescriptionRequest(
      `/api/clinical/patients/lookup?patientCode=${encodeURIComponent(inputCode)}`
    );
    updatePatientDisplay(patient);
  } catch (error) {
    selectedPatient = null;
    document.getElementById("patientName").textContent = "No patient selected";
    document.getElementById("patientIdentifier").textContent =
      "Load a patient by their clinic patient ID.";
    document.getElementById("patientStatus").textContent = "Patient required";
    status.textContent = error.message;
  } finally {
    button.disabled = false;
  }
}

function makeMedicine() {
  return {
    name: "",
    strength: "",
    form: "Tablet",
    dose: "",
    route: "Oral",
    frequency: "",
    duration: "",
    quantity: "",
    instructions: ""
  };
}

function renderMedicines() {
  const container = document.getElementById("medicineContainer");
  container.replaceChildren();

  medicines.forEach((medicine, index) => {
    const card = document.createElement("section");
    card.className = "card medicine-card";
    card.innerHTML = `
      <div class="sectionhead">
        <h2>${escapeHTML(medicine.name || "New medicine")}</h2>
        <button class="btn outline removeMedicine" type="button"
          data-index="${index}">Remove row</button>
      </div>
      <p class="subtitle">Prescription item · Complete all required fields</p>
      <div class="three">
        <label>Medicine *
          <input data-index="${index}" data-field="name"
            value="${escapeHTML(medicine.name)}" required>
        </label>
        <label>Strength *
          <input data-index="${index}" data-field="strength"
            value="${escapeHTML(medicine.strength)}" required>
        </label>
        <label>Form *
          <select data-index="${index}" data-field="form">
            ${["Tablet", "Capsule", "Liquid", "Other"].map(value =>
              `<option ${medicine.form === value ? "selected" : ""}>${value}</option>`
            ).join("")}
          </select>
        </label>
        <label>Dose *
          <input data-index="${index}" data-field="dose"
            value="${escapeHTML(medicine.dose)}" required>
        </label>
        <label>Route *
          <select data-index="${index}" data-field="route">
            ${["Oral", "Topical", "Other"].map(value =>
              `<option ${medicine.route === value ? "selected" : ""}>${value}</option>`
            ).join("")}
          </select>
        </label>
        <label>Frequency *
          <input data-index="${index}" data-field="frequency"
            value="${escapeHTML(medicine.frequency)}" required>
        </label>
      </div>
      <div class="two">
        <label>Duration (days) *
          <input type="number" min="1" max="365" step="1"
            data-index="${index}" data-field="duration"
            value="${escapeHTML(medicine.duration)}" required>
        </label>
        <label>Quantity *
          <input type="number" min="1" step="1"
            data-index="${index}" data-field="quantity"
            value="${escapeHTML(medicine.quantity)}" required>
        </label>
      </div>
      <label>Medicine instructions
        <textarea data-index="${index}" data-field="instructions"
          rows="2">${escapeHTML(medicine.instructions)}</textarea>
      </label>
    `;
    container.append(card);
  });

  document.getElementById("medicineCount").textContent =
    `${medicines.length} medicine${medicines.length === 1 ? "" : "s"} · Draft only`;
  updatePreview();
}

function updatePreview() {
  const preview = document.getElementById("prescriptionPreview");
  preview.replaceChildren();
  if (medicines.length === 0) {
    const note = document.createElement("p");
    note.className = "note";
    note.textContent = "No medicines have been added.";
    preview.append(note);
  } else {
    medicines.forEach(medicine => {
      const item = document.createElement("div");
      item.className = "previewmedicine";
      const title = document.createElement("b");
      title.textContent = [medicine.name, medicine.strength, medicine.form]
        .filter(Boolean).join(" · ");
      const details = document.createElement("p");
      details.textContent = [medicine.dose, medicine.route, medicine.frequency]
        .filter(Boolean).join(" · ");
      const duration = document.createElement("p");
      duration.textContent = `Duration: ${medicine.duration || "—"} days · Quantity: ${medicine.quantity || "—"}`;
      const instructions = document.createElement("p");
      instructions.textContent = medicine.instructions || "";
      item.append(title, details, duration, instructions);
      preview.append(item);
    });
  }
  const reviewDate = document.getElementById("reviewDate").value;
  document.getElementById("previewReviewDate").textContent =
    reviewDate
      ? `Review date: ${new Date(`${reviewDate}T00:00:00`).toLocaleDateString()}`
      : "Review date: Not selected";
}

function markDraftChanged() {
  if (!issuedPrescriptionId) {
    document.getElementById("draftStatus").textContent =
      "● Draft • Unsaved changes";
  }
  updatePreview();
}

function addMedicine() {
  if (issuedPrescriptionId) return;
  medicines.push(makeMedicine());
  renderMedicines();
  const lastCard = document.querySelectorAll(".medicine-card");
  lastCard[lastCard.length - 1]?.scrollIntoView({
    behavior: "smooth",
    block: "center"
  });
  lastCard[lastCard.length - 1]?.querySelector("input")?.focus();
}

function medicinePayload(medicine, index) {
  const durationDays = Number(medicine.duration);
  const quantity = Number(medicine.quantity);
  const required = [
    ["name", medicine.name],
    ["strength", medicine.strength],
    ["dose", medicine.dose],
    ["route", medicine.route],
    ["frequency", medicine.frequency]
  ];
  const missing = required.find(([, value]) => !String(value || "").trim());
  if (missing) {
    throw new Error(`Complete ${missing[0]} for medicine ${index + 1}.`);
  }
  if (!Number.isInteger(durationDays) || durationDays < 1 || durationDays > 365) {
    throw new Error(`Duration for medicine ${index + 1} must be 1–365 whole days.`);
  }
  if (!Number.isInteger(quantity) || quantity < 1) {
    throw new Error(`Quantity for medicine ${index + 1} must be a positive whole number.`);
  }

  const notes = [
    `Form: ${medicine.form}`,
    `Route: ${medicine.route}`,
    medicine.instructions.trim()
  ].filter(Boolean).join(". ");
  return {
    medicineName: `${medicine.name.trim()} ${medicine.strength.trim()}`,
    dosage: `${medicine.dose.trim()} (${medicine.form}; ${medicine.route})`,
    frequency: medicine.frequency.trim(),
    durationDays,
    quantity,
    notes
  };
}

document.addEventListener("DOMContentLoaded", () => {
  document.getElementById("clock").textContent =
    new Intl.DateTimeFormat("en-GB", {
      timeZone: "Asia/Colombo",
      weekday: "short",
      day: "2-digit",
      month: "short",
      year: "numeric",
      hour: "2-digit",
      minute: "2-digit"
    }).format(new Date()) + " · Asia/Colombo";

  if (!prescriptionToken) {
    document.getElementById("patientLoadStatus").textContent =
      "Sign in with an active doctor account to issue prescriptions.";
    return;
  }

  const today = new Date();
  document.getElementById("reviewDate").min =
    `${today.getFullYear()}-${String(today.getMonth() + 1).padStart(2, "0")}-${String(today.getDate()).padStart(2, "0")}`;

  const patientCodeInput = document.getElementById("patientCode");
  const params = new URLSearchParams(window.location.search);
  const patientCode = params.get("patientCode") || params.get("patient");
  const patientId = params.get("patientId");

  document.getElementById("loadPatient")
    .addEventListener("click", loadPatient);
  patientCodeInput.addEventListener("keydown", event => {
    if (event.key === "Enter") {
      event.preventDefault();
      loadPatient();
    }
  });

  if (patientCode) {
    patientCodeInput.value = patientCode;
    loadPatient();
  } else if (patientId && /^\d+$/.test(patientId)) {
    prescriptionRequest(`/api/clinical/patients/${encodeURIComponent(patientId)}`)
      .then(updatePatientDisplay)
      .catch(error => {
        document.getElementById("patientLoadStatus").textContent = error.message;
      });
  }

  document.getElementById("medicineContainer")
    .addEventListener("input", event => {
      const field = event.target.dataset.field;
      const index = Number(event.target.dataset.index);
      if (!field || !medicines[index]) return;
      medicines[index][field] = event.target.value;
      markDraftChanged();
      const title = event.target.closest(".medicine-card")?.querySelector("h2");
      if (field === "name" && title) title.textContent = event.target.value || "New medicine";
    });
  document.getElementById("medicineContainer")
    .addEventListener("change", event => {
      const field = event.target.dataset.field;
      const index = Number(event.target.dataset.index);
      if (!field || !medicines[index]) return;
      medicines[index][field] = event.target.value;
      markDraftChanged();
    });
  document.getElementById("medicineContainer")
    .addEventListener("click", event => {
      const button = event.target.closest(".removeMedicine");
      if (!button || issuedPrescriptionId) return;
      medicines.splice(Number(button.dataset.index), 1);
      renderMedicines();
      markDraftChanged();
    });
  document.getElementById("addMedicine").addEventListener("click", addMedicine);
  document.getElementById("addAnother").addEventListener("click", addMedicine);
  document.getElementById("generalInstructions")
    .addEventListener("input", markDraftChanged);
  document.getElementById("reviewDate")
    .addEventListener("change", markDraftChanged);

  document.querySelectorAll(".reviewCheck").forEach(check => {
    check.addEventListener("change", () => {
      const completed = [...document.querySelectorAll(".reviewCheck")]
        .every(item => item.checked);
      document.getElementById("reviewWarning").querySelector("b").textContent =
        completed ? "Manual review checklist completed" : "Review not yet completed";
    });
  });

  document.getElementById("saveDraft").addEventListener("click", () => {
    if (issuedPrescriptionId) return;
    document.getElementById("draftStatus").textContent =
      "● Draft • Saved in this page";
    notify("Draft is held in this page only; no database draft endpoint is available.");
  });

  document.getElementById("issuePrescription")
    .addEventListener("click", async event => {
      if (issuedPrescriptionId) return;
      if (!selectedPatient) {
        notify("Load a patient record before issuing a prescription.");
        return;
      }

      const checklist = [...document.querySelectorAll(".reviewCheck")];
      if (checklist.some(item => !item.checked)) {
        notify("Complete the clinician review checklist first.");
        return;
      }
      if (medicines.length === 0) {
        notify("Add at least one medicine.");
        return;
      }

      let medicineItems;
      try {
        medicineItems = medicines.map(medicinePayload);
      } catch (error) {
        notify(error.message);
        return;
      }

      const instructionParts = [
        document.getElementById("generalInstructions").value.trim(),
        document.getElementById("reviewDate").value
          ? `Follow-up review date: ${document.getElementById("reviewDate").value}. This date does not schedule an appointment.`
          : ""
      ].filter(Boolean);
      const button = event.currentTarget;
      button.disabled = true;
      try {
        const response = await prescriptionRequest(
          "/api/clinical/prescriptions",
          {
            method: "POST",
            body: JSON.stringify({
              patientId: selectedPatient.id,
              instructions: instructionParts.join("\n"),
              medicines: medicineItems
            })
          }
        );
        issuedPrescriptionId = response.id;
        document.getElementById("draftStatus").textContent =
          `● Issued • Prescription #${response.id}`;
        document.getElementById("previewBadge").textContent = "Issued";
        document.getElementById("issuedPrescriptionStatus").textContent =
          `Prescription #${response.id} issued`;
        document.getElementById("issuedPrescriptionDetail").textContent =
          `Saved for ${selectedPatient.fullName || selectedPatient.name || "the selected patient"} in the clinic database.`;
        document.getElementById("medicineContainer")
          .querySelectorAll("input, select, textarea, button")
          .forEach(control => control.disabled = true);
        document.getElementById("addMedicine").disabled = true;
        document.getElementById("addAnother").disabled = true;
        document.getElementById("saveDraft").disabled = true;
        button.textContent = "Prescription issued";
        notify("Prescription issued and saved to the clinic database.");
      } catch (error) {
        notify(error.message);
        button.disabled = false;
      }
    });

  renderMedicines();
});
