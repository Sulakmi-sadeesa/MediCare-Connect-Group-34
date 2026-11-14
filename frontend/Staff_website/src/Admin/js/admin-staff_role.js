
"use strict";

document.addEventListener("DOMContentLoaded", () => {

  // Demo data. Replace with Spring Boot API data later.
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

  const $ = id => document.getElementById(id);

  const staffSelect = $("staffMember");
  const roleSelect = $("role");
  const primarySelect = $("primaryDepartment");
  const additionalSelect = $("additionalDepartment");
  const effectiveDate = $("effectiveDate");
  const reasonInput = $("reason");

  const currentAssignment = $("currentAssignment");
  const permissionSubtitle = $("permissionSubtitle");
  const permissionList = $("permissionList");
  const assignmentPreview = $("assignmentPreview");
  const formMessage = $("formMessage");

  const searchInput = $("assignmentSearch");
  const roleFilter = $("roleFilter");
  const departmentFilter = $("departmentFilter");
  const tableBody = $("assignmentsTable");
  const tableInfo = $("tableInfo");

  const assignmentForm = $("assignmentForm");
  const prevPage = $("prevPage");
  const nextPage = $("nextPage");

  let currentPage = 1;
  const pageSize = 4;

  function formatDate(value) {
    if (!value) return "";

    const [year, month, day] = value.split("-");

    const date = new Date(
      Number(year),
      Number(month) - 1,
      Number(day)
    );

    return date.toLocaleDateString("en-GB", {
      day: "2-digit",
      month: "short",
      year: "numeric"
    });
  }

  function loadStaff() {
    const staff = assignments.find(
      item => item.id === staffSelect.value
    );

    if (!staff) {
      currentAssignment.textContent = "No staff member selected.";
      assignmentPreview.textContent =
        "Select a staff member to preview an assignment.";
      return;
    }

    roleSelect.value = staff.role;
    primarySelect.value = staff.department;
    additionalSelect.value = staff.additional;

    currentAssignment.textContent =
      staff.role + " • " + staff.department +
      " • Effective " + formatDate(staff.date);

    updatePreview();
  }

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

    const rules =
      permissionRules[role] || [false, false, false, false];

    permissionSubtitle.textContent =
      role + " • " + primarySelect.value +
      (additionalSelect.value
        ? " + " + additionalSelect.value
        : "");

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
      state.className =
        "permission-state" + (allowed ? "" : " denied");

      state.textContent = allowed ? "Allowed" : "No access";

      item.append(title, description, state);
      permissionList.appendChild(item);
    });
  }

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
        " to " + roleSelect.value +
        ". Review permissions before saving.";
    } else if (primary !== staff.department) {
      assignmentPreview.textContent =
        "Preview: Changes primary department to " + primary +
        (additional
          ? " with additional " + additional + " access."
          : ".");
    } else if (additional !== staff.additional) {
      assignmentPreview.textContent = additional
        ? "Preview: Adds " + additional +
          " access. Current " + primary + " access is retained."
        : "Preview: Removes additional department access.";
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

  function showMessage(message, type) {
    formMessage.textContent = message;
    formMessage.className = "form-message show " + type;
  }

  assignmentForm.addEventListener("submit", event => {
    event.preventDefault();

    if (!assignmentForm.reportValidity()) return;

    if (
      primarySelect.value === additionalSelect.value &&
      additionalSelect.value !== ""
    ) {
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
      showMessage(
        "Please select a valid staff member.",
        "error"
      );
      return;
    }

    if (
      !roleSelect.value ||
      !primarySelect.value ||
      !effectiveDate.value ||
      !reasonInput.value.trim()
    ) {
      showMessage(
        "Please complete all required assignment fields.",
        "error"
      );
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

    // Frontend demo only. Backend must enforce permissions and audit logging.
    staff.role = payload.role;
    staff.department = payload.primaryDepartment;
    staff.additional = payload.additionalDepartment || "";
    staff.date = payload.effectiveDate;

    currentAssignment.textContent =
      staff.role + " • " + staff.department +
      " • Effective " + formatDate(staff.date);

    updatePreview();
    renderTable();

    showMessage(
      "Assignment updated in this demo. Connect the backend to save permanently.",
      "success"
    );
  });

  function getFilteredAssignments() {
    const query = searchInput.value.toLowerCase().trim();
    const role = roleFilter.value;
    const department = departmentFilter.value;

    return assignments.filter(staff => {
      const searchable = (
        staff.name + " " +
        staff.id + " " +
        staff.role + " " +
        staff.department + " " +
        staff.additional
      ).toLowerCase();

      const matchesSearch = searchable.includes(query);
      const matchesRole = !role || staff.role === role;

      const matchesDepartment =
        !department ||
        staff.department === department ||
        staff.additional === department;

      return (
        matchesSearch &&
        matchesRole &&
        matchesDepartment
      );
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

    const totalPages = Math.max(
      1,
      Math.ceil(filtered.length / pageSize)
    );

    currentPage = Math.min(currentPage, totalPages);

    const start = (currentPage - 1) * pageSize;
    const visible = filtered.slice(
      start,
      start + pageSize
    );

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
        (staff.additional
          ? " + " + staff.additional
          : "")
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

        assignmentForm.scrollIntoView({
          behavior: "smooth"
        });
      });

      actionCell.appendChild(button);
      row.appendChild(actionCell);
      tableBody.appendChild(row);
    });

    tableInfo.textContent = filtered.length
      ? `Showing ${start + 1}–${Math.min(
          start + pageSize,
          filtered.length
        )} of ${filtered.length} sample assignments`
      : "Showing 0 assignments";

    document.querySelectorAll(".page-number").forEach(button => {
      const page = Number(button.dataset.page);

      button.classList.toggle(
        "active",
        page === currentPage
      );

      button.hidden = page > totalPages;
      button.disabled = page > totalPages;

      if (page === currentPage) {
        button.setAttribute("aria-current", "page");
      } else {
        button.removeAttribute("aria-current");
      }
    });

    prevPage.disabled = currentPage === 1;
    nextPage.disabled = currentPage === totalPages;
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

  prevPage.addEventListener("click", () => {
    if (currentPage > 1) {
      currentPage--;
      renderTable();
    }
  });

  nextPage.addEventListener("click", () => {
    const totalPages = Math.ceil(
      getFilteredAssignments().length / pageSize
    );

    if (currentPage < totalPages) {
      currentPage++;
      renderTable();
    }
  });

  $("exportButton").addEventListener("click", () => {
    const headers = [
      "Staff ID",
      "Staff Name",
      "Role",
      "Primary Department",
      "Additional Department",
      "Effective Date",
      "Assigned By"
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

    function escapeCsv(value) {
      let text = String(value ?? "");

      if (/^\s*[=+\-@\t\r]/.test(text)) {
        text = "'" + text;
      }

      return '"' + text.replace(/"/g, '""') + '"';
    }

    const csv = [headers, ...rows]
      .map(row => row.map(escapeCsv).join(","))
      .join("\r\n");

    const blob = new Blob(
      ["\uFEFF" + csv],
      { type: "text/csv;charset=utf-8" }
    );

    const url = URL.createObjectURL(blob);
    const link = document.createElement("a");

    link.href = url;
    link.download = "staff_role_assignments.csv";

    document.body.appendChild(link);
    link.click();
    link.remove();

    setTimeout(() => URL.revokeObjectURL(url), 1000);
  });

  function setupNavbarEvents() {
    const globalSearch = $("globalSearch");

    if (globalSearch && !globalSearch.dataset.staffRolesReady) {
      globalSearch.dataset.staffRolesReady = "true";

      globalSearch.addEventListener("keydown", event => {
        if (event.key !== "Enter") return;

        event.preventDefault();

        searchInput.value = globalSearch.value;
        currentPage = 1;
        renderTable();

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
          : searchInput;

      target.focus();
    }
  });

  loadStaff();
  renderTable();
});
