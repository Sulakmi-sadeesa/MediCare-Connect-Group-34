
"use strict";

/* =========================================
   DEMO SERVICE DATA
========================================= */

const initialServices = [
    {
        code: "SVC-001",
        name: "General Consultation",
        department: "General Medicine",
        duration: 15,
        price: 2500,
        active: true,
        published: true,
        referral: false,
        description: "Consultation with a general physician for assessment and routine care."
    },
    {
        code: "SVC-002",
        name: "Cardiology Consultation",
        department: "Cardiology",
        duration: 20,
        price: 5000,
        active: true,
        published: true,
        referral: false,
        description: "Specialist consultation for heart health and cardiac concerns."
    },
    {
        code: "SVC-003",
        name: "Full Blood Count",
        department: "Laboratory",
        duration: 10,
        price: 1500,
        active: true,
        published: true,
        referral: false,
        description: "Routine full blood count laboratory test."
    },
    {
        code: "SVC-004",
        name: "ECG Examination",
        department: "Cardiology",
        duration: 15,
        price: 2000,
        active: true,
        published: true,
        referral: false,
        description: "Electrocardiogram examination of heart activity."
    },
    {
        code: "SVC-005",
        name: "Dental Check-up",
        department: "Dental Care",
        duration: 30,
        price: 3000,
        active: true,
        published: true,
        referral: false,
        description: "Routine dental examination and oral health assessment."
    },
    {
        code: "SVC-006",
        name: "Child Wellness Visit",
        department: "Paediatrics",
        duration: 20,
        price: 3500,
        active: false,
        published: true,
        referral: false,
        description: "Child health and development check-up."
    },
    {
        code: "SVC-007",
        name: "Specialist Follow-up",
        department: "Cardiology",
        duration: 20,
        price: 3500,
        active: true,
        published: true,
        referral: false,
        description: "Follow-up consultation with a specialist."
    },
    {
        code: "SVC-008",
        name: "Blood Glucose Test",
        department: "Laboratory",
        duration: 10,
        price: 1000,
        active: true,
        published: true,
        referral: false,
        description: "Blood glucose testing."
    },
    {
        code: "SVC-009",
        name: "Lipid Profile",
        department: "Laboratory",
        duration: 15,
        price: 2800,
        active: true,
        published: true,
        referral: false,
        description: "Laboratory testing of blood lipid levels."
    },
    {
        code: "SVC-010",
        name: "Dental Cleaning",
        department: "Dental Care",
        duration: 30,
        price: 4500,
        active: true,
        published: true,
        referral: false,
        description: "Professional dental cleaning."
    },
    {
        code: "SVC-011",
        name: "Paediatric Consultation",
        department: "Paediatrics",
        duration: 20,
        price: 3000,
        active: true,
        published: true,
        referral: false,
        description: "General consultation for children."
    },
    {
        code: "SVC-012",
        name: "Blood Pressure Review",
        department: "General Medicine",
        duration: 15,
        price: 1800,
        active: true,
        published: true,
        referral: false,
        description: "Blood pressure monitoring and consultation."
    },
    {
        code: "SVC-013",
        name: "Echocardiogram",
        department: "Cardiology",
        duration: 30,
        price: 8500,
        active: true,
        published: true,
        referral: true,
        description: "Ultrasound examination of the heart."
    },
    {
        code: "SVC-014",
        name: "Urine Full Report",
        department: "Laboratory",
        duration: 10,
        price: 1200,
        active: true,
        published: true,
        referral: false,
        description: "Routine urine laboratory analysis."
    },
    {
        code: "SVC-015",
        name: "Dental Filling",
        department: "Dental Care",
        duration: 45,
        price: 6000,
        active: true,
        published: true,
        referral: false,
        description: "Dental restoration procedure."
    },
    {
        code: "SVC-016",
        name: "Health Screening",
        department: "General Medicine",
        duration: 30,
        price: 4000,
        active: true,
        published: true,
        referral: false,
        description: "Routine preventive health screening."
    },
    {
        code: "SVC-017",
        name: "Thyroid Function Test",
        department: "Laboratory",
        duration: 15,
        price: 4200,
        active: true,
        published: true,
        referral: false,
        description: "Thyroid hormone laboratory testing."
    },
    {
        code: "SVC-018",
        name: "Paediatric Development Review",
        department: "Paediatrics",
        duration: 30,
        price: 4000,
        active: false,
        published: false,
        referral: false,
        description: "Child development and wellness assessment."
    }
];

/* =========================================
   STATE
========================================= */

let services = initialServices.map(item => ({ ...item }));

let selectedCode = "SVC-001";
let isAddingService = false;
let currentPage = 1;
const rowsPerPage = 6;

/* =========================================
   ELEMENTS
========================================= */

const sidebarToggle = document.getElementById("sidebarToggle");
const sidebarOverlay = document.getElementById("sidebarOverlay");

const serviceTableBody = document.getElementById("serviceTableBody");
const serviceSearch = document.getElementById("serviceSearch");
const departmentFilter = document.getElementById("departmentFilter");
const availabilityFilter = document.getElementById("availabilityFilter");
const pagination = document.getElementById("pagination");

const serviceForm = document.getElementById("serviceForm");
const serviceName = document.getElementById("serviceName");
const serviceDepartment = document.getElementById("serviceDepartment");
const serviceDuration = document.getElementById("serviceDuration");
const servicePrice = document.getElementById("servicePrice");
const serviceDescription = document.getElementById("serviceDescription");

const bookingToggle = document.getElementById("bookingToggle");
const publishToggle = document.getElementById("publishToggle");
const referralToggle = document.getElementById("referralToggle");

const formMessage = document.getElementById("formMessage");

/* =========================================
   SIDEBAR
========================================= */

function isMobileLayout() {
    return window.matchMedia("(max-width: 1050px)").matches;
}

function updateSidebarButton() {
    const expanded = isMobileLayout()
        ? document.body.classList.contains("sidebar-open")
        : !document.body.classList.contains("sidebar-collapsed");

    sidebarToggle.setAttribute("aria-expanded", String(expanded));
}

function closeSidebar() {
    document.body.classList.remove("sidebar-open");
    updateSidebarButton();
}

sidebarToggle.addEventListener("click", () => {
    if (isMobileLayout()) {
        document.body.classList.toggle("sidebar-open");
    } else {
        document.body.classList.toggle("sidebar-collapsed");
    }

    updateSidebarButton();
});

sidebarOverlay.addEventListener("click", closeSidebar);

document.addEventListener("keydown", event => {
    if (event.key === "Escape") {
        closeSidebar();
    }

    if ((event.ctrlKey || event.metaKey) &&
        event.key.toLowerCase() === "k") {
        event.preventDefault();

        const globalSearch = document.getElementById("globalSearch");

        if (globalSearch && globalSearch.offsetParent !== null) {
            globalSearch.focus();
        } else {
            serviceSearch.focus();
        }
    }
});

window.addEventListener("resize", () => {
    if (!isMobileLayout()) {
        document.body.classList.remove("sidebar-open");
    } else {
        document.body.classList.remove("sidebar-collapsed");
    }

    updateSidebarButton();
});

/* =========================================
   SAFE HTML
========================================= */

function escapeHTML(value) {
    return String(value).replace(/[&<>"']/g, char => {
        const entities = {
            "&": "&amp;",
            "<": "&lt;",
            ">": "&gt;",
            '"': "&quot;",
            "'": "&#39;"
        };
        return entities[char];
    });
}

/* =========================================
   FORMAT PRICE
========================================= */

function formatPrice(value) {
    return Number(value).toLocaleString("en-LK", {
        minimumFractionDigits: 2,
        maximumFractionDigits: 2
    });
}

/* =========================================
   FILTER SERVICES
========================================= */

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

        return matchesSearch &&
               matchesDepartment &&
               matchesAvailability;
    });
}

/* =========================================
   RENDER SERVICES
========================================= */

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

    document.getElementById("tableCount").textContent =
        `Showing ${first}–${last} of ${filtered.length} services`;

    renderPagination(totalPages);
    updateStatistics();
}

/* =========================================
   PAGINATION
========================================= */

function renderPagination(totalPages) {
    pagination.innerHTML = "";

    function addButton(label, page, active = false, disabled = false) {
        const button = document.createElement("button");

        button.type = "button";
        button.textContent = label;
        button.disabled = disabled;

        if (active) button.classList.add("active");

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

/* =========================================
   STATISTICS
========================================= */

function updateStatistics() {
    const available = services.filter(item => item.active).length;
    const unavailable = services.length - available;

    document.getElementById("totalServices").textContent =
        services.length;

    document.getElementById("availableServices").textContent =
        available;

    document.getElementById("unavailableText").textContent =
        `${unavailable} temporarily unavailable`;

    // The original screenshot uses an illustrative LKR 3,250.
    // Recalculate only after an edit or addition.
    if (statisticsChanged) {
        const published = services.filter(item => item.published);
        const average = published.length
            ? published.reduce((sum, item) => sum + item.price, 0) /
              published.length
            : 0;

        document.getElementById("averageFee").textContent =
            `LKR ${Math.round(average).toLocaleString("en-LK")}`;
    }
}

let statisticsChanged = false;

/* =========================================
   EDIT SERVICE
========================================= */

function editService(code) {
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

    document.getElementById("formHeading").textContent =
        "Edit service";

    document.getElementById("selectedService").textContent =
        `${service.name} • ${service.code}`;

    document.getElementById("saveButtonText").textContent =
        "Save service";

    formMessage.textContent = "";
    formMessage.classList.remove("error");

    document.querySelector(".edit-card").scrollIntoView({
        behavior: "smooth",
        block: "start"
    });
}

/* =========================================
   ADD SERVICE
========================================= */

document.getElementById("addServiceBtn").addEventListener(
    "click",
    () => {
        isAddingService = true;
        selectedCode = null;

        serviceForm.reset();

        bookingToggle.checked = true;
        publishToggle.checked = true;
        referralToggle.checked = false;

        document.getElementById("formHeading").textContent =
            "Add service";

        document.getElementById("selectedService").textContent =
            "Create a new clinic service";

        document.getElementById("saveButtonText").textContent =
            "Create service";

        formMessage.textContent = "";
        formMessage.classList.remove("error");

        document.querySelector(".edit-card").scrollIntoView({
            behavior: "smooth",
            block: "start"
        });
    }
);

/* =========================================
   GENERATE SERVICE CODE
========================================= */

function generateServiceCode() {
    const maxNumber = services.reduce((max, service) => {
        const number = Number(service.code.replace("SVC-", ""));
        return Math.max(max, Number.isFinite(number) ? number : 0);
    }, 0);

    return `SVC-${String(maxNumber + 1).padStart(3, "0")}`;
}

/* =========================================
   SAVE SERVICE
========================================= */

serviceForm.addEventListener("submit", event => {
    event.preventDefault();

    const name = serviceName.value.trim();
    const department = serviceDepartment.value;
    const duration = Number(serviceDuration.value);
    const price = Number(servicePrice.value);
    const description = serviceDescription.value.trim();

    formMessage.classList.remove("error");

    if (!name || !department || !duration ||
        servicePrice.value === "" ||
        !Number.isFinite(price) || price < 0) {
        showError("Please complete all required fields correctly.");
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

        formMessage.textContent =
            "Service created successfully (demo only).";
    } else {
        const service = services.find(
            item => item.code === selectedCode
        );

        if (!service) {
            showError("Selected service was not found.");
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

        formMessage.textContent =
            "Service updated successfully (demo only).";
    }

    statisticsChanged = true;

    document.getElementById("formHeading").textContent =
        "Edit service";

    document.getElementById("selectedService").textContent =
        `${name} • ${selectedCode}`;

    document.getElementById("saveButtonText").textContent =
        "Save service";

    currentPage = 1;
    renderServices();
});

function showError(message) {
    formMessage.textContent = message;
    formMessage.classList.add("error");
}

/* =========================================
   SEARCH AND FILTER
========================================= */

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

/* =========================================
   INITIALIZE
========================================= */

function initializePage() {
    renderServices();
    editServiceInitial("SVC-001");
    updateSidebarButton();
}

function editServiceInitial(code) {
    const service = services.find(item => item.code === code);
    if (!service) return;

    serviceName.value = service.name;
    serviceDepartment.value = service.department;
    serviceDuration.value = String(service.duration);
    servicePrice.value = service.price;
    serviceDescription.value = service.description;

    bookingToggle.checked = service.active;
    publishToggle.checked = service.published;
    referralToggle.checked = service.referral;
}

initializePage();
