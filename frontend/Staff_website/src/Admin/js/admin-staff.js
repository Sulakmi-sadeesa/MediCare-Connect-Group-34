"use strict";

document.addEventListener("DOMContentLoaded", () => {

    let staffMembers = [];
    let currentPage = 1;
    let currentView = "current";

    const rowsPerPage = 6;

    const $ = id => document.getElementById(id);

    const tableBody = $("staffTableBody");
    const staffSearch = $("staffSearch");
    const roleFilter = $("roleFilter");
    const departmentFilter = $("departmentFilter");
    const statusFilter = $("statusFilter");
    const pagination = $("pagination");
    const tableInfo = $("tableInfo");

    const roleLabels = {
        ADMIN: "Administrator",
        DOCTOR: "Doctor",
        RECEPTIONIST: "Receptionist",
        PHARMACIST: "Pharmacist",
        LAB: "Lab Technician",
        XRAY: "X-Ray Technician",
        SCAN: "Scan Technician"
    };

    // Create staff category buttons

    const viewContainer = document.createElement("div");

    viewContainer.className = "staff-view-tabs";

    viewContainer.innerHTML = `
        <button
            type="button"
            id="currentStaffTab"
            class="staff-view-tab active">
            Current Staff
        </button>

        <button
            type="button"
            id="formerStaffTab"
            class="staff-view-tab">
            Former Staff
            <span id="formerStaffCount">0</span>
        </button>
    `;

    const table = tableBody.closest("table");

    const tableContainer =
        table.closest(".table-container") || table;

    tableContainer.before(viewContainer);

    const currentStaffTab = $("currentStaffTab");
    const formerStaffTab = $("formerStaffTab");

    // Escape displayed values

    function escapeHTML(value) {

        return String(value ?? "")
            .replace(/&/g, "&amp;")
            .replace(/</g, "&lt;")
            .replace(/>/g, "&gt;")
            .replace(/"/g, "&quot;")
            .replace(/'/g, "&#39;");
    }

    // Filter staff records

    function getFilteredStaff() {

        const search =
            staffSearch.value.toLowerCase().trim();

        const role = roleFilter.value;
        const department = departmentFilter.value;
        const status = statusFilter.value;

        return staffMembers.filter(member => {

            const matchesView =
                currentView === "former"
                    ? member.archived
                    : !member.archived;

            const matchesSearch = [
                member.name,
                member.staffId,
                member.email,
                member.phone
            ].some(value =>
                String(value || "")
                    .toLowerCase()
                    .includes(search)
            );

            const matchesRole =
                role === "all" ||
                member.role === role;

            const matchesDepartment =
                department === "all" ||
                member.department === department;

            const matchesStatus =
                currentView === "former" ||
                status === "all" ||
                member.status === status;

            return (
                matchesView &&
                matchesSearch &&
                matchesRole &&
                matchesDepartment &&
                matchesStatus
            );
        });
    }

    // Change staff category

    function changeView(view) {

        currentView = view;
        currentPage = 1;

        currentStaffTab.classList.toggle(
            "active",
            view === "current"
        );

        formerStaffTab.classList.toggle(
            "active",
            view === "former"
        );

        statusFilter.disabled = view === "former";

        renderStaff();
    }

    currentStaffTab.addEventListener("click", () => {
        changeView("current");
    });

    formerStaffTab.addEventListener("click", () => {
        changeView("former");
    });

    // Render staff table

    function renderStaff() {

        const filtered = getFilteredStaff();

        const totalPages = Math.max(
            1,
            Math.ceil(filtered.length / rowsPerPage)
        );

        currentPage = Math.min(
            currentPage,
            totalPages
        );

        const start =
            (currentPage - 1) * rowsPerPage;

        const pageStaff = filtered.slice(
            start,
            start + rowsPerPage
        );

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

            pageStaff.forEach(member => {

                const row = document.createElement("tr");

                const statusClass = member.archived
                    ? "former"
                    : member.status.toLowerCase();

                const actions = member.archived
                    ? `
                        <button
                            type="button"
                            class="table-action restore-action"
                            data-action="restore"
                            data-staff-id="${escapeHTML(member.id)}">
                            Restore
                        </button>
                    `
                    : `
                        <button
                            type="button"
                            class="table-action"
                            data-action="edit"
                            data-staff-id="${escapeHTML(member.id)}">
                            Edit · Assign
                        </button>

                        <button
                            type="button"
                            class="table-action"
                            data-action="reset-password"
                            data-staff-id="${escapeHTML(member.id)}">
                            Reset password
                        </button>

                        <button
                            type="button"
                            class="table-action remove-action"
                            data-action="archive"
                            data-staff-id="${escapeHTML(member.id)}">
                            Remove
                        </button>
                    `;

                const archiveDetails = member.archived
                    ? `
                        <span class="archive-details">
                            Removed:
                            ${escapeHTML(formatDate(member.archivedAt))}
                        </span>

                        <span class="archive-details">
                            Reason:
                            ${escapeHTML(member.archiveReason || "Not specified")}
                        </span>
                    `
                    : "";

                row.innerHTML = `
                    <td>
                        <span class="staff-name">
                            ${escapeHTML(member.name)}
                        </span>

                        <span class="staff-id">
                            ${escapeHTML(member.staffId)}
                        </span>
                    </td>

                    <td>
                        ${escapeHTML(member.role)}
                    </td>

                    <td>
                        ${escapeHTML(member.department)}
                    </td>

                    <td>
                        <span class="contact-email">
                            ${escapeHTML(member.email)}
                        </span>

                        <span class="contact-phone">
                            ${escapeHTML(member.phone)}
                        </span>
                    </td>

                    <td>
                        <span class="status ${statusClass}">
                            ${escapeHTML(member.status)}
                        </span>

                        ${archiveDetails}
                    </td>

                    <td>
                        <div class="staff-actions">
                            ${actions}
                        </div>
                    </td>
                `;

                tableBody.appendChild(row);
            });
        }

        const first =
            filtered.length === 0 ? 0 : start + 1;

        const last = Math.min(
            start + rowsPerPage,
            filtered.length
        );

        tableInfo.textContent =
            `Showing ${first}–${last} of ${filtered.length} staff members`;

        renderPagination(totalPages);
    }

    // Format archive date

    function formatDate(value) {

        if (!value) return "—";

        const date = new Date(value);

        if (Number.isNaN(date.getTime())) {
            return String(value);
        }

        return date.toLocaleDateString("en-GB", {
            day: "2-digit",
            month: "short",
            year: "numeric"
        });
    }

    // Pagination

    function renderPagination(totalPages) {

        pagination.innerHTML = "";

        function createButton(
            label,
            page,
            active = false,
            disabled = false
        ) {

            const button =
                document.createElement("button");

            button.type = "button";

            button.className =
                "page-btn" + (active ? " active" : "");

            button.textContent = label;
            button.disabled = disabled;

            if (active) {
                button.setAttribute(
                    "aria-current",
                    "page"
                );
            }

            button.addEventListener("click", () => {
                currentPage = page;
                renderStaff();
            });

            pagination.appendChild(button);
        }

        createButton(
            "‹",
            currentPage - 1,
            false,
            currentPage === 1
        );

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

    // Filter events

    function resetAndRender() {

        currentPage = 1;

        renderStaff();
    }

    staffSearch.addEventListener(
        "input",
        resetAndRender
    );

    roleFilter.addEventListener(
        "change",
        resetAndRender
    );

    departmentFilter.addEventListener(
        "change",
        resetAndRender
    );

    statusFilter.addEventListener(
        "change",
        resetAndRender
    );

    // Remove staff member

    async function archiveStaff(member) {

        const confirmed = window.confirm(
            `Remove ${member.name} from current staff?\n\n` +
            "The account will be disabled and moved to Former Staff. " +
            "Database records will not be deleted."
        );

        if (!confirmed) return;

        const reason = window.prompt(
            "Enter the reason for removing this staff member:"
        );

        if (reason === null) return;

        if (!reason.trim()) {

            window.alert(
                "Please enter a reason."
            );

            return;
        }

        if (reason.trim().length > 1000) {

            window.alert(
                "The reason must not exceed 1000 characters."
            );

            return;
        }

        const response = await AdminAPI.request(
            `/api/admin/staff/${encodeURIComponent(member.id)}/archive`,
            {
                method: "PATCH",
                body: JSON.stringify({
                    reason: reason.trim()
                })
            }
        );

        window.alert(
            response.message ||
            "Staff member moved to Former Staff."
        );

        await loadStaff();
    }

    // Restore former staff

    async function restoreStaff(member) {

        const confirmed = window.confirm(
            `Restore ${member.name} to current staff?\n\n` +
            "The account will remain disabled until reviewed and activated."
        );

        if (!confirmed) return;

        const response = await AdminAPI.request(
            `/api/admin/staff/${encodeURIComponent(member.id)}/restore`,
            {
                method: "PATCH"
            }
        );

        window.alert(
            response.message ||
            "Staff member restored successfully."
        );

        await loadStaff();
    }

    // Handle staff actions

    tableBody.addEventListener(
        "click",
        async event => {

            const button =
                event.target.closest(".table-action");

            if (!button || button.disabled) return;

            const member = staffMembers.find(
                item => item.id === button.dataset.staffId
            );

            if (!member) return;

            const action = button.dataset.action;

            if (action === "edit") {

                window.location.href =
                    "edit_staff.html?id=" +
                    encodeURIComponent(member.id);

                return;
            }

            button.disabled = true;

            try {

                if (action === "archive") {

                    await archiveStaff(member);

                } else if (action === "restore") {

                    await restoreStaff(member);

                } else if (action === "reset-password") {

                    const response =
                        await AdminAPI.resetStaffPassword(
                            member.id
                        );

                    AdminAPI.showGeneratedCredential(
                        response
                    );
                }

            } catch (error) {

                window.alert(
                    error.message ||
                    "Unable to complete the staff action."
                );

            } finally {

                button.disabled = false;
            }
        }
    );

    // Navbar search

    function setupNavbarEvents() {

        const globalSearch = $("globalSearch");

        if (
            globalSearch &&
            !globalSearch.dataset.staffManagementReady
        ) {

            globalSearch.dataset.staffManagementReady =
                "true";

            globalSearch.addEventListener(
                "keydown",
                event => {

                    if (event.key !== "Enter") return;

                    event.preventDefault();

                    staffSearch.value =
                        globalSearch.value;

                    resetAndRender();

                    table.scrollIntoView({
                        behavior: "smooth",
                        block: "start"
                    });
                }
            );
        }
    }

    document.addEventListener(
        "adminComponentsReady",
        setupNavbarEvents
    );

    setupNavbarEvents();

    document.addEventListener(
        "keydown",
        event => {

            if (
                (event.ctrlKey || event.metaKey) &&
                event.key.toLowerCase() === "k"
            ) {

                event.preventDefault();

                const globalSearch = $("globalSearch");

                const target =
                    globalSearch &&
                    globalSearch.offsetParent !== null
                        ? globalSearch
                        : staffSearch;

                target.focus();
            }
        }
    );

    // Convert API records

    function normalizeStaff(record, archivedIds) {

        const id = String(record.id);

        const archived =
            record.archived === true ||
            archivedIds.has(id);

        return {

            id,

            staffId:
                record.staffId ||
                record.employeeId ||
                "",

            name: record.fullName || "",

            email: record.email || "",

            phone: record.phone || "",

            role:
                roleLabels[record.role] ||
                record.role ||
                "",

            department:
                record.department || "",

            archived,

            archivedAt:
                record.archivedAt || null,

            archiveReason:
                record.archiveReason || "",

            status: archived
                ? "Former Staff"
                : !record.active
                    ? "Inactive"
                    : record.enabled === false
                        ? "Pending"
                        : "Active"
        };
    }

    // Update dashboard counts

    function updateCounts() {

        const current = staffMembers.filter(
            member => !member.archived
        );

        const former = staffMembers.filter(
            member => member.archived
        );

        $("totalStaffCount").textContent =
            String(current.length);

        $("activeStaffCount").textContent =
            String(
                current.filter(
                    member => member.status === "Active"
                ).length
            );

        $("inactiveStaffCount").textContent =
            String(
                current.filter(
                    member => member.status !== "Active"
                ).length
            );

        $("formerStaffCount").textContent =
            String(former.length);
    }

    // Load current and former staff

    async function loadStaff() {

        tableBody.innerHTML = `
            <tr>
                <td colspan="6" class="empty-row">
                    Loading staff accounts...
                </td>
            </tr>
        `;

        try {

            const [records, archivedRecords] =
                await Promise.all([

                    AdminAPI.getStaff(),

                    AdminAPI.request(
                        "/api/admin/staff/archived"
                    )
                ]);

            const archivedIds = new Set(
                archivedRecords.map(
                    record => String(record.id)
                )
            );

            const combined = new Map();

            records.forEach(record => {

                combined.set(
                    String(record.id),
                    record
                );
            });

            archivedRecords.forEach(record => {

                combined.set(
                    String(record.id),
                    record
                );
            });

            staffMembers = Array.from(
                combined.values()
            ).map(record =>
                normalizeStaff(record, archivedIds)
            );

            updateCounts();

            renderStaff();

        } catch (error) {

            staffMembers = [];

            updateCounts();

            tableBody.innerHTML = `
                <tr>
                    <td colspan="6" class="empty-row">
                        ${escapeHTML(
                            error.message ||
                            "Unable to load staff accounts."
                        )}
                    </td>
                </tr>
            `;

            tableInfo.textContent =
                "Staff records unavailable";

            pagination.innerHTML = "";
        }
    }

    loadStaff();
});