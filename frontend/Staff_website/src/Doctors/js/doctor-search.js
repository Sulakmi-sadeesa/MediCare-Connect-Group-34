
// ==========================================
// MEDICARE CONNECT - DOCTOR PATIENT SEARCH
// Frontend demo using illustrative records
// ==========================================

// SIDEBAR

const sidebar = document.getElementById("sidebar");
const overlay = document.getElementById("sidebarOverlay");

document.getElementById("menuToggle").addEventListener("click", () => {
  sidebar.classList.toggle("open");
  overlay.classList.toggle("show");
});

overlay.addEventListener("click", closeSidebar);

function closeSidebar() {
  sidebar.classList.remove("open");
  overlay.classList.remove("show");
}

document.addEventListener("keydown", event => {
  if (event.key === "Escape") closeSidebar();
});

// CLOCK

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

// SAMPLE PATIENT DATA

const patients = [];

// APPLICATION STATE

const pageSize = 5;
let currentPage = 1;
let searchQuery = "";
let filteredPatients = [];

// SAFE HTML

function escapeHTML(value) {
  return String(value).replace(/[&<>"']/g, character => {
    const replacements = {
      "&": "&amp;",
      "<": "&lt;",
      ">": "&gt;",
      '"': "&quot;",
      "'": "&#39;"
    };
    return replacements[character];
  });
}

// FORMAT DATE

function formatDate(dateString) {
  if (!dateString) return "No visit";

  const date = new Date(dateString + "T00:00:00");

  return new Intl.DateTimeFormat("en-GB", {
    day: "2-digit",
    month: "short",
    year: "numeric"
  }).format(date);
}

// FILTER PATIENTS

function applyFilters() {
  const status = document.getElementById("statusFilter").value;
  const department = document.getElementById("departmentFilter").value;
  const dateRange = document.getElementById("dateFilter").value;
  const sort = document.getElementById("sortFilter").value;

  const query = searchQuery.toLowerCase();

  filteredPatients = patients.filter(patient => {
    const matchesSearch =
      patient.name.toLowerCase().includes(query) ||
      patient.id.toLowerCase().includes(query) ||
      patient.phone.replace(/\s/g, "").includes(query.replace(/\s/g, ""));

    const matchesStatus =
      status === "all" || patient.status === status;

    const matchesDepartment =
      department === "all" || patient.department === department;

    let matchesDate = true;

    if (dateRange !== "all") {
      const today = new Date();
      const visitDate = new Date(patient.lastVisit + "T00:00:00");
      const days = Number(dateRange);
      const difference = (today - visitDate) / 86400000;

      matchesDate = difference >= 0 && difference <= days;
    }

    return matchesSearch &&
      matchesStatus &&
      matchesDepartment &&
      matchesDate;
  });

  if (sort === "name") {
    filteredPatients.sort((a, b) =>
      a.name.localeCompare(b.name)
    );
  } else if (sort === "oldest") {
    filteredPatients.sort((a, b) =>
      a.lastVisit.localeCompare(b.lastVisit)
    );
  } else {
    filteredPatients.sort((a, b) =>
      b.lastVisit.localeCompare(a.lastVisit)
    );
  }

  renderPatients();
}

// RENDER TABLE

function renderPatients() {
  const tbody = document.getElementById("patientTable");
  tbody.innerHTML = "";

  const total = filteredPatients.length;
  const totalPages = Math.max(1, Math.ceil(total / pageSize));

  if (currentPage > totalPages) currentPage = totalPages;

  const start = (currentPage - 1) * pageSize;
  const pagePatients = filteredPatients.slice(start, start + pageSize);

  document.getElementById("resultDescription").textContent =
    `Search: "${searchQuery || "All patients"}" • ${total} results`;

  if (pagePatients.length === 0) {
    tbody.innerHTML = `
      <tr>
        <td colspan="6" style="text-align:center;padding:35px;">
          No matching patients found.
        </td>
      </tr>
    `;
  }

  pagePatients.forEach(patient => {
    const row = document.createElement("tr");
    const id = encodeURIComponent(patient.id);

    row.innerHTML = `
      <td>
        ${escapeHTML(patient.name)}
        <small>${escapeHTML(patient.id)}</small>
      </td>
      <td>
        ${patient.age} years • ${escapeHTML(patient.gender)}
        <small>DOB ${escapeHTML(patient.dob)}</small>
      </td>
      <td>${escapeHTML(patient.phone)}</td>
      <td>
        ${formatDate(patient.lastVisit)}
        <small>${escapeHTML(patient.doctor)}</small>
      </td>
      <td>
        ${escapeHTML(patient.context)}
        <small>${escapeHTML(patient.note)}</small>
      </td>
      <td>
        <a href="patient_medical_profile.html?id=${id}">
          Open profile
        </a>
        <a href="medical_history.html?id=${id}">
          Medical history
        </a>
      </td>
    `;

    tbody.appendChild(row);
  });

  const from = total === 0 ? 0 : start + 1;
  const to = Math.min(start + pageSize, total);

  document.getElementById("paginationInfo").textContent =
    `Showing ${from}–${to} of ${total} matching patients`;

  renderPagination(totalPages);
}

// PAGINATION

function renderPagination(totalPages) {
  const container = document.getElementById("pageButtons");
  container.innerHTML = "";

  function createButton(label, page, disabled, active = false) {
    const button = document.createElement("button");
    button.textContent = label;
    button.disabled = disabled;

    if (active) button.classList.add("active");

    button.addEventListener("click", () => {
      currentPage = page;
      renderPatients();
    });

    container.appendChild(button);
  }

  createButton("‹", currentPage - 1, currentPage === 1);

  for (let page = 1; page <= totalPages; page++) {
    createButton(
      page.toString(),
      page,
      false,
      page === currentPage
    );
  }

  createButton("›", currentPage + 1, currentPage === totalPages);
}

// SEARCH FORM

document.getElementById("searchForm")
  .addEventListener("submit", event => {
    event.preventDefault();

    searchQuery = document.getElementById("patientSearch").value.trim();
    currentPage = 1;
    applyFilters();
  });

// CLEAR

document.getElementById("clearBtn")
  .addEventListener("click", () => {
    document.getElementById("patientSearch").value = "";
    document.getElementById("statusFilter").value = "active";
    document.getElementById("departmentFilter").value = "all";
    document.getElementById("dateFilter").value = "all";
    document.getElementById("sortFilter").value = "recent";

    searchQuery = "";
    currentPage = 1;
    applyFilters();
  });

// FILTER CHANGE

["statusFilter", "departmentFilter", "dateFilter", "sortFilter"]
  .forEach(id => {
    document.getElementById(id).addEventListener("change", () => {
      currentPage = 1;
      applyFilters();
    });
  });

// GLOBAL SEARCH

document.getElementById("globalSearch")
  .addEventListener("keydown", event => {
    if (event.key !== "Enter") return;

    document.getElementById("patientSearch").value =
      event.target.value;

    searchQuery = event.target.value.trim();
    currentPage = 1;
    applyFilters();
  });

// ACCESS GUIDANCE

document.getElementById("guidanceBtn")
  .addEventListener("click", () => {
    showToast(
      "Verify patient identity, access only necessary records and protect clinical information."
    );
  });

// NOTIFICATIONS

document.getElementById("notificationBtn")
  .addEventListener("click", () => {
    showToast("No live notification service connected.");
  });

// TOAST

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

// INITIAL LOAD

const urlParams = new URLSearchParams(window.location.search);
const initialQuery = urlParams.get("q");

if (initialQuery !== null) {
  searchQuery = initialQuery;
  document.getElementById("patientSearch").value = initialQuery;
}

applyFilters();

console.log("Doctor Patient Search loaded.");
