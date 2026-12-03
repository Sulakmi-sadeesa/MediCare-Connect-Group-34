"use strict";

document.addEventListener("DOMContentLoaded", () => {

  let staffMembers = [];

  const $ = id => document.getElementById(id);

  const tableBody = $("staffTableBody");
  const staffSearch = $("staffSearch");
  const roleFilter = $("roleFilter");
  const departmentFilter = $("departmentFilter");
  const statusFilter = $("statusFilter");
  const pagination = $("pagination");
  const tableInfo = $("tableInfo");

  const rowsPerPage = 6;
  let currentPage = 1;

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

      return (
        matchesSearch &&
        matchesRole &&
        matchesDepartment &&
        matchesStatus
      );
    });
  }

  function escapeHTML(value) {
    return String(value)
      .replace(/&/g, "&amp;")
      .replace(/</g, "&lt;")
      .replace(/>/g, "&gt;")
      .replace(/"/g, "&quot;")
      .replace(/'/g, "&#39;");
  }

  function renderStaff() {
    const filtered = getFilteredStaff();

    const totalPages = Math.max(
      1,
      Math.ceil(filtered.length / rowsPerPage)
    );

    currentPage = Math.min(currentPage, totalPages);

    const start = (currentPage - 1) * rowsPerPage;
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
      pageStaff.forEach(staff => {
        const statusClass = staff.status.toLowerCase();
        const row = document.createElement("tr");

        row.innerHTML = `
          <td>
            <span class="staff-name">
              ${escapeHTML(staff.name)}
            </span>
            <span class="staff-id">
              ${escapeHTML(staff.id)}
            </span>
          </td>

          <td>${escapeHTML(staff.role)}</td>

          <td>${escapeHTML(staff.department)}</td>

          <td>
            <span class="contact-email">
              ${escapeHTML(staff.email)}
            </span>
            <span class="contact-phone">
              ${escapeHTML(staff.phone)}
            </span>
          </td>

          <td>
            <span class="status ${statusClass}">
              ${escapeHTML(staff.status)}
            </span>
          </td>

          <td>
            <button
              type="button"
              class="table-action"
              data-action="edit"
              data-staff-id="${escapeHTML(staff.id)}"
            >
              Edit · Assign
            </button>
            <button
              type="button"
              class="table-action"
              data-action="reset-password"
              data-staff-id="${escapeHTML(staff.id)}"
            >
              Reset password
            </button>
          </td>
        `;

        tableBody.appendChild(row);
      });
    }

    const first = filtered.length === 0 ? 0 : start + 1;
    const last = Math.min(
      start + rowsPerPage,
      filtered.length
    );

    tableInfo.textContent =
      `Showing ${first}–${last} of ${filtered.length} staff members`;

    renderPagination(totalPages);
  }

  function renderPagination(totalPages) {
    pagination.innerHTML = "";

    function createButton(
      label,
      page,
      active = false,
      disabled = false
    ) {
      const button = document.createElement("button");

      button.type = "button";
      button.className =
        "page-btn" + (active ? " active" : "");

      button.textContent = label;
      button.disabled = disabled;

      if (active) {
        button.setAttribute("aria-current", "page");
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

  function resetAndRender() {
    currentPage = 1;
    renderStaff();
  }

  staffSearch.addEventListener("input", resetAndRender);
  roleFilter.addEventListener("change", resetAndRender);
  departmentFilter.addEventListener("change", resetAndRender);
  statusFilter.addEventListener("change", resetAndRender);

  tableBody.addEventListener("click", event => {
    const button = event.target.closest(".table-action");

    if (!button) return;

    const staffId = button.dataset.staffId;
    if (button.dataset.action === "reset-password") {
      button.disabled = true;
      AdminAPI.resetStaffPassword(staffId)
        .then(AdminAPI.showGeneratedCredential)
        .catch(error => {
          window.alert(error.message || "Unable to reset the password.");
        })
        .finally(() => {
          button.disabled = false;
        });
      return;
    }

    window.location.href =
      "edit_staff.html?id=" + encodeURIComponent(staffId);
  });

  function setupNavbarEvents() {
    const globalSearch = $("globalSearch");

    if (globalSearch && !globalSearch.dataset.staffManagementReady) {
      globalSearch.dataset.staffManagementReady = "true";

      globalSearch.addEventListener("keydown", event => {
        if (event.key !== "Enter") return;

        event.preventDefault();

        staffSearch.value = globalSearch.value;
        resetAndRender();

        tableBody.closest("table")?.scrollIntoView({
          behavior: "smooth",
          block: "start"
        });
      });
    }
  }

  document.addEventListener(
    "adminComponentsReady",
    setupNavbarEvents
  );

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
          : staffSearch;

      target.focus();
    }
  });

  async function loadStaff() {
    tableBody.innerHTML = `
      <tr><td colspan="6" class="empty-row">Loading staff accounts...</td></tr>
    `;

    try {
      const records = await AdminAPI.getStaff();
      const roleLabels = {
        ADMIN: "Administrator",
        DOCTOR: "Doctor",
        RECEPTIONIST: "Receptionist",
        PHARMACIST: "Pharmacist",
        LAB: "Lab Technician",
        XRAY: "X-Ray Technician",
        SCAN: "Scan Technician"
      };

      staffMembers = records.map(record => ({
        id: String(record.id),
        name: record.fullName || "",
        email: record.email || "",
        phone: record.phone || "",
        role: roleLabels[record.role] || record.role,
        department: record.department || "",
        status: record.enabled === false
          ? "Pending"
          : record.active ? "Active" : "Inactive"
      }));

      $("totalStaffCount").textContent = String(staffMembers.length);
      $("activeStaffCount").textContent =
        String(staffMembers.filter(member => member.status === "Active").length);
      $("inactiveStaffCount").textContent =
        String(staffMembers.filter(member => member.status !== "Active").length);

      renderStaff();
    } catch (error) {
      tableBody.innerHTML = `
        <tr>
          <td colspan="6" class="empty-row">
            ${escapeHTML(error.message || "Unable to load staff accounts.")}
          </td>
        </tr>
      `;
      tableInfo.textContent = "Staff records unavailable";
      pagination.innerHTML = "";
    }
  }

  loadStaff();
});
