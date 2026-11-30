
"use strict";

const patient = null;

const appointments = [];

const reports = [];

const prescriptions = [];

function goTo(page) {
    window.location.href = page;
}

function setupNavbarEvents() {
    const accountBtn = document.getElementById("accountBtn");
    const accountDropdown = document.getElementById("accountDropdown");
    const globalSearch = document.getElementById("globalSearch");

    if (accountBtn && accountDropdown && !accountBtn.dataset.patientReady) {
        accountBtn.dataset.patientReady = "true";

        accountBtn.addEventListener("click", event => {
            event.stopPropagation();
            accountDropdown.classList.toggle("show");
        });

        document.addEventListener("click", event => {
            if (!accountBtn.contains(event.target) &&
                !accountDropdown.contains(event.target)) {
                accountDropdown.classList.remove("show");
            }
        });
    }

    if (globalSearch && !globalSearch.dataset.patientReady) {
        globalSearch.dataset.patientReady = "true";

        globalSearch.addEventListener("keydown", event => {
            if (event.key === "Enter") {
                const search = globalSearch.value.trim();

                if (search) {
                    event.preventDefault();
                    window.location.href =
                        "patients.html?search=" + encodeURIComponent(search);
                }
            }
        });
    }
}

document.addEventListener("adminComponentsReady", setupNavbarEvents);
setupNavbarEvents();

function renderPatientInfo() {
    if (!patient) {
        document.getElementById("patientName").textContent = "No patient selected";
        document.getElementById("patientIdentity").textContent = "Patient details will appear when a record is selected.";
        document.getElementById("patientContact").textContent = "";
        document.getElementById("patientAddress").textContent = "";
        if (editPatientBtn) editPatientBtn.disabled = true;
        return;
    }
    document.getElementById("patientName").textContent = patient.name;

    document.getElementById("patientIdentity").textContent =
        `${patient.gender} • ${patient.age} years • Date of birth: ${patient.dob}`;

    document.getElementById("patientContact").textContent =
        `Phone: ${patient.phone} • ${patient.email}`;

    document.getElementById("patientAddress").textContent =
        `Address: ${patient.address}`;
}

const tabs = document.querySelectorAll(".tab");
const tabContents = document.querySelectorAll(".tab-content");

function switchTab(tabName) {
    tabs.forEach(tab => {
        const isActive = tab.dataset.tab === tabName;
        tab.classList.toggle("active", isActive);
        tab.setAttribute("aria-selected", String(isActive));
    });

    tabContents.forEach(content => {
        content.classList.toggle("active", content.id === tabName);
    });
}

tabs.forEach(tab => {
    tab.addEventListener("click", function() {
        switchTab(this.dataset.tab);
    });
});

function renderAppointments(tableId) {
    const tbody = document.getElementById(tableId);
    tbody.innerHTML = "";

    appointments.forEach(appointment => {
        const row = document.createElement("tr");

        const idCell = document.createElement("td");
        idCell.textContent = appointment.id;

        const doctorCell = document.createElement("td");
        doctorCell.textContent = appointment.doctor;

        const department = document.createElement("small");
        department.textContent = appointment.department;
        doctorCell.appendChild(department);

        const dateCell = document.createElement("td");
        dateCell.textContent = `${appointment.date} • ${appointment.time}`;

        const statusCell = document.createElement("td");
        const status = document.createElement("span");

        status.className = appointment.status === "Confirmed"
            ? "status-confirmed"
            : "status-completed";

        status.textContent = "● " + appointment.status;
        statusCell.appendChild(status);

        const actionCell = document.createElement("td");
        const action = document.createElement("button");

        action.className = "text-action";
        action.textContent = "View details";

        action.addEventListener("click", function() {
            alert(
                `Appointment: ${appointment.id}\n` +
                `Doctor: ${appointment.doctor}\n` +
                `Department: ${appointment.department}\n` +
                `Date: ${appointment.date}\n` +
                `Time: ${appointment.time}\n` +
                `Status: ${appointment.status}`
            );
        });

        actionCell.appendChild(action);
        row.append(idCell, doctorCell, dateCell, statusCell, actionCell);
        tbody.appendChild(row);
    });
}

function renderReports(containerId, limit = reports.length) {
    const container = document.getElementById(containerId);
    container.innerHTML = "";

    reports.slice(0, limit).forEach(report => {
        const item = document.createElement("div");
        item.className = "record-item";

        const title = document.createElement("strong");
        title.textContent = report.title;

        const description = document.createElement("p");
        description.textContent =
            `${report.date} • Ordered by ${report.doctor}`;

        const viewButton = document.createElement("button");
        viewButton.textContent = "View PDF";

        viewButton.addEventListener("click", function() {
            alert(
                `Report: ${report.title}\n` +
                `Date: ${report.date}\n` +
                `Doctor: ${report.doctor}\n\n` +
                "Demo only: No PDF file is connected yet."
            );
        });

        const status = document.createElement("span");
        status.textContent = " • ● " + report.status;

        item.append(title, description, viewButton, status);
        container.appendChild(item);
    });
}

function renderPrescriptions(containerId) {
    const container = document.getElementById(containerId);
    container.innerHTML = "";

    prescriptions.forEach(prescription => {
        const item = document.createElement("div");
        item.className = "record-item";

        const title = document.createElement("strong");
        title.textContent = prescription.id;

        const description = document.createElement("p");
        description.textContent =
            `${prescription.date} • ${prescription.doctor} • ` +
            `${prescription.medicines} medicine(s)`;

        const viewButton = document.createElement("button");
        viewButton.textContent = "View";

        viewButton.addEventListener("click", function() {
            alert(
                `Prescription: ${prescription.id}\n` +
                `Doctor: ${prescription.doctor}\n` +
                `Medicines: ${prescription.medicines}\n` +
                `Status: ${prescription.status}`
            );
        });

        const status = document.createElement("span");
        status.textContent = " • ● " + prescription.status;

        item.append(title, description, viewButton, status);
        container.appendChild(item);
    });
}

const editModal = document.getElementById("editModal");
const editPatientBtn = document.getElementById("editPatientBtn");
const editPatientForm = document.getElementById("editPatientForm");

function openEditModal() {
    if (!patient) return;
    document.getElementById("editName").value = patient.name;
    document.getElementById("editPhone").value = patient.phone;
    document.getElementById("editEmail").value = patient.email;
    document.getElementById("editAddress").value = patient.address;
    editModal.classList.add("show");
}

function closeEditModal() {
    editModal.classList.remove("show");
}

editPatientBtn.addEventListener("click", openEditModal);

document.getElementById("closeEditModal")
    .addEventListener("click", closeEditModal);

document.getElementById("cancelEdit")
    .addEventListener("click", closeEditModal);

editModal.addEventListener("click", function(event) {
    if (event.target === editModal) closeEditModal();
});

editPatientForm.addEventListener("submit", function(event) {
    event.preventDefault();

    patient.name = document.getElementById("editName").value.trim();
    patient.phone = document.getElementById("editPhone").value.trim();
    patient.email = document.getElementById("editEmail").value.trim();
    patient.address = document.getElementById("editAddress").value.trim();

    renderPatientInfo();
    closeEditModal();

    alert("Patient details updated in this demo session.");
});

document.addEventListener("keydown", function(event) {
    if ((event.ctrlKey || event.metaKey) &&
        event.key.toLowerCase() === "k") {

        event.preventDefault();

        const globalSearch = document.getElementById("globalSearch");

        if (globalSearch && globalSearch.offsetParent !== null) {
            globalSearch.focus();
        }
    }

    if (event.key === "Escape") {
        closeEditModal();

        const accountDropdown = document.getElementById("accountDropdown");
        if (accountDropdown) {
            accountDropdown.classList.remove("show");
        }
    }
});

renderPatientInfo();
renderAppointments("appointmentTable");
renderAppointments("allAppointments");
renderReports("overviewReports", 2);
renderReports("allReports");
renderPrescriptions("overviewPrescriptions");
renderPrescriptions("allPrescriptions");
