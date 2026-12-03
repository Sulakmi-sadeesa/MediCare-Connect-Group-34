const apiBaseUrl = window.MEDICARE_API_BASE_URL || "http://localhost:8080";

function goBack() {
    window.history.length > 1
        ? window.history.back()
        : window.location.assign("dashboard.html");
}

function viewProfile(doctorId) {
    sessionStorage.setItem("selectedDoctor", String(doctorId));
    window.location.assign(`doctor_details.html?doctor=${encodeURIComponent(doctorId)}`);
}

function bookAppointment(doctorId) {
    sessionStorage.setItem("selectedDoctor", String(doctorId));
    window.location.assign(`appointments.html?doctor=${encodeURIComponent(doctorId)}`);
}

function createDoctorCard(doctor) {
    const card = document.createElement("article");
    card.className = "doctor-card";

    const info = document.createElement("div");
    info.className = "doctor-info";

    const avatar = document.createElement("div");
    avatar.className = "doctor-image";
    avatar.setAttribute("aria-hidden", "true");
    avatar.textContent = String(doctor.name || "D")
        .split(/\s+/)
        .slice(0, 2)
        .map(part => part.charAt(0))
        .join("")
        .toUpperCase();
    avatar.style.cssText = "display:flex;align-items:center;justify-content:center;background:#eaf3fc;color:#2864ef;font-size:28px;font-weight:700;";

    const details = document.createElement("div");
    details.className = "doctor-details";

    const name = document.createElement("h2");
    name.textContent = doctor.name || "Doctor";
    const specialty = document.createElement("p");
    specialty.className = "specialty";
    specialty.textContent = doctor.specialty || "Specialty not listed";
    const department = document.createElement("p");
    department.className = "meta";
    department.textContent = doctor.department || "Department not listed";
    const room = document.createElement("p");
    room.className = "meta";
    room.textContent = doctor.room
        ? (/^room\b/i.test(doctor.room) ? doctor.room : `Room ${doctor.room}`)
        : "Room not listed";

    details.append(name, specialty, department, room);
    info.append(avatar, details);

    const actions = document.createElement("div");
    actions.className = "doctor-actions";
    const profileButton = document.createElement("button");
    profileButton.type = "button";
    profileButton.className = "profile-btn";
    profileButton.textContent = "View Profile";
    profileButton.addEventListener("click", () => viewProfile(doctor.id));

    const bookingButton = document.createElement("button");
    bookingButton.type = "button";
    bookingButton.className = "book-btn";
    bookingButton.textContent = "Book Appointment";
    bookingButton.addEventListener("click", () => bookAppointment(doctor.id));

    actions.append(profileButton, bookingButton);
    card.append(info, actions);
    return card;
}

async function loadDoctors() {
    const grid = document.getElementById("doctorsGrid");
    grid.textContent = "Loading doctors...";
    try {
        const response = await fetch(`${apiBaseUrl}/api/doctors`, {
            headers: { Accept: "application/json" },
            cache: "no-store"
        });
        const text = await response.text();
        const doctors = text ? JSON.parse(text) : [];
        if (!response.ok) {
            throw new Error(doctors.message || doctors.error || `Request failed (${response.status}).`);
        }
        if (!Array.isArray(doctors)) {
            throw new Error("The doctor list response has an unexpected format.");
        }
        grid.replaceChildren();
        if (!doctors.length) {
            grid.textContent = "No active doctors are available.";
            return;
        }
        doctors.forEach(doctor => grid.appendChild(createDoctorCard(doctor)));
    } catch (error) {
        console.error("Could not load doctors:", error);
        grid.textContent = error.message || "Unable to load doctors from the clinic.";
    }
}

const doctorsSidebar = document.getElementById("sidebar-container");

function highlightDoctorsLink() {
    if (!doctorsSidebar) return false;
    const link = doctorsSidebar.querySelector(
        '.sidebar-menu a[href="doctors_after_login.html"]'
    );
    if (!link) return false;
    doctorsSidebar.querySelectorAll(".sidebar-menu a").forEach(sidebarLink => {
        sidebarLink.classList.toggle("active", sidebarLink === link);
    });
    return true;
}

if (doctorsSidebar && !highlightDoctorsLink()) {
    const observer = new MutationObserver(() => {
        if (highlightDoctorsLink()) observer.disconnect();
    });
    observer.observe(doctorsSidebar, { childList: true, subtree: true });
}

loadDoctors();
