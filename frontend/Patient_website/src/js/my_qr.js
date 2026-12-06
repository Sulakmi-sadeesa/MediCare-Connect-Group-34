const API_BASE_URL =
    window.MEDICARE_API_BASE_URL ||
    "http://localhost:8080";

const qrContainer =
    document.getElementById("qrcode");

const patientIdElement =
    document.getElementById("patientId");

const lastUpdatedElement =
    document.getElementById("lastUpdated");

let currentQrToken = null;

let currentPatientId = null;

let qrLoading = false;


// Get authentication token

function getPatientToken() {

    return sessionStorage.getItem("medicare_token") ||
           localStorage.getItem("medicare_token");

}


// Clear expired session

function clearPatientSession() {

    sessionStorage.removeItem("medicare_token");

    sessionStorage.removeItem("medicare_user");

    localStorage.removeItem("medicare_token");

    localStorage.removeItem("medicare_user");

}


// Display element text

function setQrText(id, value) {

    const element =
        document.getElementById(id);

    if (element) {

        element.textContent =
            value == null || value === ""
                ? "—"
                : String(value);

    }

}


// Display QR status message

function showQrStatus(message) {

    if (!qrContainer) return;

    qrContainer.innerHTML = "";

    qrContainer.textContent = message;

}


// Format patient date

function formatPatientDate(value) {

    if (!value) return "—";

    const date = new Date(value);

    if (Number.isNaN(date.getTime())) {

        return "—";

    }

    return date.toLocaleDateString("en-GB", {

        day: "2-digit",

        month: "short",

        year: "numeric",

        timeZone: "Asia/Colombo"

    });

}


// Generate patient initials

function getPatientInitials(name) {

    if (!name) return "P";

    return name
        .trim()
        .split(/\s+/)
        .filter(Boolean)
        .slice(0, 2)
        .map(word => word.charAt(0).toUpperCase())
        .join("") || "P";

}


// Generate QR code

function generateQR(token) {

    if (!qrContainer) return false;

    if (typeof QRCode === "undefined") {

        showQrStatus(
            "QR library could not be loaded."
        );

        return false;

    }

    qrContainer.innerHTML = "";

    new QRCode(qrContainer, {

        text: token,

        width: 210,

        height: 210,

        colorDark: "#0d1e36",

        colorLight: "#ffffff",

        correctLevel: QRCode.CorrectLevel.H

    });

    return true;

}


// Update QR generation time

function updateLastUpdated() {

    if (!lastUpdatedElement) return;

    const now = new Date();

    const time = now.toLocaleTimeString("en-US", {

        hour: "2-digit",

        minute: "2-digit",

        hour12: true,

        timeZone: "Asia/Colombo"

    });

    lastUpdatedElement.textContent =
        "Today, " + time;

}


// Load QR from backend

async function loadPatientQR() {

    if (!qrContainer || qrLoading) return;

    const token = getPatientToken();

    currentQrToken = null;

    if (!token) {

        showQrStatus(
            "Please log in to view your QR code."
        );

        setQrText(
            "qrAccountStatus",
            "Login required"
        );

        return;

    }

    qrLoading = true;

    showQrStatus(
        "Loading your secure QR code..."
    );

    try {

        const response = await fetch(
            `${API_BASE_URL}/api/qr/me`,
            {
                method: "GET",

                headers: {
                    Authorization: `Bearer ${token}`,
                    Accept: "application/json"
                },

                cache: "no-store"
            }
        );

        if (response.status === 401) {

            clearPatientSession();

            window.location.replace("login.html");

            return;

        }

        if (response.status === 403) {

            showQrStatus(
                "You do not have permission to access this QR code."
            );

            setQrText(
                "qrAccountStatus",
                "Unavailable"
            );

            return;

        }

        if (!response.ok) {

            throw new Error(
                `QR request failed: HTTP ${response.status}`
            );

        }

        const data = await response.json();

        // Keep the profile's displayed patient code
        // if it has already been loaded

        if (currentPatientId == null) {

            currentPatientId =
                data.patientId ?? null;

        }

        if (patientIdElement) {

            patientIdElement.textContent =
                currentPatientId ?? "—";

        }

        if (
            typeof data.qrToken !== "string" ||
            !data.qrToken.trim()
        ) {

            throw new Error(
                "QR token was not returned."
            );

        }

        const generated =
            generateQR(data.qrToken);

        if (!generated) {

            setQrText(
                "qrAccountStatus",
                "QR unavailable"
            );

            return;

        }

        currentQrToken = data.qrToken;

        updateLastUpdated();

        setQrText(
            "qrAccountStatus",
            "QR Ready"
        );

    } catch (error) {

        console.error(
            "QR loading error:",
            error.message
        );

        showQrStatus(
            "Unable to load QR code. Please check your connection."
        );

        setQrText(
            "qrAccountStatus",
            "Unavailable"
        );

    } finally {

        qrLoading = false;

    }

}


// Load patient profile from database

async function loadPatientDetails() {

    const token = getPatientToken();

    if (!token) {

        window.location.replace("login.html");

        return;

    }

    try {

        const response = await fetch(
            `${API_BASE_URL}/api/patients/me`,
            {
                method: "GET",

                headers: {
                    Authorization: `Bearer ${token}`,
                    Accept: "application/json"
                },

                cache: "no-store"
            }
        );

        if (response.status === 401) {

            clearPatientSession();

            window.location.replace("login.html");

            return;

        }

        if (response.status === 403) {

            throw new Error(
                "Patient profile access denied."
            );

        }

        if (!response.ok) {

            throw new Error(
                `Profile request failed: HTTP ${response.status}`
            );

        }

        const patient = await response.json();

        const fullName =
            patient.name ||
            patient.fullName ||
            "";

        // Patient name

        setQrText(
            "qrPatientName",
            fullName || "Patient"
        );

        // Patient ID

        currentPatientId =
            patient.patientId ??
            currentPatientId ??
            patient.id ??
            null;

        setQrText(
            "patientId",
            currentPatientId
        );

        // Registration date

        setQrText(

            "qrMemberSince",

            patient.registeredAt

                ? `Member since ${formatPatientDate(patient.registeredAt)}`

                : "Patient account"

        );

        setQrText(

            "qrHealthIdStatus",

            currentPatientId != null

                ? "Patient ID available"

                : "Patient ID unavailable"

        );

        // Patient initials

        const avatar =
            document.getElementById("qrPatientAvatar");

        if (avatar) {

            avatar.textContent =
                getPatientInitials(fullName);

            avatar.style.display = "flex";

            avatar.style.alignItems = "center";

            avatar.style.justifyContent = "center";

            avatar.style.background =
                "linear-gradient(135deg, #2563eb, #0ea5e9)";

            avatar.style.color = "#ffffff";

            avatar.style.fontSize = "28px";

            avatar.style.fontWeight = "700";

            avatar.style.borderRadius = "50%";

        }

        // NIC number

        setQrText(
            "qrNationalId",
            patient.nationalId || "Not provided"
        );

        // Date of birth

        setQrText(

            "qrDob",

            patient.dateOfBirth

                ? formatPatientDate(patient.dateOfBirth)

                : "Not provided"

        );

        // Phone number

        setQrText(
            "qrPhone",
            patient.phone || "Not provided"
        );

        // Height

        setQrText(

            "qrHeight",

            patient.heightCm != null

                ? `${patient.heightCm} cm`

                : "Not provided"

        );

        // Weight

        setQrText(

            "qrWeight",

            patient.weightKg != null

                ? `${patient.weightKg} kg`

                : "Not provided"

        );

        // Blood group

        setQrText(
            "qrBloodGroup",
            patient.bloodGroup || "Unknown"
        );

        // Allergies

        setQrText(
            "qrAllergies",
            patient.allergies || "Not provided"
        );

        // Emergency contact

        setQrText(
            "qrEmergencyContact",
            patient.emergencyContact || "Not provided"
        );

        setQrText(
            "qrProfileMessage",
            "Health information is patient-reported and has not been clinically verified. Medical records require authorized access."
        );

    } catch (error) {

        console.error(
            "Patient profile loading failed:",
            error
        );

        setQrText(
            "qrPatientName",
            "Patient details unavailable"
        );

        setQrText(
            "qrMemberSince",
            "Unable to load profile"
        );

        setQrText(
            "qrHealthIdStatus",
            "Profile unavailable"
        );

        setQrText(
            "qrProfileMessage",
            "Unable to load patient details. Please check your backend connection and refresh the page."
        );

        [
            "qrNationalId",
            "qrDob",
            "qrPhone",
            "qrHeight",
            "qrWeight",
            "qrBloodGroup",
            "qrAllergies",
            "qrEmergencyContact"

        ].forEach(id => {

            setQrText(id, "—");

        });

    }

}


// Copy patient ID

async function copyPatientID() {

    if (currentPatientId == null) {

        alert(
            "Patient identifier is not available."
        );

        return;

    }

    const text =
        String(currentPatientId);

    try {

        await navigator.clipboard.writeText(text);

        alert("Patient ID copied.");

    } catch (error) {

        const temp =
            document.createElement("textarea");

        temp.value = text;

        temp.style.position = "fixed";

        temp.style.opacity = "0";

        document.body.appendChild(temp);

        temp.select();

        const copied =
            document.execCommand("copy");

        temp.remove();

        alert(

            copied

                ? "Patient ID copied."

                : "Unable to copy Patient ID."

        );

    }

}


// Download QR code

function downloadQR() {

    if (!currentQrToken || !qrContainer) {

        alert("QR code is not ready.");

        return;

    }

    const canvas =
        qrContainer.querySelector("canvas");

    const image =
        qrContainer.querySelector("img");

    if (!canvas && !image) {

        alert("QR code is not ready.");

        return;

    }

    const downloadCanvas =
        document.createElement("canvas");

    downloadCanvas.width = 600;

    downloadCanvas.height = 600;

    const ctx =
        downloadCanvas.getContext("2d");

    ctx.fillStyle = "#ffffff";

    ctx.fillRect(0, 0, 600, 600);

    function saveImage(source) {

        ctx.imageSmoothingEnabled = false;

        ctx.drawImage(
            source,
            40,
            40,
            520,
            520
        );

        const link =
            document.createElement("a");

        link.download =
            "Medicare_Connect_QR.png";

        link.href =
            downloadCanvas.toDataURL("image/png");

        document.body.appendChild(link);

        link.click();

        link.remove();

    }

    if (canvas) {

        saveImage(canvas);

    } else if (
        image &&
        image.complete &&
        image.naturalWidth > 0
    ) {

        saveImage(image);

    } else if (image) {

        image.addEventListener(
            "load",
            function () {

                saveImage(image);

            },
            { once: true }
        );

    }

}


// Print patient pass

function printPass() {

    if (!currentQrToken) {

        alert(
            "Please load your QR code before printing."
        );

        return;

    }

    const confirmed = confirm(
        "This pass contains personal health information. Do you want to print it?"
    );

    if (confirmed) {

        window.print();

    }

}


// Initialize page

document.addEventListener(
    "DOMContentLoaded",
    async function () {

        if (!getPatientToken()) {

            window.location.replace("login.html");

            return;

        }

        await loadPatientDetails();

        await loadPatientQR();

    }
);


// Refresh details when returning to the page

window.addEventListener("pageshow", function (event) {

    if (event.persisted) {

        loadPatientDetails();

        loadPatientQR();

    }

});