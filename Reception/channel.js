
/* =========================================
   MEDICARE CONNECT - RECEPTION QUEUE
   Frontend demonstration
========================================= */

const $ = (id) => document.getElementById(id);

const channelData = {
  "General Medicine": {
    doctor: "Dr. Nimesha Perera • 09:00–13:00",
    channel: "G-01 • Room 02",
    room: "Room 02 • Dr. Nimesha Perera",
    capacity: 24,
    assigned: 20,
    completed: 6,
    averageWait: 14,
    waitingTotal: 8,
    current: {
      token: 7,
      name: "Dilini Perera",
      id: "MH-PT-0002",
      booking: "APP-2026-1208-06"
    },
    patients: [
      {token: 8, name: "Nuwan Silva", id: "MH-PT-0003",
       type: "Booked • 10:00", arrival: "09:35", wait: 14, status: "Waiting"},
      {token: 9, name: "Tharindu Senanayake", id: "MH-PT-2485",
       type: "Walk-in", arrival: "09:40", wait: 9, status: "Waiting"},
      {token: 10, name: "Ishara Gunawardena", id: "MH-PT-2486",
       type: "Booked • 11:00", arrival: "09:42", wait: 7, status: "Waiting"},
      {token: 11, name: "Ruwan Jayawardena", id: "MH-PT-0011",
       type: "Walk-in", arrival: "09:44", wait: 5, status: "Waiting"},
      {token: 12, name: "Sanduni De Silva", id: "MH-PT-0012",
       type: "Booked • 11:15", arrival: "09:47", wait: 2, status: "Waiting"},
      {token: 13, name: "Chamari Fernando", id: "MH-PT-0013",
       type: "Booked • 11:30", arrival: "09:48", wait: 1, status: "Waiting"},
      {token: 14, name: "Kasun Perera", id: "MH-PT-0014",
       type: "Booked • 11:45", arrival: "09:48", wait: 1, status: "Waiting"},
      {token: 15, name: "Dinuka Silva", id: "MH-PT-0015",
       type: "Booked • 12:00", arrival: "09:49", wait: 0, status: "Waiting"}
    ]
  },

  "Cardiology": {
    doctor: "Dr. Ayesha Fernando • 09:00–12:00",
    channel: "C-01 • Room 04",
    room: "Room 04 • Dr. Ayesha Fernando",
    capacity: 18,
    assigned: 12,
    completed: 4,
    averageWait: 12,
    waitingTotal: 7,
    current: {
      token: 5,
      name: "Malini Dias",
      id: "MH-PT-0010",
      booking: "APP-2026-1208-01"
    },
    patients: [
      {token: 6, name: "Sahan Fernando", id: "MH-PT-0001",
       type: "Booked • 09:30", arrival: "09:30", wait: 12, status: "Waiting"},
      {token: 7, name: "Amali Jayasinghe", id: "MH-PT-0004",
       type: "Booked • 10:15", arrival: "09:40", wait: 9, status: "Waiting"}
    ]
  },

  "Laboratory": {
    doctor: "Laboratory collection • 08:00–12:00",
    channel: "L-01 • Room 01",
    room: "Room 01 • Laboratory",
    capacity: 30,
    assigned: 15,
    completed: 8,
    averageWait: 10,
    waitingTotal: 3,
    current: null,
    patients: [
      {token: 3, name: "Ravindu De Silva", id: "MH-PT-0005",
       type: "Sample collection", arrival: "09:30", wait: 10, status: "Waiting"}
    ]
  }
};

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

$("menuToggle").addEventListener("click", () => {
  $("sidebar").classList.toggle("open");
});

$("addWalkin").addEventListener("click", () => {
  window.location.href = "walk_in_patient.html";
});

$("globalSearch").addEventListener("keydown", (event) => {
  if (event.key === "Enter") {
    window.location.href =
      "patient_search.html?q=" +
      encodeURIComponent(event.target.value);
  }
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
  if (!$("identityConfirmed").checked) {
    showToast("Please confirm the patient's identity first.");
    return;
  }

  const data = getData();

  if (data.assigned >= data.capacity) {
    showToast("Session is full. Cannot assign another token.");
    return;
  }

  const token = Math.max(
    data.current?.token || 0,
    ...data.patients.map(p => p.token)
  ) + 1;

  data.patients.push({
    token,
    name: "Kumari Wijesinghe",
    id: "MH-PT-0006",
    type: "Booked • 10:30",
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

  $("identityConfirmed").checked = false;
  $("markArrived").disabled = true;
  $("arrivalName").textContent =
    "Kumari Wijesinghe • MH-PT-0006 • Checked in";

  showToast(
    "Patient arrived. Token " +
    String(token).padStart(2, "0") + " assigned."
  );

  renderAll();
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
