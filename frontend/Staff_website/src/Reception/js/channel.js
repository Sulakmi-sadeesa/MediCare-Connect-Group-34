
/* =========================================
   MEDICARE CONNECT - RECEPTION QUEUE
   Frontend demonstration
========================================= */

const $ = (id) => document.getElementById(id);

const channelData = {};

let selectedDepartment = "General Medicine";
let currentPage = 1;
const pageSize = 5;
let toastTimer;

/* =========================================
   HELPERS
========================================= */

function showToast(message) {
  const toast = $("toast");
  toast.textContent = message;
  toast.classList.add("show");

  clearTimeout(toastTimer);
  toastTimer = setTimeout(() => {
    toast.classList.remove("show");
  }, 3500);
}

function escapeHTML(value) {
  return String(value).replace(/[&<>"']/g, (char) => ({
    "&": "&amp;",
    "<": "&lt;",
    ">": "&gt;",
    '"': "&quot;",
    "'": "&#39;"
  }[char]));
}

function getData() {
  return channelData[selectedDepartment];
}

function getWaitingPatients() {
  return getData().patients
    .filter(p => p.status === "Waiting")
    .sort((a, b) => a.token - b.token);
}

function getNextPatient() {
  return getWaitingPatients()[0] || null;
}

/* =========================================
   DATE AND NAVIGATION
========================================= */

function updateDate() {
  const now = new Date();

  $("currentDate").textContent =
    now.toLocaleString("en-GB", {
      weekday: "short",
      day: "2-digit",
      month: "short",
      year: "numeric",
      hour: "2-digit",
      minute: "2-digit",
      timeZone: "Asia/Colombo"
    }) + " • Asia/Colombo";
}

$("addWalkin").addEventListener("click", () => {
  window.location.href = "walk_in_patient.html";
});

/* =========================================
   DEPARTMENT SELECTION
========================================= */

function updateDepartment() {
  selectedDepartment = $("department").value;
  const data = getData();

  $("doctor").innerHTML =
    `<option>${escapeHTML(data.doctor)}</option>`;

  $("channel").innerHTML =
    `<option>${escapeHTML(data.channel)}</option>`;

  currentPage = 1;
  $("patientSearch").value = "";
  $("statusFilter").value = "all";

  renderAll();
}

$("department").addEventListener("change", updateDepartment);

/* =========================================
   STATISTICS
========================================= */

function renderStats() {
  const data = getData();

  const remaining = Math.max(0, data.capacity - data.assigned);

  $("waitingCount").textContent = data.waitingTotal;
  $("averageWait").textContent = data.averageWait + " min";
  $("completedCount").textContent = data.completed;
  $("capacityCount").textContent =
    data.assigned + " / " + data.capacity;

  $("capacityText").textContent =
    remaining + " available • Active session";

  $("sessionStatus").textContent =
    selectedDepartment + " • Active";

  $("sessionAvailability").textContent =
    data.assigned + " / " + data.capacity +
    " assigned • " + remaining + " spaces remaining";

  $("waitingSubtitle").textContent =
    selectedDepartment + " • Checked-in patients";

  $("currentRoom").textContent = data.room;
}

/* =========================================
   CURRENT TOKEN
========================================= */

function renderCurrentToken() {
  const current = getData().current;

  if (!current) {
    $("currentToken").textContent = "--";
    $("currentPatient").textContent = "No current consultation";
    $("currentPatientId").textContent = "";
    $("currentDescription").textContent =
      "Waiting for the clinical team to start the next consultation.";
    return;
  }

  $("currentToken").textContent =
    String(current.token).padStart(2, "0");

  $("currentPatient").textContent = current.name;

  $("currentPatientId").textContent =
    current.id + " • " + current.booking;

  $("currentDescription").textContent =
    "Consultation in progress. Completion is recorded by clinical staff.";
}

/* =========================================
   NEXT PATIENT
========================================= */

function renderNextPatient() {
  const next = getNextPatient();

  if (!next) {
    $("nextTokenTitle").textContent = "Next token • --";
    $("nextPatientBox").innerHTML =
      "<strong>No patients currently waiting</strong>";
    $("callNext").disabled = true;
    return;
  }

  $("callNext").disabled = false;

  $("nextTokenTitle").textContent =
    "Next token • " + String(next.token).padStart(2, "0");

  $("nextPatientBox").innerHTML = `
    <strong>${escapeHTML(next.name)} • ${escapeHTML(next.id)}</strong>
    <p>${escapeHTML(next.type)} • Arrived ${escapeHTML(next.arrival)}
       • Waiting ${next.wait} min</p>
    <span class="blue-text">
      ${escapeHTML(selectedDepartment)} • Identity verified
    </span>
  `;
}

/* =========================================
   WAITING TABLE
========================================= */

function getFilteredPatients() {
  const search = $("patientSearch").value.toLowerCase().trim();
  const status = $("statusFilter").value;

  return getData().patients.filter((patient) => {
    const matchesSearch =
      patient.name.toLowerCase().includes(search) ||
      patient.id.toLowerCase().includes(search) ||
      String(patient.token).includes(search);

    const matchesStatus =
      status === "all" || patient.status === status;

    return matchesSearch && matchesStatus;
  });
}

function renderTable() {
  const patients = getFilteredPatients();

  const totalPages = Math.max(
    1, Math.ceil(patients.length / pageSize)
  );

  currentPage = Math.min(currentPage, totalPages);

  const start = (currentPage - 1) * pageSize;
  const visible = patients.slice(start, start + pageSize);

  const tbody = $("waitingTable");
  tbody.innerHTML = "";

  if (visible.length === 0) {
    tbody.innerHTML = `
      <tr>
        <td colspan="7" style="text-align:center;padding:30px">
          No matching patients found.
        </td>
      </tr>
    `;
  }

  visible.forEach((patient) => {
    const tr = document.createElement("tr");

    tr.innerHTML = `
      <td>${String(patient.token).padStart(2, "0")}</td>

      <td>
        ${escapeHTML(patient.name)}
        <small>${escapeHTML(patient.id)}</small>
      </td>

      <td>${escapeHTML(patient.type)}</td>
      <td>${escapeHTML(patient.arrival)}</td>
      <td>${patient.wait} min</td>

      <td>
        <span class="table-status ${escapeHTML(patient.status)}">
          ● ${escapeHTML(patient.status)}
        </span>
      </td>

      <td>
        <button class="action-link call-action">Call</button>
        ·
        <button class="action-link view-action">View</button>
        ·
        <button class="action-link skip-action">Skip</button>
      </td>
    `;

    tr.querySelector(".call-action").addEventListener("click", () => {
      callPatient(patient.token);
    });

    tr.querySelector(".view-action").addEventListener("click", () => {
      window.location.href =
        "patient_profile.html?id=" +
        encodeURIComponent(patient.id);
    });

    tr.querySelector(".skip-action").addEventListener("click", () => {
      skipPatient(patient.token);
    });

    tbody.appendChild(tr);
  });

  const first = patients.length ? start + 1 : 0;
  const last = Math.min(start + pageSize, patients.length);

  $("paginationInfo").textContent =
    `Showing ${first}–${last} of ${patients.length} patients`;

  $("prevPage").disabled = currentPage === 1;
  $("nextPage").disabled = currentPage === totalPages;

  const pageNumbers = $("pageNumbers");
  pageNumbers.innerHTML = "";

  for (let page = 1; page <= totalPages; page++) {
    const button = document.createElement("button");
    button.textContent = page;

    if (page === currentPage) {
      button.classList.add("active");
    }

    button.addEventListener("click", () => {
      currentPage = page;
      renderTable();
    });

    pageNumbers.appendChild(button);
  }
}

$("patientSearch").addEventListener("input", () => {
  currentPage = 1;
  renderTable();
});

$("statusFilter").addEventListener("change", () => {
  currentPage = 1;
  renderTable();
});

$("prevPage").addEventListener("click", () => {
  if (currentPage > 1) {
    currentPage--;
    renderTable();
  }
});

$("nextPage").addEventListener("click", () => {
  const totalPages = Math.ceil(
    getFilteredPatients().length / pageSize
  );

  if (currentPage < totalPages) {
    currentPage++;
    renderTable();
  }
});

/* =========================================
   CALL PATIENT
========================================= */

function callPatient(token) {
  const data = getData();
  const patient = data.patients.find(p => p.token === token);

  if (!patient || patient.status !== "Waiting") {
    showToast("This patient is not in the waiting queue.");
    return;
  }

  if (!confirm(
    `Call token ${String(token).padStart(2, "0")} - ${patient.name}?`
  )) {
    return;
  }

  patient.status = "Called";

  // Reception does not complete a clinical consultation.
  // This is only a frontend call-status demonstration.
  showToast(
    `Token ${String(token).padStart(2, "0")} called: ${patient.name}`
  );

  renderAll();
}

$("callNext").addEventListener("click", () => {
  const next = getNextPatient();

  if (!next) {
    showToast("No patients are waiting.");
    return;
  }

  callPatient(next.token);
});

$("callAgain").addEventListener("click", () => {
  const current = getData().current;

  if (!current) {
    showToast("No current consultation.");
    return;
  }

  showToast(
    "Calling token " +
    String(current.token).padStart(2, "0") +
    " again."
  );
});

/* =========================================
   SKIP PATIENT
========================================= */

function skipPatient(token) {
  const patient = getData().patients.find(p => p.token === token);

  if (!patient || patient.status !== "Waiting") {
    showToast("Only waiting patients can be skipped.");
    return;
  }

  if (!confirm(
    "Skip token " + token + "? Confirm clinic policy first."
  )) {
    return;
  }

  patient.status = "Skipped";
  showToast("Token " + token + " marked as skipped.");

  renderAll();
}

/* =========================================
   MARK PATIENT ARRIVED
========================================= */

$("markArrived").addEventListener("click", () => {
  showToast("Select a verified patient before marking an arrival.");
});

/* =========================================
   ASSIGN TOKEN
========================================= */

$("assignToken").addEventListener("click", () => {
  const data = getData();

  if (data.assigned >= data.capacity) {
    showToast("No session capacity available.");
    return;
  }

  const patientName = prompt("Enter checked-in patient name:");

  if (!patientName || !patientName.trim()) {
    return;
  }

  const patientId = prompt("Enter verified patient ID:");

  if (!patientId || !patientId.trim()) {
    return;
  }

  const token = Math.max(
    data.current?.token || 0,
    ...data.patients.map(p => p.token)
  ) + 1;

  data.patients.push({
    token,
    name: patientName.trim(),
    id: patientId.trim(),
    type: "Walk-in",
    arrival: new Date().toLocaleTimeString("en-GB", {
      hour: "2-digit",
      minute: "2-digit",
      timeZone: "Asia/Colombo"
    }),
    wait: 0,
    status: "Waiting"
  });

  data.assigned++;
  data.waitingTotal++;

  showToast("Token " + token + " assigned successfully.");
  renderAll();
});

/* =========================================
   CLINICAL CONTACT
========================================= */

$("contactDesk").addEventListener("click", () => {
  showToast(
    "Contact the clinical desk using the clinic's approved staff communication channel."
  );
});

$("dutyNurse").addEventListener("click", () => {
  showToast(
    "Contact the duty nurse immediately using the clinic's emergency communication procedure."
  );
});

/* =========================================
   RENDER ALL
========================================= */

function renderAll() {
  renderStats();
  renderCurrentToken();
  renderNextPatient();
  renderTable();
}

/* =========================================
   INITIAL LOAD
========================================= */

updateDate();
renderAll();
