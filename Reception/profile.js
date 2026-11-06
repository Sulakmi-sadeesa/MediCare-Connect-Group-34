
// ==========================================
// MEDICARE CONNECT - PATIENT PROFILE
// Frontend demo
// ==========================================

// Sample data. Replace with Spring Boot API data.

const patientProfiles = {
    "MH-PT-0001": {
        id: "MH-PT-0001",
        name: "Sahan Fernando",
        gender: "Male",
        dob: "1994-05-14",
        phone: "+94 77 234 5601",
        email: "sahan.f@example.com",
        address: "24, Galle Road, Wadduwa, Sri Lanka",
        status: "Active",
        checkedIn: false
    },
    "MH-PT-0002": {
        id: "MH-PT-0002",
        name: "Dilini Perera",
        gender: "Female",
        dob: "1996-02-11",
        phone: "+94 71 234 5602",
        email: "dilini.p@example.com",
        address: "Wadduwa, Sri Lanka",
        status: "Active",
        checkedIn: true
    },
    "MH-PT-0003": {
        id: "MH-PT-0003",
        name: "Nuwan Silva",
        gender: "Male",
        dob: "1989-03-03",
        phone: "+94 76 234 5603",
        email: "nuwan.s@example.com",
        address: "Wadduwa, Sri Lanka",
        status: "Active",
        checkedIn: true
    },
    "MH-PT-0004": {
        id: "MH-PT-0004",
        name: "Amali Jayasinghe",
        gender: "Female",
        dob: "1992-06-19",
        phone: "+94 77 234 5604",
        email: "amali.j@example.com",
        address: "Wadduwa, Sri Lanka",
        status: "Active",
        checkedIn: false
    },
    "MH-PT-0005": {
        id: "MH-PT-0005",
        name: "Ravindu De Silva",
        gender: "Male",
        dob: "1985-01-08",
        phone: "+94 70 234 5605",
        email: "ravindu.d@example.com",
        address: "Wadduwa, Sri Lanka",
        status: "Inactive",
        checkedIn: false
    },
    "MH-PT-0006": {
        id: "MH-PT-0006",
        name: "Kumari Wijesinghe",
        gender: "Female",
        dob: "1968-10-16",
        phone: "+94 71 234 5606",
        email: "kumari.w@example.com",
        address: "Wadduwa, Sri Lanka",
        status: "Active",
        checkedIn: false
    }
};

// ==========================================
// GET SELECTED PATIENT
// ==========================================

const params = new URLSearchParams(window.location.search);

const patientId = params.get("id") || "MH-PT-0001";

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
    // Screenshot uses 08 December 2026 as its demo date.
    const today = new Date(2026, 11, 8);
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

document.getElementById("menuToggle")
    .addEventListener("click", () => {
        if (window.innerWidth <= 900) {
            document.body.classList.toggle("sidebar-open");
        } else {
            document.body.classList.toggle("sidebar-collapsed");
        }
    });

document.getElementById("sidebarOverlay")
    .addEventListener("click", () => {
        document.body.classList.remove("sidebar-open");
    });

window.addEventListener("resize", () => {
    if (window.innerWidth > 900) {
        document.body.classList.remove("sidebar-open");
    }
});

// ==========================================
// GLOBAL SEARCH
// ==========================================

const globalSearch = document.getElementById("globalSearch");

globalSearch.addEventListener("keydown", event => {
    if (event.key === "Enter") {
        const query = globalSearch.value.trim();

        window.location.href =
            "patient_search.html?q=" +
            encodeURIComponent(query);
    }
});

document.addEventListener("keydown", event => {
    if (
        (event.ctrlKey || event.metaKey) &&
        event.key.toLowerCase() === "k"
    ) {
        event.preventDefault();
        globalSearch.focus();
    }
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
