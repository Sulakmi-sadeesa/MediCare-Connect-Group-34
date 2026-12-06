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
let currentPatientProfile = null;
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

    const element = document.getElementById(id);

    if (element) {

        element.textContent =
            value == null || value === ""
                ? "—"
                : String(value);

    }

}


// Display QR status

function showQrStatus(message) {

    if (!qrContainer) return;

    qrContainer.innerHTML = "";
    qrContainer.textContent = message;

}


// Format patient date

function formatPatientDate(value) {

    if (!value) return "Not provided";

    const date = new Date(value);

    if (Number.isNaN(date.getTime())) {

        return "Not provided";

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


// Handle empty patient details

function safeValue(value) {

    if (
        value === null ||
        value === undefined ||
        String(value).trim() === ""
    ) {

        return "Not provided";

    }

    return String(value);

}


// Generate safe download filename

function getSafeFileName() {

    return String(currentPatientId || "Patient")
        .replace(/[^a-zA-Z0-9_-]/g, "_");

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


// Load QR code from backend

async function loadPatientQR() {

    if (!qrContainer || qrLoading) return;

    const token = getPatientToken();

    currentQrToken = null;

    if (!token) {

        window.location.replace("login.html");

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

        if (currentPatientId == null) {

            currentPatientId =
                data.patientId ?? null;

        }

        setQrText(
            "patientId",
            currentPatientId
        );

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

    currentPatientProfile = null;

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

        if (!response.ok) {

            throw new Error(
                `Profile request failed: HTTP ${response.status}`
            );

        }

        const patient = await response.json();

        currentPatientProfile = patient;

        const fullName =
            patient.name ||
            patient.fullName ||
            "Patient";


        // Display patient name

        setQrText(
            "qrPatientName",
            fullName
        );


        // Display patient ID

        currentPatientId =
            patient.patientId ??
            currentPatientId ??
            patient.id ??
            null;

        setQrText(
            "patientId",
            currentPatientId
        );


        // Display registration date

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


        // Display patient initials

        const avatar =
            document.getElementById("qrPatientAvatar");

        if (avatar) {

            avatar.textContent =
                getPatientInitials(fullName);

        }


        // Display NIC number

        setQrText(
            "qrNationalId",
            safeValue(patient.nationalId)
        );


        // Display date of birth

        setQrText(
            "qrDob",
            formatPatientDate(patient.dateOfBirth)
        );


        // Display phone number

        setQrText(
            "qrPhone",
            safeValue(patient.phone)
        );


        // Display height

        setQrText(

            "qrHeight",

            patient.heightCm != null

                ? `${patient.heightCm} cm`

                : "Not provided"

        );


        // Display weight

        setQrText(

            "qrWeight",

            patient.weightKg != null

                ? `${patient.weightKg} kg`

                : "Not provided"

        );


        // Display blood group

        setQrText(
            "qrBloodGroup",
            patient.bloodGroup || "Unknown"
        );


        // Display allergies

        setQrText(
            "qrAllergies",
            safeValue(patient.allergies)
        );


        // Display emergency contact

        setQrText(
            "qrEmergencyContact",
            safeValue(patient.emergencyContact)
        );


        // Display security notice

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
            "Unable to load patient details. Please check your backend connection."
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

        alert("Patient ID is not available.");

        return;

    }

    const text = String(currentPatientId);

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

        let copied = false;

        try {

            copied = document.execCommand("copy");

        } catch (error) {

            console.error(
                "Unable to copy Patient ID:",
                error
            );

        } finally {

            temp.remove();

        }

        alert(

            copied

                ? "Patient ID copied."

                : "Unable to copy Patient ID."

        );

    }

}


// Convert QR code into PNG image

async function getQRImage() {

    if (!currentQrToken || !qrContainer) {

        throw new Error("QR code is not ready.");

    }

    const canvas =
        qrContainer.querySelector("canvas");

    const image =
        qrContainer.querySelector("img");

    let source = canvas;

    if (!source && image) {

        if (!image.complete) {

            await new Promise((resolve, reject) => {

                image.addEventListener(
                    "load",
                    resolve,
                    { once: true }
                );

                image.addEventListener(
                    "error",
                    reject,
                    { once: true }
                );

            });

        }

        if (!image.naturalWidth) {

            throw new Error(
                "Unable to load QR image."
            );

        }

        source = image;

    }

    if (!source) {

        throw new Error(
            "QR image is unavailable."
        );

    }

    const outputCanvas =
        document.createElement("canvas");

    outputCanvas.width = 600;
    outputCanvas.height = 600;

    const ctx =
        outputCanvas.getContext("2d");

    if (!ctx) {

        throw new Error(
            "Unable to create QR image."
        );

    }

    ctx.fillStyle = "#ffffff";

    ctx.fillRect(
        0,
        0,
        600,
        600
    );

    ctx.imageSmoothingEnabled = false;

    ctx.drawImage(
        source,
        60,
        60,
        480,
        480
    );

    return outputCanvas.toDataURL("image/png");

}


// Download QR code as PNG

async function downloadQR() {

    try {

        const qrImage =
            await getQRImage();

        const link =
            document.createElement("a");

        link.download =
            `Medicare_Connect_${getSafeFileName()}_QR.png`;

        link.href = qrImage;

        document.body.appendChild(link);

        link.click();

        link.remove();

    } catch (error) {

        console.error(
            "PNG download failed:",
            error
        );

        alert(
            error.message ||
            "Unable to download QR code."
        );

    }

}


// Download patient health pass as PDF

async function downloadPDF() {

    if (!currentPatientProfile) {

        alert(
            "Patient details are not available."
        );

        return;

    }

    if (!currentQrToken) {

        alert("QR code is not ready.");

        return;

    }

    if (!window.jspdf || !window.jspdf.jsPDF) {

        alert(
            "PDF library could not be loaded."
        );

        return;

    }

    const confirmed = confirm(

        "This PDF contains personal health information and your QR code. Do you want to download it?"

    );

    if (!confirmed) return;

    try {

        const { jsPDF } = window.jspdf;

        const doc = new jsPDF({

            orientation: "portrait",
            unit: "mm",
            format: "a4"

        });

        const patient = currentPatientProfile;

        const qrImage = await getQRImage();

        const pageWidth = 210;
        const pageHeight = 297;

        const margin = 15;

        const contentWidth =
            pageWidth - margin * 2;

        const fullName =
            patient.name ||
            patient.fullName ||
            "Patient";

        const generatedDate =
            new Date().toLocaleString("en-GB", {

                timeZone: "Asia/Colombo",

                day: "2-digit",
                month: "short",
                year: "numeric",

                hour: "2-digit",
                minute: "2-digit"

            });


        // Set PDF document properties

        doc.setProperties({

            title: "MediCare Connect - Patient Digital Pass",

            subject: "Patient QR and Personal Health Information",

            author: "MediCare Connect",

            creator: "MediCare Connect Patient Portal"

        });


        // Create PDF header

        doc.setFillColor(22, 65, 155);

        doc.rect(
            0,
            0,
            pageWidth,
            37,
            "F"
        );


        // Create medical cross logo

        doc.setFillColor(255, 255, 255);

        doc.roundedRect(
            15, 10, 16, 16, 3, 3, "F"
        );

        doc.setFillColor(40, 100, 232);

        doc.rect(
            21, 13, 4, 10, "F"
        );

        doc.rect(
            18, 16, 10, 4, "F"
        );


        // Display project name

        doc.setTextColor(255, 255, 255);

        doc.setFont("helvetica", "bold");

        doc.setFontSize(19);

        doc.text(
            "MEDICARE CONNECT",
            37,
            17
        );

        doc.setFont("helvetica", "normal");

        doc.setFontSize(10);

        doc.text(
            "Patient Digital Health Pass",
            37,
            24
        );


        // Display patient information heading

        doc.setTextColor(16, 32, 55);

        doc.setFont("helvetica", "bold");

        doc.setFontSize(15);

        doc.text(
            "Patient Information",
            margin,
            49
        );

        doc.setDrawColor(220, 229, 241);

        doc.line(
            margin,
            53,
            pageWidth - margin,
            53
        );


        // Add patient information

        let y = 59;

        const detailsWidth = 111;

        function addPatientDetail(label, value) {

            doc.setFont(
                "helvetica",
                "normal"
            );

            doc.setFontSize(9);

            doc.setTextColor(
                101, 115, 139
            );

            doc.text(
                label,
                margin,
                y
            );

            doc.setFont(
                "helvetica",
                "bold"
            );

            doc.setFontSize(11);

            doc.setTextColor(
                16, 32, 55
            );

            const lines =
                doc.splitTextToSize(

                    safeValue(value),

                    detailsWidth

                );

            doc.text(
                lines,
                margin,
                y + 5
            );

            y += 10 + lines.length * 4;

        }


        // Add patient name

        addPatientDetail(
            "Patient Name",
            fullName
        );


        // Add patient ID

        addPatientDetail(
            "Patient ID",
            currentPatientId
        );


        // Add NIC number

        addPatientDetail(
            "NIC / National ID",
            patient.nationalId
        );


        // Add date of birth

        addPatientDetail(
            "Date of Birth",
            formatPatientDate(patient.dateOfBirth)
        );


        // Add phone number

        addPatientDetail(
            "Primary Telephone",
            patient.phone
        );


        // Add registration date

        addPatientDetail(
            "Registered Date",
            formatPatientDate(patient.registeredAt)
        );


        // Create QR code card

        const qrX = 134;
        const qrY = 59;
        const qrSize = 60;

        doc.setDrawColor(
            40, 100, 232
        );

        doc.setLineWidth(0.5);

        doc.roundedRect(

            qrX,
            qrY,
            qrSize,
            78,
            3,
            3

        );


        // Add QR code image

        doc.addImage(

            qrImage,
            "PNG",

            qrX + 3,
            qrY + 3,

            qrSize - 6,
            qrSize - 6

        );


        // Add QR code title

        doc.setTextColor(
            40, 100, 232
        );

        doc.setFont(
            "helvetica",
            "bold"
        );

        doc.setFontSize(10);

        doc.text(

            "PATIENT QR CODE",

            qrX + qrSize / 2,

            qrY + 63,

            { align: "center" }

        );

        doc.setFont(
            "helvetica",
            "normal"
        );

        doc.setFontSize(8);

        doc.setTextColor(
            101, 115, 139
        );

        doc.text(

            "Authorized staff only",

            qrX + qrSize / 2,

            qrY + 70,

            { align: "center" }

        );


        // Check available page space

        y = Math.max(y + 4, 151);

        function ensureSpace(requiredHeight) {

            if (y + requiredHeight > 265) {

                doc.addPage();

                doc.setFillColor(
                    22, 65, 155
                );

                doc.rect(
                    0,
                    0,
                    pageWidth,
                    20,
                    "F"
                );

                doc.setTextColor(
                    255, 255, 255
                );

                doc.setFont(
                    "helvetica",
                    "bold"
                );

                doc.setFontSize(12);

                doc.text(
                    "MEDICARE CONNECT",
                    margin,
                    13
                );

                y = 32;

            }

        }


        // Display clinical information heading

        ensureSpace(20);

        doc.setFont(
            "helvetica",
            "bold"
        );

        doc.setFontSize(15);

        doc.setTextColor(
            16, 32, 55
        );

        doc.text(
            "Vitals & Clinical Profile",
            margin,
            y
        );

        y += 6;

        doc.setFont(
            "helvetica",
            "normal"
        );

        doc.setFontSize(9);

        doc.setTextColor(
            101, 115, 139
        );

        doc.text(
            "Patient-reported information",
            margin,
            y
        );

        y += 6;


        // Create clinical information rows

        function addClinicalRow(label, value) {

            doc.setFont(
                "helvetica",
                "bold"
            );

            doc.setFontSize(10);

            const valueLines =
                doc.splitTextToSize(

                    safeValue(value),

                    108

                );

            let remainingLines =
                [...valueLines];

            let firstRow = true;

            while (remainingLines.length > 0) {

                ensureSpace(16);

                const availableHeight =
                    265 - y;

                const maxLines =
                    Math.max(

                        1,

                        Math.floor(
                            (availableHeight - 10) / 4.5
                        )

                    );

                const lines =
                    remainingLines.splice(
                        0,
                        maxLines
                    );

                const rowHeight =
                    Math.max(
                        12,
                        lines.length * 4.5 + 7
                    );

                doc.setFillColor(
                    245, 248, 252
                );

                doc.roundedRect(

                    margin,
                    y,

                    contentWidth,
                    rowHeight,

                    2,
                    2,

                    "F"

                );

                doc.setFont(
                    "helvetica",
                    "normal"
                );

                doc.setFontSize(10);

                doc.setTextColor(
                    75, 88, 110
                );

                doc.text(

                    firstRow
                        ? label
                        : `${label} (continued)`,

                    margin + 5,

                    y + 7

                );

                doc.setFont(
                    "helvetica",
                    "bold"
                );

                doc.setTextColor(
                    16, 32, 55
                );

                doc.text(

                    lines,

                    margin + 65,

                    y + 7

                );

                y += rowHeight + 3;

                firstRow = false;

            }

        }


        // Add height

        addClinicalRow(

            "Height",

            patient.heightCm != null

                ? `${patient.heightCm} cm`

                : "Not provided"

        );


        // Add weight

        addClinicalRow(

            "Weight",

            patient.weightKg != null

                ? `${patient.weightKg} kg`

                : "Not provided"

        );


        // Add blood group

        addClinicalRow(

            "Blood Group",

            patient.bloodGroup || "Unknown"

        );


        // Add allergies

        addClinicalRow(

            "Allergies",

            patient.allergies

        );


        // Add emergency contact

        addClinicalRow(

            "Emergency Contact",

            patient.emergencyContact

        );


        // Add privacy and security notice

        ensureSpace(25);

        doc.setFillColor(
            232, 240, 255
        );

        doc.roundedRect(

            margin,
            y,

            contentWidth,
            22,

            2,
            2,

            "F"

        );

        doc.setFont(
            "helvetica",
            "bold"
        );

        doc.setFontSize(9);

        doc.setTextColor(
            40, 100, 232
        );

        doc.text(

            "Privacy & Security Notice",

            margin + 5,

            y + 6

        );

        doc.setFont(
            "helvetica",
            "normal"
        );

        doc.setFontSize(8);

        doc.setTextColor(
            75, 88, 110
        );

        const notice =
            doc.splitTextToSize(

                "This document contains confidential patient information. Health details are patient-reported and not clinically verified. The QR code may expire. Share only with authorized healthcare personnel.",

                contentWidth - 10

            );

        doc.text(

            notice,

            margin + 5,

            y + 11

        );


        // Add footer to every PDF page

        const totalPages =
            doc.getNumberOfPages();

        for (
            let page = 1;
            page <= totalPages;
            page++
        ) {

            doc.setPage(page);

            doc.setDrawColor(
                220, 229, 241
            );

            doc.line(

                margin,
                277,

                pageWidth - margin,
                277

            );

            doc.setFont(
                "helvetica",
                "normal"
            );

            doc.setFontSize(8);

            doc.setTextColor(
                101, 115, 139
            );

            doc.text(

                `Generated: ${generatedDate} (Sri Lanka)`,

                margin,

                283

            );

            doc.text(

                `Page ${page} of ${totalPages}`,

                pageWidth - margin,

                283,

                { align: "right" }

            );

            doc.text(

                "MediCare Connect | Confidential Patient Document",

                pageWidth / 2,

                pageHeight - 7,

                { align: "center" }

            );

        }


        // Save PDF document

        doc.save(

            `Medicare_Connect_${getSafeFileName()}_Health_Pass.pdf`

        );

    } catch (error) {

        console.error(
            "PDF generation failed:",
            error
        );

        alert(

            "Unable to generate PDF. Please refresh the page and try again."

        );

    }

}


// Print patient health pass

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


// Refresh patient details when returning to page

window.addEventListener(

    "pageshow",

    async function (event) {

        if (event.persisted) {

            await loadPatientDetails();

            await loadPatientQR();

        }

    }

);