
// ============================================
// MEDICARE CONNECT - REGISTER NEW PATIENT
// Frontend demo - no backend persistence yet
// ============================================

// SIDEBAR

const menuToggle = document.getElementById("menuToggle");
const sidebarOverlay = document.getElementById("sidebarOverlay");

menuToggle.addEventListener("click", () => {
    if (window.innerWidth <= 900) {
        document.body.classList.toggle("sidebar-open");
    } else {
        document.body.classList.toggle("sidebar-collapsed");
    }
});

sidebarOverlay.addEventListener("click", () => {
    document.body.classList.remove("sidebar-open");
});

window.addEventListener("resize", () => {
    if (window.innerWidth > 900) {
        document.body.classList.remove("sidebar-open");
    }
});

// ============================================
// FORM ELEMENTS
// ============================================

const form = document.getElementById("registrationForm");

const fullName = document.getElementById("fullName");
const dob = document.getElementById("dob");
const ageInput = document.getElementById("age");
const gender = document.getElementById("gender");
const mobile = document.getElementById("mobile");
const address = document.getElementById("address");

const privacyConsent = document.getElementById("privacyConsent");
const smsConsent = document.getElementById("smsConsent");
const portalConsent = document.getElementById("portalConsent");

// ============================================
// CALCULATE AGE
// ============================================

function calculateAge(dateString) {
    if (!dateString) return "";

    const birthDate = new Date(dateString + "T00:00:00");
    const today = new Date();

    let age = today.getFullYear() - birthDate.getFullYear();

    const monthDifference =
        today.getMonth() - birthDate.getMonth();

    if (
        monthDifference < 0 ||
        (monthDifference === 0 &&
         today.getDate() < birthDate.getDate())
    ) {
        age--;
    }

    if (age < 0 || isNaN(age)) return "";

    return age;
}

function updateAge() {
    const age = calculateAge(dob.value);

    ageInput.value =
        age === "" ? "" : age + " years";
}

// ============================================
// LIVE REGISTRATION SUMMARY
// ============================================

function updateSummary() {
    document.getElementById("summaryName").textContent =
        fullName.value.trim() || "New patient";

    const age = calculateAge(dob.value);
    const selectedGender = gender.value || "Not specified";

    const addressParts = address.value.split(",");
    const location =
        addressParts.length > 1
            ? addressParts[addressParts.length - 2].trim()
            : address.value.trim();

    document.getElementById("summaryDetails").textContent =
        selectedGender + " • " +
        (age === "" ? "Age not set" : age + " years") +
        " • " + (location || "Location not set");

    document.getElementById("summaryPhone").textContent =
        "Phone: " + (mobile.value.trim() || "Not provided");

    const consentItems = [];

    if (privacyConsent.checked) {
        consentItems.push("Registration");
    }

    if (smsConsent.checked) {
        consentItems.push("SMS");
    }

    document.getElementById("consentSummary").textContent =
        "Consent: " +
        (consentItems.length ? consentItems.join(" + ") : "Not confirmed");

    document.getElementById("accountSummary").textContent =
        portalConsent.checked
            ? "Send a secure invitation to the patient"
            : "Patient portal invitation not requested";
}

[
    fullName,
    dob,
    gender,
    mobile,
    address,
    privacyConsent,
    smsConsent,
    portalConsent
].forEach(element => {
    element.addEventListener("input", () => {
        updateAge();
        updateSummary();
    });

    element.addEventListener("change", () => {
        updateAge();
        updateSummary();
    });
});

// ============================================
// TOAST MESSAGE
// ============================================

function showToast(message) {
    const toast = document.getElementById("toast");

    toast.textContent = message;
    toast.classList.add("show");

    clearTimeout(showToast.timer);

    showToast.timer = setTimeout(() => {
        toast.classList.remove("show");
    }, 4000);
}

// ============================================
// VALIDATE PHONE NUMBER
// ============================================

function validatePhone(phone) {
    const cleaned = phone.replace(/[\s()-]/g, "");

    return /^(?:\+94|0)7\d{8}$/.test(cleaned);
}

// ============================================
// REGISTER PATIENT
// ============================================

form.addEventListener("submit", function(event) {
    event.preventDefault();

    if (!form.checkValidity()) {
        form.reportValidity();
        return;
    }

    if (!validatePhone(mobile.value)) {
        showToast("Enter a valid Sri Lankan mobile number.");
        mobile.focus();
        return;
    }

    const emergencyPhone =
        document.getElementById("emergencyPhone");

    if (!validatePhone(emergencyPhone.value)) {
        showToast("Enter a valid emergency contact number.");
        emergencyPhone.focus();
        return;
    }

    if (calculateAge(dob.value) === "") {
        showToast("Please enter a valid date of birth.");
        dob.focus();
        return;
    }

    if (!privacyConsent.checked) {
        showToast("Patient registration consent is required.");
        return;
    }

    const patientData = {
        fullName: fullName.value.trim(),
        preferredName:
            document.getElementById("preferredName").value.trim(),
        dateOfBirth: dob.value,
        gender: gender.value,
        nic: document.getElementById("nic").value.trim(),
        mobile: mobile.value.trim(),
        email: document.getElementById("email").value.trim(),
        address: address.value.trim(),
        language: document.getElementById("language").value,
        contactPreference:
            document.getElementById("contactPreference").value,
        emergencyContact: {
            name: document.getElementById("emergencyName").value.trim(),
            relationship: document.getElementById("relationship").value,
            phone: emergencyPhone.value.trim()
        },
        consent: {
            registration: privacyConsent.checked,
            sms: smsConsent.checked,
            patientPortal: portalConsent.checked
        }
    };

    // Duplicate detection, consent recording, patient ID
    // generation and database saving must be handled
    // securely by the Spring Boot backend.

    console.log("Registration demo validation passed.");
    // Do not log patientData: it contains personal information.

    const confirmed = confirm(
        "Confirm registration details for " +
        patientData.fullName +
        "?\n\nThis frontend demo will not save a patient."
    );

    if (!confirmed) return;

    showToast(
        "Registration details validated. Backend connection is required to save the patient."
    );
});

// ============================================
// CANCEL REGISTRATION
// ============================================

document.getElementById("cancelButton")
    .addEventListener("click", () => {

        const confirmed = confirm(
            "Discard this patient registration draft?"
        );

        if (confirmed) {
            window.location.href = "patient_search.html";
        }
    });

// ============================================
// GLOBAL SEARCH
// ============================================

const globalSearch = document.getElementById("globalSearch");

globalSearch.addEventListener("keydown", event => {
    if (event.key === "Enter") {
        event.preventDefault();

        const query = globalSearch.value.trim();

        if (query) {
            window.location.href =
                "patient_search.html?q=" + encodeURIComponent(query);
        }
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

// ============================================
// NOTIFICATIONS
// ============================================

document.getElementById("notificationButton")
    .addEventListener("click", () => {
        showToast("No new reception notifications in this demo.");
    });

// ============================================
// INITIALIZE
// ============================================

updateAge();
updateSummary();
