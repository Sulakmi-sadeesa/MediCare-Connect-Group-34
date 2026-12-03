const apiBaseUrl = window.MEDICARE_API_BASE_URL || "http://localhost:8080";
const doctorId = new URLSearchParams(window.location.search).get("doctor") ||
    sessionStorage.getItem("selectedDoctor");
let currentDoctor = null;

function setText(id, value) {
    const element = document.getElementById(id);
    if (element) element.textContent = value || "—";
}

function showProfileMessage(message) {
    const shell = document.querySelector(".profile-shell");
    if (!shell) return;
    const paragraph = document.createElement("p");
    paragraph.className = "empty-message";
    paragraph.textContent = message;
    shell.replaceChildren(paragraph);
}

function displayDoctor(doctor) {
    currentDoctor = doctor;
    setText("doctorName", doctor.name);
    setText("doctorSpecialty", doctor.specialty);
    setText("doctorTag", doctor.specialty);
    setText("doctorCategory", doctor.department);
    setText("doctorExperience", "Not listed");
    setText(
        "doctorLocation",
        doctor.room
            ? (/^room\b/i.test(doctor.room) ? doctor.room : `Room ${doctor.room}`)
            : doctor.department
    );
    setText("doctorPatients", "Not listed");
    setText("doctorShortBio", "Profile details are limited to the clinic directory information.");

    const avatar = document.getElementById("doctorImage");
    if (avatar) {
        avatar.textContent = String(doctor.name || "D")
            .split(/\s+/)
            .slice(0, 2)
            .map(part => part.charAt(0))
            .join("")
            .toUpperCase();
        avatar.style.cssText = "display:flex;align-items:center;justify-content:center;background:#eaf3fc;color:#2864ef;font-size:48px;font-weight:700;";
    }

    document.querySelector(".verified-badge").hidden = true;
    document.querySelector(".rating-row").hidden = true;

    const about = document.getElementById("doctorAbout");
    about.textContent = "For additional information, please contact the clinic.";

    const qualifications = document.getElementById("doctorQualifications");
    qualifications.textContent = "Qualification details are not listed in the clinic directory.";

    const schedule = document.getElementById("doctorSchedule");
    schedule.replaceChildren();
    const scheduleRow = document.createElement("div");
    scheduleRow.className = "schedule-row";
    const days = document.createElement("span");
    days.className = "schedule-day";
    days.textContent = doctor.availableDays || "Days not listed";
    const hours = document.createElement("p");
    hours.className = "schedule-time";
    hours.textContent = doctor.schedule || "Hours not listed";
    scheduleRow.append(days, hours);
    schedule.appendChild(scheduleRow);

    const badge = document.getElementById("availabilityBadge");
    badge.textContent = doctor.schedule ? "Schedule Listed" : "Schedule Unconfirmed";
    document.title = `${doctor.name} - Medicare Connect`;
}

function goBack() {
    window.location.assign("doctors_after_login.html");
}

function bookAppointment() {
    if (!currentDoctor) return;
    sessionStorage.setItem("selectedDoctor", String(currentDoctor.id));
    window.location.assign(`appointments.html?doctor=${encodeURIComponent(currentDoctor.id)}`);
}

async function loadDoctor() {
    if (!doctorId) {
        showProfileMessage("Select a doctor from the doctor panel.");
        return;
    }
    try {
        const response = await fetch(
            `${apiBaseUrl}/api/doctors/${encodeURIComponent(doctorId)}`,
            { headers: { Accept: "application/json" }, cache: "no-store" }
        );
        const text = await response.text();
        const doctor = text ? JSON.parse(text) : {};
        if (!response.ok) {
            throw new Error(doctor.message || doctor.error || `Request failed (${response.status}).`);
        }
        displayDoctor(doctor);
    } catch (error) {
        console.error("Could not load doctor profile:", error);
        showProfileMessage(error.message || "Unable to load this doctor from the clinic.");
    }
}

loadDoctor();
