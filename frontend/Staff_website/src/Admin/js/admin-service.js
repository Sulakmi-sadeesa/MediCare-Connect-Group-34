
"use strict";

// Demo service records
const serviceRows = [];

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
    serviceDuration.value.trim() === "" ||
    !Number.isInteger(duration) ||
    duration <= 0 ||
    servicePrice.value.trim() === "" ||
    !Number.isFinite(price) ||
    price < 0
  ) {
    showMessage(
      "Please complete all required fields correctly.",
      true
    );
    return;
  }

  const duplicate = services.some(service =>
    service.name.toLowerCase() === name.toLowerCase() &&
    (isAddingService || service.code !== selectedCode)
  );

  if (duplicate) {
    showMessage("A service with this name already exists.", true);
    return;
  }

  if (isAddingService) {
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

function setupNavbarEvents() {
  const globalSearch = $("globalSearch");
  const notificationButton =
    $("notificationButton") || $("notificationBtn");

  if (globalSearch && !globalSearch.dataset.servicesReady) {
    globalSearch.dataset.servicesReady = "true";

    globalSearch.addEventListener("keydown", event => {
      if (event.key !== "Enter") return;

      event.preventDefault();

      serviceSearch.value = globalSearch.value;
      currentPage = 1;
      renderServices();

      document.querySelector(".catalogue-card")?.scrollIntoView({
        behavior: "smooth",
        block: "start"
      });
    });
  }

  if (
    notificationButton &&
    !notificationButton.dataset.servicesReady
  ) {
    notificationButton.dataset.servicesReady = "true";

    notificationButton.addEventListener("click", () => {
      window.location.href = "notifications.html";
    });
  }
}

document.addEventListener("adminComponentsReady", setupNavbarEvents);
setupNavbarEvents();

document.addEventListener("keydown", event => {
  if (
    (event.ctrlKey || event.metaKey) &&
    event.key.toLowerCase() === "k"
  ) {
    event.preventDefault();

    const globalSearch = $("globalSearch");

    const target =
      globalSearch && globalSearch.offsetParent !== null
        ? globalSearch
        : serviceSearch;

    target.focus();
  }
});

function initializePage() {
  editService("SVC-001", false);
}

initializePage();
