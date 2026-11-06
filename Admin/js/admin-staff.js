
// =====================================
// MEDICARE CONNECT - STAFF MANAGEMENT
// =====================================

document.addEventListener("DOMContentLoaded", () => {

    // =====================================
    // SIDEBAR
    // =====================================

    const sidebar = document.getElementById("sidebar");
    const menuToggle = document.getElementById("menuToggle");
    const overlay = document.getElementById("sidebarOverlay");

    function closeSidebar() {
        sidebar.classList.remove("open");
        overlay.classList.remove("show");
    }

    menuToggle.addEventListener("click", () => {
        sidebar.classList.toggle("open");
        overlay.classList.toggle("show");
    });

    overlay.addEventListener("click", closeSidebar);

    document.addEventListener("keydown", event => {
        if (event.key === "Escape") {
            closeSidebar();
        }
    });

    // =====================================
    // CURRENT DATE
    // =====================================

    document.getElementById("currentDate").textContent =
        new Intl.DateTimeFormat("en-GB", {
            weekday: "short",
            day: "2-digit",
            month: "short",
            year: "numeric",
            timeZone: "Asia/Colombo"
        }).format(new Date()) + " • Asia/Colombo";

    // =====================================
    // STAFF SAMPLE DATA
    // =====================================
    // Replace with Spring Boot API data later.

    const staffMembers = [
        {
            id: "STF-00001",
            name: "Kasun De Silva",
            role: "Administrator",
            department: "Administration",
            email: "kasun@medihouse.lk",
            phone: "+94 77 234 5701",
            status: "Active"
        },
        {
            id: "STF-00123",
            name: "Dr. Nimesha Perera",
            role: "Doctor",
            department: "General Medicine",
            email: "nimesha.perera@medihouse.lk",
            phone: "+94 77 123 4567",
            status: "Active"
        },
        {
            id: "STF-00124",
            name: "Tharushi Silva",
            role: "Receptionist",
            department: "General Medicine",
            email: "tharushi@medihouse.lk",
            phone: "+94 71 234 5703",
            status: "Active"
        },
        {
            id: "STF-00125",
            name: "Chamodi Perera",
            role: "Nurse",
            department: "Cardiology",
            email: "chamodi@medihouse.lk",
            phone: "+94 76 234 5704",
            status: "Active"
        },
        {
            id: "STF-00126",
            name: "Dilan Jayasinghe",
            role: "Lab Technician",
            department: "Laboratory",
            email: "dilan@medihouse.lk",
            phone: "+94 70 234 5705",
            status: "Active"
        },
        {
            id: "STF-00127",
            name: "Hiruni Fernando",
            role: "Pharmacist",
            department: "Pharmacy",
            email: "hiruni@medihouse.lk",
            phone: "+94 71 234 5706",
            status: "Active"
        }
    ];

    // =====================================
    // ELEMENTS
    // =====================================

    const tableBody = document.getElementById("staffTableBody");
    const staffSearch = document.getElementById("staffSearch");
    const roleFilter = document.getElementById("roleFilter");
    const departmentFilter = document.getElementById("departmentFilter");
    const statusFilter = document.getElementById("statusFilter");
    const pagination = document.getElementById("pagination");
    const tableInfo = document.getElementById("tableInfo");

    const rowsPerPage = 6;
    let currentPage = 1;

    // =====================================
    // FILTER STAFF
    // =====================================

    function getFilteredStaff() {
        const search = staffSearch.value.toLowerCase().trim();
        const role = roleFilter.value;
        const department = departmentFilter.value;
        const status = statusFilter.value;

        return staffMembers.filter(staff => {
            const matchesSearch =
                staff.name.toLowerCase().includes(search) ||
                staff.id.toLowerCase().includes(search) ||
                staff.email.toLowerCase().includes(search) ||
                staff.phone.toLowerCase().includes(search);

            const matchesRole =
                role === "all" || staff.role === role;

            const matchesDepartment =
                department === "all" ||
                staff.department === department;

            const matchesStatus =
                status === "all" || staff.status === status;

            return matchesSearch &&
                   matchesRole &&
                   matchesDepartment &&
                   matchesStatus;
        });
    }

    // =====================================
    // SAFE TEXT OUTPUT
    // =====================================

    function escapeHTML(value) {
        return String(value)
            .replace(/&/g, "&amp;")
            .replace(/</g, "&lt;")
            .replace(/>/g, "&gt;")
            .replace(/"/g, "&quot;")
            .replace(/'/g, "&#39;");
    }

    // =====================================
    // DISPLAY STAFF
    // =====================================

    function renderStaff() {
        const filtered = getFilteredStaff();

        const totalPages = Math.max(
            1,
            Math.ceil(filtered.length / rowsPerPage)
        );

        currentPage = Math.min(currentPage, totalPages);

        const start = (currentPage - 1) * rowsPerPage;
        const pageStaff = filtered.slice(start, start + rowsPerPage);

        tableBody.innerHTML = "";

        if (pageStaff.length === 0) {
            tableBody.innerHTML = `
                <tr>
                    <td colspan="6" class="empty-row">
                        No staff members found.
                    </td>
                </tr>
            `;
        } else {
            pageStaff.forEach(staff => {
                const statusClass = staff.status.toLowerCase();

                const row = document.createElement("tr");

                row.innerHTML = `
                    <td>
                        <span class="staff-name">${escapeHTML(staff.name)}</span>
                        <span class="staff-id">${escapeHTML(staff.id)}</span>
                    </td>

                    <td>${escapeHTML(staff.role)}</td>

                    <td>${escapeHTML(staff.department)}</td>

                    <td>
                        <span class="contact-email">${escapeHTML(staff.email)}</span>
                        <span class="contact-phone">${escapeHTML(staff.phone)}</span>
                    </td>

                    <td>
                        <span class="status ${statusClass}">
                            ${escapeHTML(staff.status)}
                        </span>
                    </td>

                    <td>
                        <button class="table-action"
                                data-staff-id="${escapeHTML(staff.id)}">
                            Edit · Assign
                        </button>
                    </td>
                `;

                tableBody.appendChild(row);
            });
        }

        const first = filtered.length === 0 ? 0 : start + 1;
        const last = Math.min(start + rowsPerPage, filtered.length);

        tableInfo.textContent =
            `Showing ${first}–${last} of ${filtered.length} staff members`;

        renderPagination(totalPages);
    }

    // =====================================
    // PAGINATION
    // =====================================

    function renderPagination(totalPages) {
        pagination.innerHTML = "";

        function createButton(label, page, active = false, disabled = false) {
            const button = document.createElement("button");
            button.type = "button";
            button.className = "page-btn" + (active ? " active" : "");
            button.textContent = label;
            button.disabled = disabled;

            button.addEventListener("click", () => {
                currentPage = page;
                renderStaff();
            });

            pagination.appendChild(button);
        }

        createButton("‹", currentPage - 1, false, currentPage === 1);

        for (let page = 1; page <= totalPages; page++) {
            createButton(
                String(page),
                page,
                page === currentPage
            );
        }

        createButton(
            "›",
            currentPage + 1,
            false,
            currentPage === totalPages
        );
    }

    // =====================================
    // SEARCH AND FILTER EVENTS
    // =====================================

    function resetAndRender() {
        currentPage = 1;
        renderStaff();
    }

    staffSearch.addEventListener("input", resetAndRender);
    roleFilter.addEventListener("change", resetAndRender);
    departmentFilter.addEventListener("change", resetAndRender);
    statusFilter.addEventListener("change", resetAndRender);

    // =====================================
    // EDIT / ASSIGN BUTTON
    // =====================================

    tableBody.addEventListener("click", event => {
        const button = event.target.closest(".table-action");

        if (!button) return;

        const staffId = button.dataset.staffId;

        // Pass employee ID to edit page.
        window.location.href =
            "edit_staff.html?id=" + encodeURIComponent(staffId);
    });

    // =====================================
    // GLOBAL SEARCH SHORTCUT
    // =====================================

    const globalSearch = document.getElementById("globalSearch");

    document.addEventListener("keydown", event => {
        if ((event.ctrlKey || event.metaKey) &&
            event.key.toLowerCase() === "k") {
            event.preventDefault();

            if (globalSearch.offsetParent !== null) {
                globalSearch.focus();
            } else {
                staffSearch.focus();
            }
        }
    });

    // =====================================
    // INITIAL DISPLAY
    // =====================================

    renderStaff();

});
