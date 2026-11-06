
"use strict";

// Demo service records
const serviceRows = [
  ["SVC-001", "General Consultation", "General Medicine", 15, 2500, true, true, false, "Consultation with a general physician for assessment and routine care."],
  ["SVC-002", "Cardiology Consultation", "Cardiology", 20, 5000, true, true, false, "Specialist consultation for heart health and cardiac concerns."],
  ["SVC-003", "Full Blood Count", "Laboratory", 10, 1500, true, true, false, "Routine full blood count laboratory test."],
  ["SVC-004", "ECG Examination", "Cardiology", 15, 2000, true, true, false, "Electrocardiogram examination of heart activity."],
  ["SVC-005", "Dental Check-up", "Dental Care", 30, 3000, true, true, false, "Routine dental examination and oral health assessment."],
  ["SVC-006", "Child Wellness Visit", "Paediatrics", 20, 3500, false, true, false, "Child health and development check-up."],
  ["SVC-007", "Specialist Follow-up", "Cardiology", 20, 3500, true, true, false, "Follow-up consultation with a specialist."],
  ["SVC-008", "Blood Glucose Test", "Laboratory", 10, 1000, true, true, false, "Blood glucose testing."],
  ["SVC-009", "Lipid Profile", "Laboratory", 15, 2800, true, true, false, "Laboratory testing of blood lipid levels."],
  ["SVC-010", "Dental Cleaning", "Dental Care", 30, 4500, true, true, false, "Professional dental cleaning."],
  ["SVC-011", "Paediatric Consultation", "Paediatrics", 20, 3000, true, true, false, "General consultation for children."],
  ["SVC-012", "Blood Pressure Review", "General Medicine", 15, 1800, true, true, false, "Blood pressure monitoring and consultation."],
  ["SVC-013", "Echocardiogram", "Cardiology", 30, 8500, true, true, true, "Ultrasound examination of the heart."],
  ["SVC-014", "Urine Full Report", "Laboratory", 10, 1200, true, true, false, "Routine urine laboratory analysis."],
  ["SVC-015", "Dental Filling", "Dental Care", 45, 6000, true, true, false, "Dental restoration procedure."],
  ["SVC-016", "Health Screening", "General Medicine", 30, 4000, true, true, false, "Routine preventive health screening."],
  ["SVC-017", "Thyroid Function Test", "Laboratory", 15, 4200, true, true, false, "Thyroid hormone laboratory testing."],
  ["SVC-018", "Paediatric Development Review", "Paediatrics", 30, 4000, false, false, false, "Child development and wellness assessment."]
];

let services = serviceRows.map(row => ({
  code: row[0],
  name: row[1],
  department: row[2],
  duration: row[3],
  price: row[4],
  active: row[5],
  published: row[6],
  referral: row[7],
  description: row[8]
}));

const $ = id => document.getElementById(id);

let selectedCode = "SVC-001";
let isAddingService = false;
let currentPage = 1;
const rowsPerPage = 6;

const menuToggle = $("menuToggle");
const sidebar = $("sidebar");
const sidebarOverlay = $("sidebarOverlay");

const serviceTableBody = $("serviceTableBody");
const serviceSearch = $("serviceSearch");
const departmentFilter = $("departmentFilter");
const availabilityFilter = $("availabilityFilter");
const pagination = $("pagination");

const serviceForm = $("serviceForm");
const serviceName = $("serviceName");
const serviceDepartment = $("serviceDepartment");
const serviceDuration = $("serviceDuration");
const servicePrice = $("servicePrice");
const serviceDescription = $("serviceDescription");

const bookingToggle = $("bookingToggle");
const publishToggle = $("publishToggle");
const referralToggle = $("referralToggle");
const formMessage = $("formMessage");

// Mobile sidebar
function isMobileLayout() {
  return window.matchMedia("(max-width: 1050px)").matches;
}

function setSidebar(open) {
  const shouldOpen = Boolean(open && isMobileLayout());

  sidebar.classList.toggle("open", shouldOpen);
  sidebarOverlay.classList.toggle("show", shouldOpen);
  document.body.classList.toggle("sidebar-open", shouldOpen);

  menuToggle.setAttribute("aria-expanded", String(shouldOpen));
  menuToggle.setAttribute(
    "aria-label",
    shouldOpen ? "Close sidebar" : "Open sidebar"
  );

  const icon = menuToggle.querySelector("i");

  icon.classList.toggle("fa-bars", !shouldOpen);
  icon.classList.toggle("fa-xmark", shouldOpen);
}

menuToggle.addEventListener("click", () => {
  setSidebar(!sidebar.classList.contains("open"));
});

sidebarOverlay.addEventListener("click", () => {
  setSidebar(false);
});

sidebar.querySelectorAll("a").forEach(link => {
  link.addEventListener("click", () => setSidebar(false));
});

window.addEventListener("resize", () => {
  if (!isMobileLayout()) setSidebar(false);
});

document.addEventListener("keydown", event => {
  if (event.key === "Escape") {
    setSidebar(false);
  }

  if (
    (event.ctrlKey || event.metaKey) &&
    event.key.toLowerCase() === "k"
  ) {
    event.preventDefault();

    const globalSearch = $("globalSearch");

    if (globalSearch.offsetParent !== null) {
      globalSearch.focus();
    } else {
      serviceSearch.focus();
    }
  }
});

// Utilities
function escapeHTML(value) {
  return String(value).replace(/[&<>"']/g, char => ({
    "&": "&amp;",
    "<": "&lt;",
    ">": "&gt;",
    '"': "&quot;",
    "'": "&#39;"
  })[char]);
}

function formatPrice(value) {
  return Number(value).toLocaleString("en-LK", {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2
  });
}

function showMessage(message, error = false) {
  formMessage.textContent = message;
  formMessage.classList.toggle("error", error);
}

function scrollToForm() {
  $("editServiceSection").scrollIntoView({
    behavior: "smooth",
    block: "start"
  });
}

// Search and filter
function getFilteredServices() {
  const search = serviceSearch.value.toLowerCase().trim();
  const department = departmentFilter.value;
  const availability = availabilityFilter.value;

  return services.filter(service => {
    const matchesSearch =
      service.name.toLowerCase().includes(search) ||
      service.code.toLowerCase().includes(search);

    const matchesDepartment =
      department === "all" ||
      service.department === department;

    const matchesAvailability =
      availability === "all" ||
      (availability === "Active" && service.active) ||
      (availability === "Inactive" && !service.active);

    return (
      matchesSearch &&
      matchesDepartment &&
      matchesAvailability
    );
  });
}

// Render service table
function renderServices() {
  const filtered = getFilteredServices();

  const totalPages = Math.max(
    1,
    Math.ceil(filtered.length / rowsPerPage)
  );

  currentPage = Math.min(currentPage, totalPages);

  const startIndex = (currentPage - 1) * rowsPerPage;
  const pageItems = filtered.slice(
    startIndex,
    startIndex + rowsPerPage
  );

  serviceTableBody.innerHTML = "";

  if (pageItems.length === 0) {
    serviceTableBody.innerHTML = `
      <tr>
        <td colspan="6" style="text-align:center;padding:25px">
          No services found.
        </td>
      </tr>
    `;
  }

  pageItems.forEach(service => {
    const row = document.createElement("tr");

    if (service.code === selectedCode && !isAddingService) {
      row.classList.add("selected-row");
    }

    row.innerHTML = `
      <td>
        <span class="service-name">
          ${escapeHTML(service.name)}
        </span>
        <span class="service-code">
          ${escapeHTML(service.code)}
        </span>
      </td>
      <td>${escapeHTML(service.department)}</td>
      <td>${service.duration} min</td>
      <td>${formatPrice(service.price)}</td>
      <td>
        <span class="status ${service.active ? "" : "inactive"}">
          ${service.active ? "Active" : "Inactive"}
        </span>
      </td>
      <td>
        <button type="button" class="table-action">
          Edit
        </button>
      </td>
    `;

    row.querySelector(".table-action").addEventListener(
      "click",
      () => editService(service.code)
    );

    serviceTableBody.appendChild(row);
  });

  const first = filtered.length ? startIndex + 1 : 0;
  const last = Math.min(
    startIndex + rowsPerPage,
    filtered.length
  );

  $("tableCount").textContent =
    `Showing ${first}–${last} of ${filtered.length} services`;

  renderPagination(totalPages);
  updateStatistics();
}

// Pagination
function renderPagination(totalPages) {
  pagination.innerHTML = "";

  function addButton(label, page, active = false, disabled = false) {
    const button = document.createElement("button");

    button.type = "button";
    button.textContent = label;
    button.disabled = disabled;

    if (active) {
      button.classList.add("active");
      button.setAttribute("aria-current", "page");
    }

    button.addEventListener("click", () => {
      currentPage = page;
      renderServices();
    });

    pagination.appendChild(button);
  }

  addButton("‹", currentPage - 1, false, currentPage === 1);

  for (let page = 1; page <= totalPages; page++) {
    addButton(String(page), page, page === currentPage);
  }

  addButton("›", currentPage + 1, false, currentPage === totalPages);
}

// Statistics
function updateStatistics() {
  const available = services.filter(service => service.active).length;
  const unavailable = services.length - available;

  const published = services.filter(service => service.published);

  const average = published.length
    ? published.reduce((sum, service) => sum + service.price, 0) /
      published.length
    : 0;

  $("totalServices").textContent = services.length;
  $("availableServices").textContent = available;

  $("unavailableText").textContent =
    `${unavailable} temporarily unavailable`;

  $("averageFee").textContent =
    `LKR ${Math.round(average).toLocaleString("en-LK")}`;
}

// Edit service
function editService(code, shouldScroll = true) {
  const service = services.find(item => item.code === code);

  if (!service) return;

  selectedCode = code;
  isAddingService = false;

  serviceName.value = service.name;
  serviceDepartment.value = service.department;
  serviceDuration.value = String(service.duration);
  servicePrice.value = service.price;
  serviceDescription.value = service.description;

  bookingToggle.checked = service.active;
  publishToggle.checked = service.published;
  referralToggle.checked = service.referral;

  $("formHeading").textContent = "Edit service";

  $("selectedService").textContent =
    `${service.name} • ${service.code}`;

  $("saveButtonText").textContent = "Save service";

  showMessage("");
  renderServices();

  if (shouldScroll) scrollToForm();
}

// Add service
$("addServiceBtn").addEventListener("click", () => {
  isAddingService = true;
  selectedCode = null;

  serviceForm.reset();

  bookingToggle.checked = true;
  publishToggle.checked = true;
  referralToggle.checked = false;

  $("formHeading").textContent = "Add service";
  $("selectedService").textContent = "Create a new clinic service";
  $("saveButtonText").textContent = "Create service";

  showMessage("");
  renderServices();
  scrollToForm();
});

// Generate service code
function generateServiceCode() {
  const maxNumber = services.reduce((max, service) => {
    const number = Number(service.code.replace("SVC-", ""));

    return Math.max(
      max,
      Number.isFinite(number) ? number : 0
    );
  }, 0);

  return `SVC-${String(maxNumber + 1).padStart(3, "0")}`;
}

// Save service
serviceForm.addEventListener("submit", event => {
  event.preventDefault();

  const name = serviceName.value.trim();
  const department = serviceDepartment.value;
  const duration = Number(serviceDuration.value);
  const price = Number(servicePrice.value);
  const description = serviceDescription.value.trim();

  if (
    !name ||
    !department ||
    !duration ||
    servicePrice.value === "" ||
    !Number.isFinite(price) ||
    price < 0
  ) {
    showMessage(
      "Please complete all required fields correctly.",
      true
    );
    return;
  }

  if (isAddingService) {
    const duplicate = services.some(
      service => service.name.toLowerCase() === name.toLowerCase()
    );

    if (duplicate) {
      showMessage("A service with this name already exists.", true);
      return;
    }

    const code = generateServiceCode();

    services.push({
      code,
      name,
      department,
      duration,
      price,
      description,
      active: bookingToggle.checked,
      published: publishToggle.checked,
      referral: referralToggle.checked
    });

    selectedCode = code;
    isAddingService = false;

    showMessage("Service created successfully (demo only).");
  } else {
    const service = services.find(
      item => item.code === selectedCode
    );

    if (!service) {
      showMessage("Selected service was not found.", true);
      return;
    }

    const duplicate = services.some(
      item =>
        item.code !== selectedCode &&
        item.name.toLowerCase() === name.toLowerCase()
    );

    if (duplicate) {
      showMessage("A service with this name already exists.", true);
      return;
    }

    service.name = name;
    service.department = department;
    service.duration = duration;
    service.price = price;
    service.description = description;
    service.active = bookingToggle.checked;
    service.published = publishToggle.checked;
    service.referral = referralToggle.checked;

    showMessage("Service updated successfully (demo only).");
  }

  $("formHeading").textContent = "Edit service";
  $("selectedService").textContent = `${name} • ${selectedCode}`;
  $("saveButtonText").textContent = "Save service";

  serviceSearch.value = "";
  departmentFilter.value = "all";
  availabilityFilter.value = "all";
  currentPage = 1;

  renderServices();
});

// Search events
serviceSearch.addEventListener("input", () => {
  currentPage = 1;
  renderServices();
});

departmentFilter.addEventListener("change", () => {
  currentPage = 1;
  renderServices();
});

availabilityFilter.addEventListener("change", () => {
  currentPage = 1;
  renderServices();
});

// Global search
$("globalSearch").addEventListener("keydown", event => {
  if (event.key !== "Enter") return;

  event.preventDefault();

  serviceSearch.value = event.target.value;
  currentPage = 1;
  renderServices();

  document.querySelector(".catalogue-card").scrollIntoView({
    behavior: "smooth",
    block: "start"
  });
});

$("notificationButton").addEventListener("click", () => {
  window.location.href = "notifications.html";
});

// Current date
function updateCurrentDate() {
  $("currentDate").textContent =
    new Intl.DateTimeFormat("en-GB", {
      timeZone: "Asia/Colombo",
      weekday: "short",
      day: "2-digit",
      month: "short",
      year: "numeric"
    }).format(new Date()) + " • Asia/Colombo";
}

// Initialize
function initializePage() {
  setSidebar(false);
  updateCurrentDate();
  editService("SVC-001", false);
}

initializePage();
