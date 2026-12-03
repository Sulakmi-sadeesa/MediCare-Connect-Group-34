"use strict";

let doctors = [];

const doctorSearch = document.getElementById("doctorSearch");
const departmentFilter = document.getElementById("departmentFilter");
const statusFilter = document.getElementById("statusFilter");
const tableBody = document.getElementById("doctorTableBody");
const pagination = document.getElementById("pagination");
const paginationInfo = document.getElementById("paginationInfo");
const doctorModal = document.getElementById("doctorModal");
const doctorForm = document.getElementById("doctorForm");

let currentPage = 1;
const doctorsPerPage = 6;

function setupNavbarEvents() {
  const accountButton = document.getElementById("accountButton");
  const accountMenu = document.getElementById("accountMenu");
  const globalSearch = document.getElementById("globalSearch");

  if (accountButton && accountMenu && !accountButton.dataset.doctorReady) {
    accountButton.dataset.doctorReady = "true";
    accountMenu.hidden = true;
    accountButton.setAttribute("aria-expanded", "false");

    accountButton.addEventListener("click", () => {
      const shouldOpen = accountMenu.hidden;
      accountMenu.hidden = !shouldOpen;
      accountButton.setAttribute("aria-expanded", String(shouldOpen));
    });

    document.addEventListener("click", event => {
      if (!accountButton.contains(event.target) &&
          !accountMenu.contains(event.target)) {
        accountMenu.hidden = true;
        accountButton.setAttribute("aria-expanded", "false");
      }
    });
  }

  if (globalSearch && !globalSearch.dataset.doctorReady) {
    globalSearch.dataset.doctorReady = "true";

    globalSearch.addEventListener("keydown", event => {
      if (event.key !== "Enter") return;
      event.preventDefault();
      doctorSearch.value = globalSearch.value;
      currentPage = 1;
      renderDoctors();
      doctorSearch.focus();
    });
  }
}

document.addEventListener("adminComponentsReady", setupNavbarEvents);
setupNavbarEvents();

function closeAccountMenu() {
  const accountButton = document.getElementById("accountButton");
  const accountMenu = document.getElementById("accountMenu");
  if (!accountButton || !accountMenu) return;
  accountMenu.hidden = true;
  accountButton.setAttribute("aria-expanded", "false");
}

function getFilteredDoctors() {
  const search = doctorSearch.value.trim().toLowerCase();
  const department = departmentFilter.value;
  const status = statusFilter.value;

  return doctors.filter(doctor => {
    const matchesSearch =
      String(doctor.name).toLowerCase().includes(search) ||
      String(doctor.id).toLowerCase().includes(search) ||
      String(doctor.specialty).toLowerCase().includes(search);

    const matchesDepartment =
      department === "all" || doctor.department === department;

    const matchesStatus =
      status === "all" || doctor.status === status;

    return matchesSearch && matchesDepartment && matchesStatus;
  });
}

function escapeHTML(value) {
  return String(value).replace(/[&<>"']/g, char => ({
    "&": "&amp;",
    "<": "&lt;",
    ">": "&gt;",
    '"': "&quot;",
    "'": "&#39;"
  })[char]);
}

function renderDoctors() {
  const filteredDoctors = getFilteredDoctors();
  const totalPages = Math.max(1, Math.ceil(filteredDoctors.length / doctorsPerPage));

  currentPage = Math.min(currentPage, totalPages);

  const start = (currentPage - 1) * doctorsPerPage;
  const end = start + doctorsPerPage;
  const pageDoctors = filteredDoctors.slice(start, end);

  if (pageDoctors.length === 0) {
    tableBody.innerHTML = `
      <tr>
        <td colspan="6" style="text-align:center;padding:30px;">
          No doctors found.
        </td>
      </tr>
    `;
  } else {
    tableBody.innerHTML = pageDoctors.map(doctor => `
      <tr>
        <td>
          <strong>${escapeHTML(doctor.name)}</strong>
          <span class="cell-subtitle">${escapeHTML(doctor.id)}</span>
        </td>
        <td>${escapeHTML(doctor.specialty)}</td>
        <td>${escapeHTML(doctor.department)}</td>
        <td>
          ${escapeHTML(doctor.schedule)}
          <span class="cell-subtitle">${escapeHTML(doctor.room)}</span>
        </td>
        <td>
          <span class="status ${doctor.status.toLowerCase()}">
            ${escapeHTML(doctor.status)}
          </span>
        </td>
        <td>
          <button type="button" class="action-link"
            data-action="view" data-id="${escapeHTML(doctor.id)}">View</button>
          ·
          <button type="button" class="action-link"
            data-action="edit" data-id="${escapeHTML(doctor.id)}">Edit</button>
        </td>
      </tr>
    `).join("");
  }

  const shownStart = filteredDoctors.length ? start + 1 : 0;
  const shownEnd = Math.min(end, filteredDoctors.length);

  paginationInfo.textContent =
    `Showing ${shownStart}–${shownEnd} of ${filteredDoctors.length} doctors`;

  renderPagination(totalPages);
}

function renderPagination(totalPages) {
  pagination.innerHTML = "";

  const previous = document.createElement("button");
  previous.type = "button";
  previous.textContent = "‹";
  previous.disabled = currentPage === 1;
  previous.setAttribute("aria-label", "Previous page");
  previous.addEventListener("click", () => changePage(currentPage - 1));
  pagination.appendChild(previous);

  for (let page = 1; page <= totalPages; page++) {
    const button = document.createElement("button");
    button.type = "button";
    button.textContent = page;
    button.classList.toggle("active", page === currentPage);
    button.setAttribute("aria-label", `Page ${page}`);

    if (page === currentPage) {
      button.setAttribute("aria-current", "page");
    }

    button.addEventListener("click", () => changePage(page));
    pagination.appendChild(button);
  }

  const next = document.createElement("button");
  next.type = "button";
  next.textContent = "›";
  next.disabled = currentPage === totalPages;
  next.setAttribute("aria-label", "Next page");
  next.addEventListener("click", () => changePage(currentPage + 1));
  pagination.appendChild(next);
}

function changePage(page) {
  const totalPages = Math.max(
    1, Math.ceil(getFilteredDoctors().length / doctorsPerPage)
  );

  if (page < 1 || page > totalPages) return;
  currentPage = page;
  renderDoctors();
}

[doctorSearch, departmentFilter, statusFilter].forEach(element => {
  element.addEventListener("input", () => {
    currentPage = 1;
    renderDoctors();
  });

  element.addEventListener("change", () => {
    currentPage = 1;
    renderDoctors();
  });
});

function openModal() {
  doctorModal.hidden = false;
  document.body.style.overflow = "hidden";
  document.getElementById("doctorName").focus();
}

function closeModal() {
  doctorModal.hidden = true;
  document.body.style.overflow = "";
}

document.getElementById("addDoctorBtn").addEventListener("click", () => {
  doctorForm.reset();
  document.getElementById("editDoctorId").value = "";
  document.getElementById("modalTitle").textContent = "Add Doctor";
  document.getElementById("doctorAccountFields").hidden = false;
  document.getElementById("doctorEmail").required = true;
  openModal();
});

document.getElementById("closeModal").addEventListener("click", closeModal);
document.getElementById("cancelModal").addEventListener("click", closeModal);

doctorModal.addEventListener("click", event => {
  if (event.target === doctorModal) closeModal();
});

document.addEventListener("keydown", event => {
  if (event.key === "Escape") {
    if (!doctorModal.hidden) closeModal();
    closeAccountMenu();
  }
});

tableBody.addEventListener("click", event => {
  const button = event.target.closest("button[data-action]");
  if (!button) return;

  const doctor = doctors.find(item => item.id === button.dataset.id);
  if (!doctor) return;

  if (button.dataset.action === "view") {
    alert(
      `Doctor Details\n\n` +
      `Name: ${doctor.name}\n` +
      `ID: ${doctor.id}\n` +
      `Specialty: ${doctor.specialty}\n` +
      `Department: ${doctor.department}\n` +
      `Schedule: ${doctor.schedule}\n` +
      `Location: ${doctor.room}\n` +
      `Status: ${doctor.status}`
    );
    return;
  }

  if (button.dataset.action === "edit") {
    document.getElementById("modalTitle").textContent = "Edit Doctor";
    document.getElementById("editDoctorId").value = doctor.id;
    document.getElementById("doctorAccountFields").hidden = true;
    document.getElementById("doctorEmail").required = false;
    document.getElementById("doctorName").value = doctor.name;
    document.getElementById("doctorSpecialty").value = doctor.specialty;
    document.getElementById("doctorDepartment").value = doctor.department;
    document.getElementById("doctorSchedule").value = doctor.schedule;
    document.getElementById("doctorRoom").value = doctor.room;
    document.getElementById("doctorStatus").value = doctor.status;
    openModal();
  }
});

doctorForm.addEventListener("submit", async event => {
  event.preventDefault();

  const editId = document.getElementById("editDoctorId").value;

  const doctorData = {
    name: document.getElementById("doctorName").value.trim(),
    specialty: document.getElementById("doctorSpecialty").value.trim(),
    department: document.getElementById("doctorDepartment").value,
    schedule: document.getElementById("doctorSchedule").value.trim(),
    room: document.getElementById("doctorRoom").value.trim(),
    status: document.getElementById("doctorStatus").value
  };

  if (!doctorData.name || !doctorData.specialty ||
      !doctorData.schedule || !doctorData.room) {
    alert("Please complete all required fields.");
    return;
  }

  const saveButton = doctorForm.querySelector('button[type="submit"]');
  saveButton.disabled = true;

  try {
    const savedDoctor = editId
      ? await AdminAPI.updateDoctor(editId, {
          ...doctorData,
          availableDays: doctors.find(doctor => String(doctor.id) === editId)
            ?.availableDays || "Mon, Tue, Wed, Thu, Fri",
          consultationFee: doctors.find(doctor => String(doctor.id) === editId)
            ?.consultationFee || 2500,
          active: doctorData.status === "Active"
        })
      : await AdminAPI.createDoctor({
          ...doctorData,
          email: document.getElementById("doctorEmail").value.trim(),
          phone: document.getElementById("doctorPhone").value.trim(),
          availableDays: "Mon, Tue, Wed, Thu, Fri",
          consultationFee: 2500,
          active: doctorData.status === "Active"
        });

    const savedId = String(savedDoctor.id);
    doctors = doctors.filter(doctor => String(doctor.id) !== savedId);
    doctors.push({
      id: savedId,
      name: savedDoctor.name,
      specialty: savedDoctor.specialty || "",
      department: savedDoctor.department || "",
      schedule: savedDoctor.schedule || "",
      room: savedDoctor.room || "",
      availableDays: savedDoctor.availableDays || "",
      consultationFee: savedDoctor.consultationFee || 0,
      status: savedDoctor.active ? "Active" : "Inactive"
    });

    currentPage = 1;
    renderDoctors();
    closeModal();
    if (editId) {
      alert("Doctor updated and saved to the database.");
    } else {
      AdminAPI.showGeneratedCredential(savedDoctor);
    }
  } catch (error) {
    console.error("Unable to save doctor:", error);
    if (!error.redirectingToLogin) {
      alert(error.message || "Unable to save doctor to the database.");
    }
  } finally {
    saveButton.disabled = false;
  }
});

document.getElementById("exportBtn").addEventListener("click", () => {
  const filtered = getFilteredDoctors();

  const headers = [
    "Doctor ID", "Name", "Specialty", "Department",
    "Schedule", "Room", "Status"
  ];

  const rows = filtered.map(doctor => [
    doctor.id, doctor.name, doctor.specialty, doctor.department,
    doctor.schedule, doctor.room, doctor.status
  ]);

  const escapeCSV = value => {
    const safe = String(value).replace(/^[\s]*[=+\-@\t\r]/, "'$&");
    return `"${safe.replace(/"/g, '""')}"`;
  };

  const csv = [headers, ...rows]
    .map(row => row.map(escapeCSV).join(","))
    .join("\r\n");

  const blob = new Blob(["\uFEFF" + csv], {
    type: "text/csv;charset=utf-8;"
  });

  const url = URL.createObjectURL(blob);
  const link = document.createElement("a");

  link.href = url;
  link.download = "medicare_doctors.csv";

  document.body.appendChild(link);
  link.click();
  link.remove();

  setTimeout(() => URL.revokeObjectURL(url), 1000);
});

async function loadDoctors() {
  tableBody.innerHTML = `
    <tr>
      <td colspan="6" style="text-align:center;padding:30px;">
        Loading doctors...
      </td>
    </tr>
  `;

  try {
    const records = await AdminAPI.getDoctors();
    doctors = records.map(doctor => ({
      id: String(doctor.id),
      name: doctor.name || "",
      specialty: doctor.specialty || "",
      department: doctor.department || "",
      schedule: doctor.schedule || "",
      room: doctor.room || "",
      availableDays: doctor.availableDays || "",
      consultationFee: doctor.consultationFee || 0,
      status: doctor.active ? "Active" : "Inactive"
    }));
    renderDoctors();
  } catch (error) {
    console.error("Unable to load doctors:", error);
    tableBody.innerHTML = `
      <tr>
        <td colspan="6" style="text-align:center;padding:30px;">
          ${escapeHTML(error.message || "Unable to load doctor records.")}
        </td>
      </tr>
    `;
    paginationInfo.textContent = "Doctor records unavailable";
    pagination.innerHTML = "";
  }
}

loadDoctors();
