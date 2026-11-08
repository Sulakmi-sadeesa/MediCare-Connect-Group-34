
// ============================================
// MEDICARE CONNECT - RECEPTION DASHBOARD
// Frontend demonstration with sample data
// ============================================

// SIDEBAR

const menuToggle = document.getElementById("menuToggle");
const sidebarOverlay = document.getElementById("sidebarOverlay");

menuToggle.addEventListener("click", () => {
  if (window.innerWidth <= 900) {
    document.body.classList.toggle("sidebar-open");
  } else {
    document.body.classList.toggle("sidebar-collapsed");
  }
});

sidebarOverlay.addEventListener("click", () => {
  document.body.classList.remove("sidebar-open");
});

window.addEventListener("resize", () => {
  if (window.innerWidth > 900) {
    document.body.classList.remove("sidebar-open");
  }
});

// ============================================
// SAMPLE PATIENT ARRIVALS
// ============================================

const arrivals = [
  {
    id: "MH-PT-0001",
    name: "Sahan Fernando",
    doctor: "Dr. Ayesha Fernando",
    department: "Cardiology",
    time: "09:30",
    status: "Scheduled"
  },
  {
    id: "MH-PT-0002",
    name: "Dilini Perera",
    doctor: "Dr. Nimesha Perera",
    department: "General Medicine",
    time: "09:45",
    status: "Consulting"
  },
  {
    id: "MH-PT-0003",
    name: "Nuwan Silva",
    doctor: "Dr. Nimesha Perera",
    department: "General Medicine",
    time: "10:00",
    status: "Waiting"
  },
  {
    id: "MH-PT-0004",
    name: "Amali Jayasinghe",
    doctor: "Dr. Ayesha Fernando",
    department: "Cardiology",
    time: "10:15",
    status: "Scheduled"
  }
];

// ============================================
// SHOW TOAST MESSAGE
// ============================================

function showToast(message) {
  const toast = document.getElementById("toast");

  toast.textContent = message;
  toast.classList.add("show");

  clearTimeout(showToast.timer);

  showToast.timer = setTimeout(() => {
    toast.classList.remove("show");
  }, 3500);
}

// ============================================
// RENDER ARRIVALS TABLE
// ============================================

function renderArrivals(data = arrivals) {
  const tbody = document.getElementById("arrivalsTable");
  tbody.innerHTML = "";

  if (data.length === 0) {
    const row = document.createElement("tr");
    const cell = document.createElement("td");

    cell.colSpan = 5;
    cell.textContent = "No matching patients found.";
    row.appendChild(cell);
    tbody.appendChild(row);
    return;
  }

  data.forEach(patient => {
    const row = document.createElement("tr");

    // Patient
    const patientCell = document.createElement("td");
    const patientInfo = document.createElement("div");
    patientInfo.className = "patient-cell";

    const patientName = document.createElement("span");
    patientName.textContent = patient.name;

    const patientId = document.createElement("small");
    patientId.textContent = patient.id;

    patientInfo.append(patientName, patientId);
    patientCell.appendChild(patientInfo);

    // Doctor
    const doctorCell = document.createElement("td");
    const doctorInfo = document.createElement("div");
    doctorInfo.className = "doctor-cell";

    const doctorName = document.createElement("span");
    doctorName.textContent = patient.doctor;

    const department = document.createElement("small");
    department.textContent = patient.department;

    doctorInfo.append(doctorName, department);
    doctorCell.appendChild(doctorInfo);

    // Time
    const timeCell = document.createElement("td");
    timeCell.textContent = patient.time;

    // Status
    const statusCell = document.createElement("td");
    const statusSpan = document.createElement("span");

    statusSpan.className =
      "status " + patient.status.toLowerCase().replace(" ", "-");

    statusSpan.textContent = "● " + patient.status;
    statusCell.appendChild(statusSpan);

    // Action
    const actionCell = document.createElement("td");
    const actionButton = document.createElement("button");

    actionButton.className = "table-action";
    actionButton.textContent =
      patient.status === "Scheduled" ? "Check in" : "View";

    actionButton.addEventListener("click", () => {
      if (patient.status === "Scheduled") {
        checkInPatient(patient.id);
      } else {
        viewPatient(patient.id);
      }
    });

    actionCell.appendChild(actionButton);

    row.append(
      patientCell,
      doctorCell,
      timeCell,
      statusCell,
      actionCell
    );

    tbody.appendChild(row);
  });
}

// ============================================
// CHECK IN PATIENT
// ============================================

function checkInPatient(patientId) {
  const patient = arrivals.find(item => item.id === patientId);

  if (!patient) return;

  if (patient.status !== "Scheduled") {
    showToast("This patient is already checked in.");
    return;
  }

  const confirmed = confirm(
    "Check in " + patient.name + " for the " +
    patient.time + " appointment?"
  );

  if (!confirmed) return;

  patient.status = "Waiting";

  const checkedIn = document.getElementById("checkedInCount");
  checkedIn.textContent = Number(checkedIn.textContent) + 1;

  const waiting = document.getElementById("waitingCount");
  waiting.textContent = Number(waiting.textContent) + 1;

  renderArrivals(getSearchResults());

  showToast(patient.name + " checked in successfully (demo only).");
}

// ============================================
// VIEW PATIENT
// ============================================

function viewPatient(patientId) {
  // This page must enforce reception role permissions
  // on the backend before showing patient information.
  window.location.href =
    "patient_profile.html?id=" + encodeURIComponent(patientId);
}

// ============================================
// SEARCH PATIENTS
// ============================================

const globalSearch = document.getElementById("globalSearch");

function getSearchResults() {
  const query = globalSearch.value.toLowerCase().trim();

  if (!query) return arrivals;

  return arrivals.filter(patient =>
    patient.name.toLowerCase().includes(query) ||
    patient.id.toLowerCase().includes(query) ||
    patient.doctor.toLowerCase().includes(query) ||
    patient.department.toLowerCase().includes(query)
  );
}

globalSearch.addEventListener("input", () => {
  renderArrivals(getSearchResults());
});

// CTRL + K SEARCH SHORTCUT

document.addEventListener("keydown", event => {
  if (
    (event.ctrlKey || event.metaKey) &&
    event.key.toLowerCase() === "k"
  ) {
    event.preventDefault();
    globalSearch.focus();
  }
});

// ============================================
// NOTIFICATION BUTTON
// ============================================

document.getElementById("notificationButton")
  .addEventListener("click", () => {
    showToast("No new reception notifications in this demo.");
  });

// ============================================
// INITIALIZE
// ============================================

renderArrivals();
