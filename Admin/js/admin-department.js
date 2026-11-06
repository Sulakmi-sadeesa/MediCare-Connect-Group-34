
"use strict";

/* ==========================================
   SAMPLE DEPARTMENT DATA
========================================== */

const initialDepartments = [
    {
        name: "General Medicine",
        code: "DEP-GM",
        head: "Dr. Nimesha Perera",
        doctors: 4,
        staff: 12,
        location: "Ground floor",
        detailLocation: "Ground floor • Rooms 02 & 03",
        status: "Active",
        support: "Reception 3 • Nursing 4 • Care coordination 1",
        services: "General consultation, follow-up visits and health screening"
    },
    {
        name: "Cardiology",
        code: "DEP-CD",
        head: "Dr. Ayesha Fernando",
        doctors: 2,
        staff: 7,
        location: "First floor",
        detailLocation: "First floor",
        status: "Active",
        support: "Nursing and clinical support",
        services: "Cardiac consultation, ECG and follow-up care"
    },
    {
        name: "Laboratory",
        code: "DEP-LB",
        head: "Dr. Isuri Jayawardena",
        doctors: 1,
        staff: 5,
        location: "Ground floor",
        detailLocation: "Ground floor",
        status: "Active",
        support: "Laboratory technicians and support staff",
        services: "Blood tests, sample collection and laboratory reports"
    },
    {
        name: "Dental Care",
        code: "DEP-DN",
        head: "Dr. Ruwan Senanayake",
        doctors: 2,
        staff: 4,
        location: "First floor",
        detailLocation: "First floor",
        status: "Active",
        support: "Dental assistants and support staff",
        services: "Dental consultation, oral care and treatment"
    },
    {
        name: "Paediatrics",
        code: "DEP-PD",
        head: "Dr. Malithi De Silva",
        doctors: 3,
        staff: 4,
        location: "Ground floor",
        detailLocation: "Ground floor",
        status: "Active",
        support: "Paediatric nursing support",
        services: "Child health consultation and routine check-ups"
    },
    {
        name: "Pharmacy",
        code: "DEP-PH",
        head: "Hiruni Fernando",
        doctors: 0,
        staff: 2,
        location: "Ground floor",
        detailLocation: "Ground floor",
        status: "Active",
        support: "Pharmacists and pharmacy support",
        services: "Prescription dispensing and medication guidance"
    },
    {
        name: "Administration",
        code: "DEP-AD",
        head: "Kasun De Silva",
        doctors: 0,
        staff: 2,
        location: "Office",
        detailLocation: "Office",
        status: "Active",
        support: "Administrative personnel",
        services: "Clinic administration and operational coordination"
    }
];

/* ==========================================
   APPLICATION STATE
========================================== */

let departments = initialDepartments.map(item => ({ ...item }));

let selectedCode = "DEP-GM";
let isAddingDepartment = false;
let currentPage = 1;

const rowsPerPage = 7;

/* ==========================================
   ELEMENTS
========================================== */

const sidebarToggle = document.getElementById("sidebarToggle");
const sidebarOverlay = document.getElementById("sidebarOverlay");

const tableBody = document.getElementById("departmentTableBody");
const searchInput = document.getElementById("departmentSearch");
const statusFilter = document.getElementById("statusFilter");
const pagination = document.getElementById("pagination");

const departmentForm = document.getElementById("departmentForm");
const formMessage = document.getElementById("formMessage");

const departmentName = document.getElementById("departmentName");
const departmentCode = document.getElementById("departmentCode");
const departmentHead = document.getElementById("departmentHead");
const departmentLocation = document.getElementById("departmentLocation");
const departmentStatus = document.getElementById("departmentStatus");

/* ==========================================
   SIDEBAR
========================================== */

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
            searchInput.focus();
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

/* ==========================================
   SAFE TEXT OUTPUT
========================================== */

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

/* ==========================================
   FILTER DEPARTMENTS
========================================== */

function getFilteredDepartments() {
    const search = searchInput.value.toLowerCase().trim();
    const status = statusFilter.value;

    return departments.filter(department => {
        const matchesSearch =
            department.name.toLowerCase().includes(search) ||
            department.code.toLowerCase().includes(search) ||
            department.head.toLowerCase().includes(search);

        const matchesStatus =
            status === "all" || department.status === status;

        return matchesSearch && matchesStatus;
    });
}

/* ==========================================
   RENDER TABLE
========================================== */

function renderDepartments() {
    const filtered = getFilteredDepartments();

    const totalPages = Math.max(
        1,
        Math.ceil(filtered.length / rowsPerPage)
    );

    if (currentPage > totalPages) {
        currentPage = totalPages;
    }

    const startIndex = (currentPage - 1) * rowsPerPage;
    const pageItems = filtered.slice(
        startIndex,
        startIndex + rowsPerPage
    );

    tableBody.innerHTML = "";

    if (pageItems.length === 0) {
        tableBody.innerHTML = `
            <tr>
                <td colspan="7" style="text-align:center;padding:25px">
                    No departments found.
                </td>
            </tr>
        `;
    }

    pageItems.forEach(department => {
        const row = document.createElement("tr");

        const statusClass = department.status === "Active"
            ? ""
            : "inactive";

        row.innerHTML = `
            <td>
                <span class="department-name">
                    ${escapeHTML(department.name)}
                </span>

                <span class="department-code">
                    ${escapeHTML(department.code)}
                </span>
            </td>

            <td>${escapeHTML(department.head)}</td>

            <td>${department.doctors}</td>

            <td>${department.staff}</td>

            <td>${escapeHTML(department.location)}</td>

            <td>
                <span class="status ${statusClass}">
                    ${escapeHTML(department.status)}
                </span>
            </td>

            <td>
                <button class="table-action"
                        type="button">
                    Edit
                </button>
            </td>
        `;

        row.querySelector(".table-action").addEventListener(
            "click",
            () => editDepartment(department.code)
        );

        tableBody.appendChild(row);
    });

    const first = filtered.length ? startIndex + 1 : 0;
    const last = Math.min(
        startIndex + rowsPerPage,
        filtered.length
    );

    document.getElementById("tableCount").textContent =
        `Showing ${first}–${last} of ${filtered.length} departments`;

    renderPagination(totalPages);
    updateStatistics();
}

/* ==========================================
   PAGINATION
========================================== */

function renderPagination(totalPages) {
    pagination.innerHTML = "";

    function addPageButton(label, page, active = false, disabled = false) {
        const button = document.createElement("button");

        button.textContent = label;
        button.type = "button";

        if (active) {
            button.classList.add("active");
        }

        button.disabled = disabled;

        button.addEventListener("click", () => {
            currentPage = page;
            renderDepartments();
        });

        pagination.appendChild(button);
    }

    addPageButton("‹", currentPage - 1, false, currentPage === 1);

    for (let page = 1; page <= totalPages; page++) {
        addPageButton(
            String(page),
            page,
            page === currentPage
        );
    }

    addPageButton(
        "›",
        currentPage + 1,
        false,
        currentPage === totalPages
    );
}

/* ==========================================
   STATISTICS
========================================== */

function updateStatistics() {
    const total = departments.length;

    const active = departments.filter(
        item => item.status === "Active"
    ).length;

    const doctors = departments.reduce(
        (sum, item) => sum + item.doctors,
        0
    );

    // The screenshot's 36 is the total clinic headcount.
    // Department staff values include assigned doctors.
    const staff = departments.reduce(
        (sum, item) => sum + item.staff,
        0
    );

    document.getElementById("totalDepartments").textContent = total;
    document.getElementById("activeDepartments").textContent = active;
    document.getElementById("assignedDoctors").textContent = doctors;
    document.getElementById("assignedStaff").textContent = staff;
}

/* ==========================================
   SELECT / EDIT DEPARTMENT
========================================== */

function editDepartment(code) {
    const department = departments.find(
        item => item.code === code
    );

    if (!department) return;

    isAddingDepartment = false;
    selectedCode = department.code;

    departmentName.value = department.name;
    departmentCode.value = department.code;
    departmentHead.value = department.head;
    departmentLocation.value = department.detailLocation;
    departmentStatus.value = department.status;

    document.getElementById("formHeading").textContent =
        "Edit department";

    document.getElementById("selectedDepartment").textContent =
        `Selected: ${department.name} • ${department.code}`;

    document.getElementById("saveButtonText").textContent =
        "Save department";

    formMessage.textContent = "";
    formMessage.classList.remove("error");

    updateCoverage(department);

    document.querySelector(".edit-card").scrollIntoView({
        behavior: "smooth",
        block: "start"
    });
}

/* ==========================================
   DEPARTMENT COVERAGE
========================================== */

function updateCoverage(department) {
    document.getElementById("coverageName").textContent =
        department.name;

    const supportCount = Math.max(
        0,
        department.staff - department.doctors
    );

    document.getElementById("coverageNumbers").textContent =
        `${department.doctors} doctors • ${supportCount} support staff`;

    document.getElementById("coverageStaff").textContent =
        department.support;

    document.getElementById("coverageServices").textContent =
        department.services;
}

/* ==========================================
   ADD DEPARTMENT
========================================== */

document.getElementById("addDepartmentBtn").addEventListener(
    "click",
    () => {
        isAddingDepartment = true;
        selectedCode = null;

        departmentForm.reset();

        document.getElementById("formHeading").textContent =
            "Add department";

        document.getElementById("selectedDepartment").textContent =
            "Create a new department";

        document.getElementById("saveButtonText").textContent =
            "Create department";

        formMessage.textContent = "";
        formMessage.classList.remove("error");

        document.getElementById("coverageName").textContent =
            "New department";

        document.getElementById("coverageNumbers").textContent =
            "0 doctors • 0 support staff";

        document.getElementById("coverageStaff").textContent =
            "Staff assignments pending";

        document.getElementById("coverageServices").textContent =
            "Services not configured";

        document.querySelector(".edit-card").scrollIntoView({
            behavior: "smooth",
            block: "start"
        });

        departmentName.focus({ preventScroll: true });
    }
);

/* ==========================================
   SAVE DEPARTMENT
========================================== */

departmentForm.addEventListener("submit", event => {
    event.preventDefault();

    const name = departmentName.value.trim();
    const code = departmentCode.value.trim().toUpperCase();
    const head = departmentHead.value;
    const location = departmentLocation.value.trim();
    const status = departmentStatus.value;

    formMessage.classList.remove("error");

    if (!name || !code || !head) {
        showFormError("Please complete all required fields.");
        return;
    }

    const duplicate = departments.some(item =>
        item.code.toLowerCase() === code.toLowerCase() &&
        item.code !== selectedCode
    );

    if (duplicate) {
        showFormError("This department code already exists.");
        return;
    }

    if (isAddingDepartment) {
        departments.push({
            name,
            code,
            head,
            doctors: 0,
            staff: 0,
            location: location || "Not assigned",
            detailLocation: location,
            status,
            support: "Staff assignments pending",
            services: "Services not configured"
        });

        formMessage.textContent =
            "Department created successfully (demo only).";

    } else {
        const department = departments.find(
            item => item.code === selectedCode
        );

        if (!department) {
            showFormError("Selected department was not found.");
            return;
        }

        department.name = name;
        department.code = code;
        department.head = head;
        department.location = location || "Not assigned";
        department.detailLocation = location;
        department.status = status;

        formMessage.textContent =
            "Department updated successfully (demo only).";
    }

    selectedCode = code;
    isAddingDepartment = false;

    document.getElementById("formHeading").textContent =
        "Edit department";

    document.getElementById("selectedDepartment").textContent =
        `Selected: ${name} • ${code}`;

    document.getElementById("saveButtonText").textContent =
        "Save department";

    const updated = departments.find(item => item.code === code);

    updateCoverage(updated);
    currentPage = 1;
    renderDepartments();
});

function showFormError(message) {
    formMessage.textContent = message;
    formMessage.classList.add("error");
}

/* ==========================================
   SEARCH AND FILTER
========================================== */

searchInput.addEventListener("input", () => {
    currentPage = 1;
    renderDepartments();
});

statusFilter.addEventListener("change", () => {
    currentPage = 1;
    renderDepartments();
});

/* ==========================================
   EXPORT CSV
========================================== */

document.getElementById("exportBtn").addEventListener(
    "click",
    () => {
        const rows = [
            [
                "Department",
                "Code",
                "Head",
                "Doctors",
                "Total Staff",
                "Location",
                "Status"
            ]
        ];

        getFilteredDepartments().forEach(item => {
            rows.push([
                item.name,
                item.code,
                item.head,
                item.doctors,
                item.staff,
                item.location,
                item.status
            ]);
        });

        const csv = rows.map(row =>
            row.map(value => {
                const text = String(value).replace(/"/g, '""');
                return `"${text}"`;
            }).join(",")
        ).join("\r\n");

        const blob = new Blob(
            ["\uFEFF" + csv],
            { type: "text/csv;charset=utf-8;" }
        );

        const url = URL.createObjectURL(blob);
        const link = document.createElement("a");

        link.href = url;
        link.download = "departments.csv";

        document.body.appendChild(link);
        link.click();
        link.remove();

        URL.revokeObjectURL(url);
    }
);

/* ==========================================
   INITIALIZE
========================================== */

function initializePage() {
    renderDepartments();

    const selected = departments.find(
        item => item.code === selectedCode
    );

    if (selected) {
        departmentHead.value = selected.head;
        updateCoverage(selected);
    }

    updateSidebarButton();
}

initializePage();
