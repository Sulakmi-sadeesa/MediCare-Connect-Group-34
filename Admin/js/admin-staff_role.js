
// ============================================
// MEDICARE CONNECT
// STAFF ROLE & DEPARTMENT ASSIGNMENT
// ============================================

document.addEventListener("DOMContentLoaded", () => {

    // SIDEBAR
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

    document.addEventListener("keydown", e => {
        if (e.key === "Escape") closeSidebar();
    });

    // DATE
    document.getElementById("currentDate").textContent =
        new Intl.DateTimeFormat("en-GB", {
            weekday: "short",
            day: "2-digit",
            month: "short",
            year: "numeric",
            timeZone: "Asia/Colombo"
        }).format(new Date()) + " • Asia/Colombo";

    // SAMPLE STAFF DATA
    // Replace with data from the Spring Boot API later.

    const assignments = [
        {
            id: "STF-00124",
            name: "Tharushi Silva",
            role: "Receptionist",
            department: "General Medicine",
            additional: "",
            date: "2024-06-01",
            assignedBy: "Kasun De Silva"
        },
        {
            id: "STF-00125",
            name: "Chamodi Perera",
            role: "Nurse",
            department: "Cardiology",
            additional: "",
            date: "2025-03-15",
            assignedBy: "Kasun De Silva"
        },
        {
            id: "STF-00126",
            name: "Dilan Jayasinghe",
            role: "Lab Technician",
            department: "Laboratory",
            additional: "",
            date: "2025-01-02",
            assignedBy: "Kasun De Silva"
        },
        {
            id: "STF-00123",
            name: "Dr. Nimesha Perera",
            role: "Doctor",
            department: "General Medicine",
            additional: "",
            date: "2023-05-15",
            assignedBy: "Kasun De Silva"
        }
    ];

    const staffSelect = document.getElementById("staffMember");
    const roleSelect = document.getElementById("role");
    const primarySelect = document.getElementById("primaryDepartment");
    const additionalSelect = document.getElementById("additionalDepartment");
    const effectiveDate = document.getElementById("effectiveDate");
    const reasonInput = document.getElementById("reason");

    const currentAssignment = document.getElementById("currentAssignment");
    const permissionSubtitle = document.getElementById("permissionSubtitle");
    const permissionList = document.getElementById("permissionList");
    const assignmentPreview = document.getElementById("assignmentPreview");
    const formMessage = document.getElementById("formMessage");

    const searchInput = document.getElementById("assignmentSearch");
    const roleFilter = document.getElementById("roleFilter");
    const departmentFilter = document.getElementById("departmentFilter");
    const tableBody = document.getElementById("assignmentsTable");
    const tableInfo = document.getElementById("tableInfo");

    let currentPage = 1;
    const pageSize = 4;

    function formatDate(value) {
        if (!value) return "";
        const [year, month, day] = value.split("-");
        const date = new Date(Number(year), Number(month) - 1, Number(day));

        return date.toLocaleDateString("en-GB", {
            day: "2-digit",
            month: "short",
            year: "numeric"
        });
    }

    // =====================================
    // STAFF SELECTION
    // =====================================

    function loadStaff() {
        const staff = assignments.find(
            item => item.id === staffSelect.value
        );

        if (!staff) return;

        roleSelect.value = staff.role;
        primarySelect.value = staff.department;
        additionalSelect.value = staff.additional;

        currentAssignment.textContent =
            staff.role + " • " + staff.department +
            " • Effective " + formatDate(staff.date);

        updatePreview();
    }

    // =====================================
    // PERMISSION RULES
    // =====================================

    const permissionRules = {
        "Receptionist": [true, true, false, false],
        "Doctor": [false, true, true, false],
        "Nurse": [false, true, true, false],
        "Lab Technician": [false, false, true, false],
        "Pharmacist": [false, false, true, false],
        "Administrator": [true, true, false, true]
    };

    const permissionDescriptions = [
        {
            title: "Patient registration",
            description: "View identity and contact details; register new patients."
        },
        {
            title: "Appointments & queues",
            description: "Create, reschedule and manage assigned channels."
        },
        {
            title: "Medical reports & prescriptions",
            description: "Clinical content and editing are restricted."
        },
        {
            title: "Accounts, finance & settings",
            description: "Administrative and financial actions are restricted."
        }
    ];

    function updatePermissions() {
        const role = roleSelect.value;
        const rules = permissionRules[role] || [false, false, false, false];

        permissionSubtitle.textContent =
            role + " • " + primarySelect.value +
            (additionalSelect.value ? " + " + additionalSelect.value : "");

        permissionList.innerHTML = "";

        permissionDescriptions.forEach((permission, index) => {
            const allowed = rules[index];

            const item = document.createElement("div");
            item.className = "permission-item";

            const title = document.createElement("strong");
            title.textContent = permission.title;

            const description = document.createElement("p");
            description.textContent = permission.description;

            const state = document.createElement("span");
            state.className = "permission-state" + (allowed ? "" : " denied");
            state.textContent = allowed ? "Allowed" : "No access";

            item.append(title, description, state);
            permissionList.appendChild(item);
        });
    }

    // =====================================
    // LIVE ASSIGNMENT PREVIEW
    // =====================================

    function updatePreview() {
        const staff = assignments.find(
            item => item.id === staffSelect.value
        );

        if (!staff) return;

        const primary = primarySelect.value;
        const additional = additionalSelect.value;

        if (primary === additional && additional !== "") {
            assignmentPreview.textContent =
                "Primary and additional departments must be different.";
        } else if (staff.role !== roleSelect.value) {
            assignmentPreview.textContent =
                "Preview: Changes role from " + staff.role +
                " to " + roleSelect.value + ". Review permissions before saving.";
        } else if (primary !== staff.department) {
            assignmentPreview.textContent =
                "Preview: Changes primary department to " + primary +
                (additional ? " with additional " + additional + " access." : ".");
        } else if (additional) {
            assignmentPreview.textContent =
                "Preview: Adds " + additional +
                " access. Current " + primary + " access is retained.";
        } else {
            assignmentPreview.textContent =
                "Preview: Maintains " + primary +
                " access for the selected staff member.";
        }

        updatePermissions();
    }

    staffSelect.addEventListener("change", loadStaff);

    [roleSelect, primarySelect, additionalSelect].forEach(element => {
        element.addEventListener("change", updatePreview);
    });

    // =====================================
    // SHOW MESSAGE
    // =====================================

    function showMessage(message, type) {
        formMessage.textContent = message;
        formMessage.className = "form-message show " + type;
    }

    // =====================================
    // SAVE ASSIGNMENT - FRONTEND DEMO
    // =====================================

    document.getElementById("assignmentForm")
        .addEventListener("submit", event => {

            event.preventDefault();

            if (!event.currentTarget.reportValidity()) return;

            if (primarySelect.value === additionalSelect.value &&
                additionalSelect.value !== "") {
                showMessage(
                    "Primary and additional departments cannot be the same.",
                    "error"
                );
                return;
            }

            const staff = assignments.find(
                item => item.id === staffSelect.value
            );

            if (!staff) {
                showMessage("Please select a valid staff member.", "error");
                return;
            }

            const payload = {
                staffId: staff.id,
                role: roleSelect.value,
                primaryDepartment: primarySelect.value,
                additionalDepartment: additionalSelect.value || null,
                effectiveDate: effectiveDate.value,
                reason: reasonInput.value.trim()
            };

            // Demo state update only.
            // Backend must verify administrator permissions,
            // validate role changes, enforce least privilege,
            // and create an immutable audit record.
            // Never trust permission rules from frontend JS.

            staff.role = payload.role;
            staff.department = payload.primaryDepartment;
            staff.additional = payload.additionalDepartment || "";
            staff.date = payload.effectiveDate;

            currentAssignment.textContent =
                staff.role + " • " + staff.department +
                " • Effective " + formatDate(staff.date);

            renderTable();

            showMessage(
                "Assignment updated in this demo. Connect the backend to save permanently.",
                "success"
            );
        });

    // =====================================
    // FILTER & PAGINATION
    // =====================================

    function getFilteredAssignments() {
        const query = searchInput.value.toLowerCase().trim();
        const role = roleFilter.value;
        const department = departmentFilter.value;

        return assignments.filter(staff => {
            const searchable =
                (staff.name + " " + staff.id + " " +
                 staff.role + " " + staff.department + " " +
                 staff.additional).toLowerCase();

            const matchesSearch = searchable.includes(query);
            const matchesRole = !role || staff.role === role;
            const matchesDepartment = !department ||
                staff.department === department ||
                staff.additional === department;

            return matchesSearch && matchesRole && matchesDepartment;
        });
    }

    function createCell(row, value, smallText) {
        const cell = document.createElement("td");
        cell.textContent = value;

        if (smallText) {
            const small = document.createElement("small");
            small.textContent = smallText;
            cell.appendChild(small);
        }

        row.appendChild(cell);
        return cell;
    }

    function renderTable() {
        const filtered = getFilteredAssignments();
        const totalPages = Math.max(1, Math.ceil(filtered.length / pageSize));

        currentPage = Math.min(currentPage, totalPages);

        const start = (currentPage - 1) * pageSize;
        const visible = filtered.slice(start, start + pageSize);

        tableBody.innerHTML = "";

        if (visible.length === 0) {
            const row = document.createElement("tr");
            const cell = document.createElement("td");
            cell.colSpan = 6;
            cell.className = "empty-row";
            cell.textContent = "No matching assignments found.";
            row.appendChild(cell);
            tableBody.appendChild(row);
        }

        visible.forEach(staff => {
            const row = document.createElement("tr");

            createCell(row, staff.name, staff.id);
            createCell(row, staff.role);
            createCell(
                row,
                staff.department +
                (staff.additional ? " + " + staff.additional : "")
            );
            createCell(row, formatDate(staff.date));
            createCell(row, staff.assignedBy);

            const actionCell = document.createElement("td");
            const button = document.createElement("button");
            button.type = "button";
            button.className = "edit-link";
            button.textContent = "Edit assignment";

            button.addEventListener("click", () => {
                staffSelect.value = staff.id;
                loadStaff();

                document.getElementById("assignmentForm")
                    .scrollIntoView({ behavior: "smooth" });
            });

            actionCell.appendChild(button);
            row.appendChild(actionCell);
            tableBody.appendChild(row);
        });

        tableInfo.textContent = filtered.length
            ? `Showing ${start + 1}–${Math.min(start + pageSize, filtered.length)} of ${filtered.length} sample assignments`
            : "Showing 0 assignments";

        document.querySelectorAll(".page-number").forEach(button => {
            const page = Number(button.dataset.page);
            button.classList.toggle("active", page === currentPage);
            button.hidden = page > totalPages;
        });
    }

    [searchInput, roleFilter, departmentFilter].forEach(element => {
        element.addEventListener("input", () => {
            currentPage = 1;
            renderTable();
        });
    });

    document.querySelectorAll(".page-number").forEach(button => {
        button.addEventListener("click", () => {
            currentPage = Number(button.dataset.page);
            renderTable();
        });
    });

    document.getElementById("prevPage").addEventListener("click", () => {
        if (currentPage > 1) {
            currentPage--;
            renderTable();
        }
    });

    document.getElementById("nextPage").addEventListener("click", () => {
        const totalPages =
            Math.ceil(getFilteredAssignments().length / pageSize);

        if (currentPage < totalPages) {
            currentPage++;
            renderTable();
        }
    });

    // =====================================
    // EXPORT CSV
    // =====================================

    document.getElementById("exportButton").addEventListener("click", () => {
        const headers = [
            "Staff ID", "Staff Name", "Role",
            "Primary Department", "Additional Department",
            "Effective Date", "Assigned By"
        ];

        const rows = getFilteredAssignments().map(staff => [
            staff.id,
            staff.name,
            staff.role,
            staff.department,
            staff.additional,
            staff.date,
            staff.assignedBy
        ]);

        const escapeCsv = value =>
            '"' + String(value ?? "").replace(/"/g, '""') + '"';

        const csv = [headers, ...rows]
            .map(row => row.map(escapeCsv).join(","))
            .join("\r\n");

        const blob = new Blob([csv], {
            type: "text/csv;charset=utf-8"
        });

        const url = URL.createObjectURL(blob);
        const link = document.createElement("a");
        link.href = url;
        link.download = "staff_role_assignments.csv";
        link.click();
        URL.revokeObjectURL(url);
    });

    // GLOBAL SEARCH SHORTCUT
    document.addEventListener("keydown", event => {
        if ((event.ctrlKey || event.metaKey) &&
            event.key.toLowerCase() === "k") {

            event.preventDefault();

            const search = document.getElementById("globalSearch");
            if (search.offsetParent !== null) search.focus();
        }
    });

    // INITIAL DISPLAY
    updatePreview();
    renderTable();
});
