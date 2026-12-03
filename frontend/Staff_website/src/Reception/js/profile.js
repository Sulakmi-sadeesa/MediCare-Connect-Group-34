
// ==========================================
// MEDICARE CONNECT - PATIENT PROFILE
// Frontend demo
// ==========================================

const patientProfiles = {};

// ==========================================
// GET SELECTED PATIENT
// ==========================================

const params = new URLSearchParams(window.location.search);

const patientId = params.get("id");

const patient = patientProfiles[patientId];

function formatDate(dateString) {
    const [year, month, day] = dateString.split("-").map(Number);

    return new Date(year, month - 1, day).toLocaleDateString(
        "en-GB",
        {
            day: "2-digit",
            month: "short",
            year: "numeric"
        }
    );
}

function calculateAge(dateString) {
    const today = new Date();
    const dob = new Date(dateString + "T12:00:00");

    let age = today.getFullYear() - dob.getFullYear();

    const monthDifference = today.getMonth() - dob.getMonth();

    if (
        monthDifference < 0 ||
        (monthDifference === 0 &&
         today.getDate() < dob.getDate())
    ) {
        age--;
    }

    return age;
}

function getInitials(name) {
    return name
        .trim()
        .split(/\s+/)
        .slice(0, 2)
        .map(part => part[0].toUpperCase())
        .join("");
}

// ==========================================
// DISPLAY PATIENT
// ==========================================

function loadPatientProfile() {
    if (!patient) {
        showToast("Patient not found. Return to Patient Search.");

        document.getElementById("patientName").textContent =
            "Patient not found";

        document.getElementById("checkInButton").disabled = true;
        document.getElementById("bookAppointmentButton")
            .style.pointerEvents = "none";

        return;
    }

    const age = calculateAge(patient.dob);

    document.getElementById("patientName").textContent =
        patient.name;

    document.querySelector(".patient-avatar").textContent =
        getInitials(patient.name);

    document.getElementById("patientMeta").textContent =
        `${patient.id} • ${patient.gender}, ${age} years • ${patient.phone}`;

    document.getElementById("patientPersonal").textContent =
        `${patient.gender} • ${age} years • DOB: ${formatDate(patient.dob)}`;

    document.getElementById("patientContact").textContent =
        `${patient.phone} • ${patient.email}`;

    document.getElementById("patientAddress").textContent =
        patient.address;

    document.getElementById("qrPatientId").textContent =
        patient.id;

    const statusElement =
        document.getElementById("patientStatus");

    statusElement.textContent = "● " + patient.status;

    statusElement.classList.toggle(
        "inactive",
        patient.status === "Inactive"
    );

    document.getElementById("bookAppointmentButton").href =
        "book_appointment.html?patientId=" +
        encodeURIComponent(patient.id);

    document.getElementById("historyButton").href =
        "patient_history.html?patientId=" +
        encodeURIComponent(patient.id);

    updateCheckInButton();
}

// ==========================================
// CHECK-IN
// ==========================================

function updateCheckInButton() {
    if (!patient) return;

    const button = document.getElementById("checkInButton");

    if (patient.status !== "Active") {
        button.disabled = true;
        button.textContent = "Inactive patient";
        button.style.opacity = ".5";
        return;
    }

    if (patient.checkedIn) {
        button.disabled = true;
        button.textContent = "✓ Already checked in";
        button.style.opacity = ".7";
    } else {
        button.disabled = false;
        button.textContent = "✓ Check in";
    }
}

document.getElementById("checkInButton")
    .addEventListener("click", () => {
        if (!patient || patient.checkedIn) return;

        const confirmed = confirm(
            `Confirm identity and check in ${patient.name}?\n\n` +
            `Patient ID: ${patient.id}\n` +
            `DOB: ${formatDate(patient.dob)}\n\n` +
            "This action is a frontend demonstration only."
        );

        if (!confirmed) return;

        patient.checkedIn = true;

        updateCheckInButton();

        showToast(
            patient.name + " checked in successfully (demo only)."
        );
    });

// ==========================================
// TABS
// ==========================================

const tabs = document.querySelectorAll(".tab");

tabs.forEach(tab => {
    tab.addEventListener("click", () => {
        const selectedTab = tab.dataset.tab;

        if (selectedTab === "history") {
            window.location.href =
                "patient_history.html?patientId=" +
                encodeURIComponent(patientId);
            return;
        }

        if (selectedTab === "appointments") {
            window.location.href =
                "appointment_management.html?patientId=" +
                encodeURIComponent(patientId);
            return;
        }

        if (selectedTab === "payments") {
            window.location.href =
                "patient_payments.html?patientId=" +
                encodeURIComponent(patientId);
            return;
        }

        tabs.forEach(item => item.classList.remove("active"));
        tab.classList.add("active");
    });
});

// ==========================================
// SIDEBAR TOGGLE
// ==========================================

const menuToggle = document.getElementById("menuToggle");

menuToggle.addEventListener("click", () => {
    if (window.matchMedia("(max-width: 1050px)").matches) {
        return;
    }

    document.body.classList.toggle("sidebar-collapsed");
});

// ==========================================
// NOTIFICATIONS
// ==========================================

document.getElementById("notificationButton")
    .addEventListener("click", () => {
        showToast("No new notifications in this demo.");
    });

// ==========================================
// TOAST MESSAGE
// ==========================================

function showToast(message) {
    const toast = document.getElementById("toast");

    toast.textContent = message;
    toast.classList.add("show");

    clearTimeout(showToast.timer);

    showToast.timer = setTimeout(() => {
        toast.classList.remove("show");
    }, 3500);
}

// ==========================================
// INITIALIZE
// ==========================================

loadPatientProfile();
