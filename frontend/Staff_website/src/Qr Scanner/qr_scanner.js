"use strict";

const API_BASE =
    window.MEDICARE_API_BASE_URL || "http://localhost:8080";

const API = {
    resolveQR: `${API_BASE}/api/patients/qr/resolve`,
    clinicalProfile: id => `${API_BASE}/api/clinical/patients/${encodeURIComponent(id)}`,
    clinicalHistory: id => `${API_BASE}/api/clinical/patients/${encodeURIComponent(id)}/history`,
    checkIn: `${API_BASE}/api/staff/journey/check-in`
};

const $ = id => document.getElementById(id);

/*  ROLE CONFIGURATION */

const ROLE_CONFIG = {

    DOCTOR: {
        label: "Doctor",
        folder: "Doctors",
        dashboard: "dashboard.html",
        patientSearch: "patient_profile.html"
    },

    RECEPTIONIST: {
        label: "Reception",
        folder: "Reception",
        dashboard: "dashboard.html",
        patientSearch: "patient_search.html"
    },

    XRAY: {
        label: "X-ray",
        folder: "X-ray",
        dashboard: "dashboard.html",
        patientSearch: "worklist.html"
    },

    SCAN: {
        label: "Scan",
        folder: "Scan",
        dashboard: "dashboard.html",
        patientSearch: "worklist.html"
    },

    PHARMACY: {
        label: "Pharmacy",
        folder: "Pharmacy",
        dashboard: "dashboard.html",
        patientSearch: "patient_search.html"
    }
};

/*  NAVIGATION FILE CANDIDATES*/

const NAVIGATION_FILES = {
    navbar: [
        "components/navbar.html",
        "navbar.html"
    ],

    sidebar: [
        "components/sidebar.html",
        "sidebar.html"
    ],

    styles: [
        "css/common.css",
        "components/navbar.css",
        "components/sidebar.css"
    ]
};

/* STATE */

let currentRole = null;
let currentConfig = null;

let cameraStream = null;
let detector = null;
let scannerActive = false;
let scannerStarting = false;
let scannerGeneration = 0;
let scanBusy = false;
let matchedQrToken = null;
let matchedPatient = null;
let identityConfirmed = false;

/*  ROLE HELPERS */

function normalizeRole(value) {
    const aliases = {
       
        DOCTOR: "DOCTOR",
        DOCTORS: "DOCTOR",
        RECEPTION: "RECEPTIONIST",
        RECEPTIONIST: "RECEPTIONIST",
        XRAY: "XRAY",
        X_RAY: "XRAY",
        "X-RAY": "XRAY",
        SCAN: "SCAN",
        PHARMACIST: "PHARMACY",
        PHARMACY: "PHARMACY"
    };

    const key = String(value || "")
        .trim()
        .toUpperCase();

    return aliases[key] || null;
}

function getSelectedRole() {
    const params = new URLSearchParams(
        window.location.search
    );

    const role = normalizeRole(
        params.get("role")
    );

    if (!role || !ROLE_CONFIG[role]) {
        throw new Error("Invalid staff role");
    }

    return role;
}

function getRoleBaseURL() {
    return new URL(
        `../${encodeURIComponent(currentConfig.folder)}/`,
        window.location.href
    );
}

function roleFileURL(path) {
    return new URL(
        path,
        getRoleBaseURL()
    ).href;
}

function initializeRole() {
    currentRole = getSelectedRole();
    currentConfig = ROLE_CONFIG[currentRole];

    updatePageRole();
}

function updatePageRole() {
    const breadcrumb = $("breadcrumbRole");
    const backLink = $("backLink");
    const manualLink = $("manualLookupLink");

    if (breadcrumb) {
        breadcrumb.textContent = currentConfig.label;
    }

    if (backLink) {
        backLink.href = roleFileURL(
            currentConfig.dashboard
        );
    }

    if (manualLink) {
        manualLink.href = roleFileURL(
            currentConfig.patientSearch
        );
    }

    if (currentRole === "DOCTOR") {
        ["viewProfileButton", "checkInButton", "bookAppointmentButton"]
            .forEach(id => {
                const button = $(id);
                if (button && button.parentElement) {
                    button.hidden = true;
                    const siblingButtons = button.parentElement.querySelectorAll("button");
                    button.parentElement.hidden = [...siblingButtons].every(item => item.hidden);
                }
            });
    }

    document.title =
        `${currentConfig.label} | QR Scanner | MediCare Connect`;
}

/*  FETCH ORIGINAL COMPONENT */

async function fetchFirstExisting(paths) {
    const errors = [];

    for (const path of paths) {
        const url = roleFileURL(path);

        try {
            const response = await fetch(url);

            if (!response.ok) {
                errors.push(
                    `${url} - HTTP ${response.status}`
                );
                continue;
            }

            const html = await response.text();

            return {
                html,
                path,
                url
            };
        } catch (error) {
            errors.push(
                `${url} - ${error.message}`
            );
        }
    }

    throw new Error(errors.join("\n"));
}

/*  LOAD NAVBAR AND SIDEBAR */

async function loadNavigationComponents() {
    const navbarContainer = $("navbar-container");
    const sidebarContainer = $("sidebar-container");

    if (!navbarContainer || !sidebarContainer) {
        throw new Error(
            "Navigation containers are missing"
        );
    }

    const components = [
        {
            name: "Navbar",
            paths: NAVIGATION_FILES.navbar,
            container: navbarContainer
        },
        {
            name: "Sidebar",
            paths: NAVIGATION_FILES.sidebar,
            container: sidebarContainer
        }
    ];

    const results = await Promise.allSettled(
        components.map(async component => {
            const result = await fetchFirstExisting(
                component.paths
            );

            return {
                ...component,
                ...result
            };
        })
    );

    let loadedCount = 0;

    results.forEach((result, index) => {
        const component = components[index];

        if (result.status === "rejected") {
            console.error(
                `${component.name} loading failed:`,
                result.reason
            );

            component.container.textContent =
                `${component.name} could not be loaded.`;

            return;
        }

        const data = result.value;

        component.container.innerHTML = data.html;

        fixComponentLinks(component.container);

        console.log(
            `${component.name} loaded:`,
            data.url
        );

        loadedCount++;
    });

    updateQRSidebarLink();
    highlightActiveQRLink();

    return loadedCount;
}

/*   LOAD ORIGINAL ROLE CSS */

async function loadNavigationStyles() {
    for (const path of NAVIGATION_FILES.styles) {
        const href = roleFileURL(path);

        await new Promise(resolve => {
            const link = document.createElement("link");

            link.rel = "stylesheet";
            link.href = href;
            link.dataset.staffNavigation = "true";

            link.onload = () => {
                console.log(
                    "Navigation CSS loaded:",
                    href
                );
                resolve(true);
            };

            link.onerror = () => {
                console.warn(
                    "Optional navigation CSS not found:",
                    href
                );
                link.remove();
                resolve(false);
            };

            const qrCSS = [
                ...document.querySelectorAll(
                    'link[rel="stylesheet"]'
                )
            ].find(element =>
                element.href.includes("qr_scanner.css")
            );

            if (qrCSS) {
                qrCSS.before(link);
            } else {
                document.head.appendChild(link);
            }
        });
    }
}

/*  FIX COMPONENT LINKS*/

function fixComponentLinks(container) {
    const base = getRoleBaseURL();

    container.querySelectorAll("a[href]").forEach(link => {
        const href = link.getAttribute("href");

        if (
            !href ||
            href.startsWith("#") ||
            /^(mailto:|tel:|javascript:)/i.test(href)
        ) {
            return;
        }

        try {
            link.href = new URL(href, base).href;
        } catch (error) {
            console.warn("Invalid link:", href);
        }
    });

    container.querySelectorAll("img[src]").forEach(img => {
        const src = img.getAttribute("src");

        if (!src || src.startsWith("data:")) {
            return;
        }

        try {
            img.src = new URL(src, base).href;
        } catch (error) {
            console.warn("Invalid image:", src);
        }
    });
}

/*  QR SCANNER SIDEBAR LINK */

function updateQRSidebarLink() {
    const container = $("sidebar-container");
    if (!container) return;

    container.querySelectorAll("a[href]").forEach(link => {
        const text = link.textContent
            .trim()
            .toLowerCase();

        const href = link.getAttribute("href") || "";

        const isQR =
            text === "qr scanner" ||
            text === "qr code scanner" ||
            /qr_scanner\.html/i.test(href);

        if (!isQR) return;

        const target = new URL(
            "qr_scanner.html",
            window.location.href
        );

        target.searchParams.set(
            "role",
            currentRole
        );

        link.href = target.href;
    });
}

function highlightActiveQRLink() {
    const container = $("sidebar-container");
    if (!container) return;

    container.querySelectorAll("a[href]").forEach(link => {
        const url = new URL(
            link.href,
            window.location.href
        );

        const isQR = url.pathname
            .toLowerCase()
            .endsWith("/qr_scanner.html");

        link.classList.toggle("active", isQR);

        if (isQR) {
            link.setAttribute(
                "aria-current",
                "page"
            );
        } else {
            link.removeAttribute("aria-current");
        }
    });
}

/* MOBILE SIDEBAR */

function initializeMobileSidebar() {
    const sidebar =
        $("sidebar") ||
        document.querySelector(
            "#sidebar-container aside"
        );

    const menuToggle =
        $("menuToggle") ||
        $("mobileMenuToggle") ||
        $("logoToggle") ||
        document.querySelector(
            "#navbar-container .menu-toggle"
        );

    const overlay =
        $("sidebarOverlay") ||
        $("overlay");

    const closeButton =
        $("closeSidebar") ||
        $("sidebarClose");

    if (overlay) {
        overlay.classList.add(
            "overlay",
            "sidebar-overlay"
        );
    }

    if (!sidebar || !menuToggle) {
        console.warn(
            "Mobile sidebar controls unavailable"
        );
        return;
    }

    function setSidebarOpen(open) {
        sidebar.classList.toggle("open", open);

        document.body.classList.toggle(
            "sidebar-open",
            open
        );

        if (overlay) {
            overlay.classList.toggle("show", open);
            overlay.classList.toggle("active", open);
        }

        menuToggle.setAttribute(
            "aria-expanded",
            String(open)
        );
    }

    menuToggle.addEventListener("click", () => {
        setSidebarOpen(
            !sidebar.classList.contains("open")
        );
    });

    overlay?.addEventListener(
        "click",
        () => setSidebarOpen(false)
    );

    closeButton?.addEventListener(
        "click",
        () => setSidebarOpen(false)
    );

    document.addEventListener("keydown", event => {
        if (event.key === "Escape") {
            setSidebarOpen(false);
        }
    });

    window.addEventListener("resize", () => {
        if (window.innerWidth > 1050) {
            setSidebarOpen(false);
        }
    });
}

/*  SYNC NAVIGATION DIMENSIONS*/

function syncNavigationLayout() {
    const navbar = document.querySelector(
        "#navbar-container .topbar, " +
        "#navbar-container .top-navbar"
    );

    const sidebar = document.querySelector(
        "#sidebar-container .sidebar"
    );

    if (!navbar || !sidebar) return;

    const navbarHeight =
        navbar.getBoundingClientRect().height;

    const sidebarWidth =
        sidebar.getBoundingClientRect().width;

    if (navbarHeight > 0) {
        document.documentElement.style.setProperty(
            "--qr-nav-height",
            `${navbarHeight}px`
        );
    }

    if (sidebarWidth > 0) {
        document.documentElement.style.setProperty(
            "--qr-sidebar-width",
            `${sidebarWidth}px`
        );
    }
}

/*   CAMERA DEVICES */

async function loadCameraDevices() {
    const select = $("cameraSelect");

    if (
        !select ||
        !navigator.mediaDevices?.enumerateDevices
    ) {
        return;
    }

    const previous = select.value;

    const devices =
        await navigator.mediaDevices.enumerateDevices();

    select.replaceChildren(
        new Option("Default camera", "")
    );

    devices
        .filter(device => device.kind === "videoinput")
        .forEach((device, index) => {
            select.add(
                new Option(
                    device.label || `Camera ${index + 1}`,
                    device.deviceId
                )
            );
        });

    if ([...select.options].some(
        option => option.value === previous
    )) {
        select.value = previous;
    }
}

/*   START SCANNER */

async function startScanner() {
    if (scannerActive || scannerStarting) return;

    const status = $("scannerStatus");
    const startButton = $("startScanner");
    const stopButton = $("stopScanner");

    if (!navigator.mediaDevices?.getUserMedia) {
        status.textContent =
            "Camera access requires HTTPS or localhost.";
        return;
    }

    scannerStarting = true;
    const generation = ++scannerGeneration;
    startButton.disabled = true;
    $("confirmIdentityButton").disabled = true;
    $("checkInButton").disabled = true;

    try {
        detector = null;
        if ("BarcodeDetector" in window) {
            try {
                const formats =
                    await BarcodeDetector.getSupportedFormats();
                if (formats.includes("qr_code")) {
                    detector = new BarcodeDetector({
                        formats: ["qr_code"]
                    });
                }
            } catch (error) {
                console.warn("Native QR detector unavailable; using fallback:", error);
            }
        }
        if (!detector && typeof window.jsQR !== "function") {
            throw new Error("QR decoding is unavailable. Check your internet connection and reload the page.");
        }

        const deviceId = $("cameraSelect").value;
        const requests = deviceId
            ? [
                { audio: false, video: { deviceId: { exact: deviceId } } },
                { audio: false, video: { facingMode: { ideal: "environment" } } },
                { audio: false, video: true }
            ]
            : [
                { audio: false, video: { facingMode: { ideal: "environment" } } },
                { audio: false, video: true }
            ];

        let stream;
        let cameraError;
        for (const request of requests) {
            try {
                stream = await navigator.mediaDevices.getUserMedia(request);
                break;
            } catch (error) {
                cameraError = error;
            }
        }
        if (!stream) throw cameraError;

        if (generation !== scannerGeneration) {
            stream.getTracks().forEach(
                track => track.stop()
            );
            return;
        }

        cameraStream = stream;

        const video = $("cameraPreview");
        video.srcObject = stream;
        video.style.display = "block";
        $("cameraPlaceholder").style.display = "none";

        await video.play();

        if (generation !== scannerGeneration) {
            return;
        }

        scannerActive = true;
        stopButton.disabled = false;

        status.textContent = "Scanning for QR code...";

        try {
            await loadCameraDevices();
        } catch (error) {
            console.warn("Camera list:", error);
        }

        void scanFrame(generation);

    } catch (error) {
        status.textContent =
            `Camera error: ${error.message}`;

        console.error(error);

        stopScanner();
    } finally {
        scannerStarting = false;

        if (!scannerActive) {
            startButton.disabled = false;
        }
    }
}

/*  SCAN CAMERA FRAME*/

async function scanFrame(generation) {
    if (
        !scannerActive ||
        generation !== scannerGeneration
    ) {
        return;
    }

    try {
        const video = $("cameraPreview");

        if (!scanBusy && video.readyState >= 2) {
            scanBusy = true;

            let qrValue = null;
            if (detector) {
                const codes = await detector.detect(video);
                qrValue = codes[0]?.rawValue || null;
            } else {
                const canvas = document.createElement("canvas");
                canvas.width = video.videoWidth;
                canvas.height = video.videoHeight;
                const context = canvas.getContext("2d", { willReadFrequently: true });
                context.drawImage(video, 0, 0, canvas.width, canvas.height);
                const result = window.jsQR(
                    context.getImageData(0, 0, canvas.width, canvas.height).data,
                    canvas.width,
                    canvas.height,
                    { inversionAttempts: "dontInvert" }
                );
                qrValue = result?.data || null;
            }

            if (generation !== scannerGeneration) {
                return;
            }

            if (qrValue) {
                stopScanner();

                await resolvePatientQR(qrValue);
                return;
            }
        }
    } catch (error) {
        console.error("QR scan error:", error);

        $("scannerStatus").textContent =
            `Scan error: ${error.message}`;
    } finally {
        scanBusy = false;
    }

    if (
        scannerActive &&
        generation === scannerGeneration
    ) {
        requestAnimationFrame(
            () => scanFrame(generation)
        );
    }
}

/*   STOP SCANNER */

function stopScanner() {
    scannerGeneration++;
    scannerActive = false;
    scannerStarting = false;

    if (cameraStream) {
        cameraStream.getTracks().forEach(
            track => track.stop()
        );

        cameraStream = null;
    }

    const video = $("cameraPreview");

    if (video) {
        video.pause();
        video.srcObject = null;
        video.style.display = "none";
    }
    const placeholder = $("cameraPlaceholder");
    if (placeholder) {
        placeholder.style.display = "";
    }

    if ($("startScanner")) {
        $("startScanner").disabled = false;
    }

    if ($("stopScanner")) {
        $("stopScanner").disabled = true;
    }
}

/*   API REQUEST */

async function apiRequest(url, options = {}) {
    const token = sessionStorage.getItem("medicare_token") ||
        localStorage.getItem("medicare_token");
    if (!token) {
        throw new Error("Please sign in again before scanning a patient QR code.");
    }

    const response = await fetch(url, {
        ...options,
        headers: {
            Accept: "application/json",
            Authorization: `Bearer ${token}`,
            ...(options.body
                ? { "Content-Type": "application/json" }
                : {}),
            ...options.headers
        }
    });

    if (!response.ok) {
        throw new Error(
            `API request failed: HTTP ${response.status}`
        );
    }

    return response.json();
}

/*  RESOLVE PATIENT QR */

async function resolvePatientQR(qrValue) {
    $("scannerStatus").textContent =
        "QR detected. Checking patient record...";
    matchedQrToken = null;
    matchedPatient = null;
    identityConfirmed = false;
    $("patientResult").hidden = true;
    $("matchStatus").textContent = "Searching for patient...";
    $("identityCheck").checked = false;
    $("confirmIdentityButton").disabled = true;
    $("checkInButton").disabled = true;

    try {
        // Backend must validate the QR token,
        // authenticate staff and enforce permissions.
        const patient = await apiRequest(
            API.resolveQR,
            {
                method: "POST",
                body: JSON.stringify({
                    qrToken: qrValue
                })
            }
        );

        matchedQrToken = qrValue;
        matchedPatient = patient;
        showMatchedPatient(patient);
        if (currentRole === "DOCTOR" && patient.id) {
            loadDoctorMedicalRecord(patient.id);
        }

        $("scannerStatus").textContent =
            "Patient matched. Verify identity before proceeding.";

    } catch (error) {
        console.error(
            "Patient QR lookup failed:",
            error
        );

        $("matchStatus").textContent =
            "Patient could not be verified. Use manual lookup.";
        $("scannerStatus").textContent =
            `QR lookup failed: ${error.message}`;
    }
}

/*  DISPLAY MATCHED PATIENT */

function showMatchedPatient(patient) {
    const name = String(patient.name || "Patient");
    $("patientResult").hidden = false;
    $("patientName").textContent = name;
    $("patientInitials").textContent = name
        .split(/\s+/)
        .slice(0, 2)
        .map(part => part.charAt(0).toUpperCase())
        .join("");
    $("patientDetails").textContent =
        "Patient record matched to the clinic QR.";
    $("patientDOB").textContent =
        `Date of birth: ${patient.dateOfBirth || "Not recorded; confirm directly with the patient."}`;
    $("patientID").textContent =
        `Patient ID: ${patient.patientId || "Not available"}`;
    $("matchStatus").textContent =
        "Patient matched. Verify identity before taking action.";
    const medicalRecord = $("doctorMedicalHistory");
    if (medicalRecord) {
        medicalRecord.hidden = currentRole !== "DOCTOR";
        $("medicalRecordStatus").textContent = "Loading patient medical history...";
        $("medicalDemographics").replaceChildren();
        $("medicalPrescriptions").replaceChildren();
        $("medicalReports").replaceChildren();
    }
}

function addMedicalValue(container, label, value) {
    const item = document.createElement("div");
    item.className = "medical-value";
    const heading = document.createElement("strong");
    heading.textContent = label;
    const detail = document.createElement("span");
    detail.textContent = value == null || value === "" ? "Not recorded" : String(value);
    item.append(heading, detail);
    container.append(item);
}

function formatMedicalDate(value) {
    if (!value) return "Date unavailable";
    const date = new Date(value);
    return Number.isNaN(date.getTime()) ? String(value) : date.toLocaleDateString();
}

function addMedicalRecord(container, title, detail, meta) {
    const article = document.createElement("article");
    article.className = "medical-record-item";
    const heading = document.createElement("strong");
    heading.textContent = title || "Untitled record";
    const description = document.createElement("p");
    description.textContent = detail || "No additional details recorded.";
    const note = document.createElement("small");
    note.textContent = meta || "";
    article.append(heading, description, note);
    container.append(article);
    return article;
}

async function loadDoctorMedicalRecord(patientDbId) {
    const status = $("medicalRecordStatus");
    try {
        const [profile, history] = await Promise.all([
            apiRequest(API.clinicalProfile(patientDbId)),
            apiRequest(API.clinicalHistory(patientDbId))
        ]);
        const demographics = $("medicalDemographics");
        addMedicalValue(demographics, "Blood group", profile.bloodGroup);
        addMedicalValue(demographics, "Date of birth", profile.dateOfBirth);
        addMedicalValue(demographics, "Gender", profile.gender);
        addMedicalValue(demographics, "Phone", profile.phone);
        addMedicalValue(demographics, "Email", profile.email);
        addMedicalValue(demographics, "Address", profile.address);
        addMedicalValue(demographics, "Allergies", profile.allergies);

        const prescriptions = $("medicalPrescriptions");
        (history.prescriptions || []).forEach(item => {
            const medicines = Array.isArray(item.medicines)
                ? item.medicines.map(medicine => typeof medicine === "string" ? medicine : Object.values(medicine || {}).filter(Boolean).join(" — ")).join(", ")
                : (typeof item.medicines === "string" ? item.medicines : JSON.stringify(item.medicines || ""));
            addMedicalRecord(prescriptions, `Prescription #${item.id}`, medicines || item.instructions, `${formatMedicalDate(item.date)} · ${item.doctor || "Doctor not recorded"}`);
        });
        if (!prescriptions.childElementCount) addMedicalRecord(prescriptions, "No previous prescriptions", "No prescription records were found for this patient.");

        const reports = $("medicalReports");
        (history.reports || []).forEach(item => {
            const report = addMedicalRecord(reports, item.title || `${item.department || "Medical"} report`, item.summary, `${formatMedicalDate(item.date)} · ${item.department || "Department not recorded"} · ${item.status || "Status unavailable"}`);
            if (item.id && item.hasFile && item.status === "COMPLETED") {
                const download = document.createElement("button");
                download.type = "button";
                download.className = "secondary medical-report-download";
                download.textContent = "Open report file";
                download.addEventListener("click", () => openMedicalReport(item.id, download));
                report.append(download);
            }
        });
        if (!reports.childElementCount) addMedicalRecord(reports, "No reports available", "No scan, X-ray or other report records were found.");
        status.textContent = "Patient medical record loaded.";
    } catch (error) {
        console.error("Could not load doctor medical record:", error);
        status.textContent = `Medical history could not be loaded: ${error.message}`;
    }
}

async function openMedicalReport(reportId, button) {
    const token = sessionStorage.getItem("medicare_token") || localStorage.getItem("medicare_token");
    button.disabled = true;
    try {
        const response = await fetch(`${API_BASE}/api/report-files/${encodeURIComponent(reportId)}/download`, {
            headers: { Authorization: `Bearer ${token}` }
        });
        if (!response.ok) throw new Error(`HTTP ${response.status}`);
        const objectUrl = URL.createObjectURL(await response.blob());
        const link = document.createElement("a");
        link.href = objectUrl;
        link.target = "_blank";
        link.rel = "noopener";
        link.click();
        setTimeout(() => URL.revokeObjectURL(objectUrl), 60000);
    } catch (error) {
        alert(`Could not open this report: ${error.message}`);
    } finally {
        button.disabled = false;
    }
}

function confirmPatientIdentity() {
    if (!matchedPatient || !$("identityCheck").checked) {
        $("matchStatus").textContent =
            "Confirm the patient's name and date of birth before proceeding.";
        return;
    }

    identityConfirmed = true;
    $("confirmIdentityButton").disabled = true;
    $("checkInButton").disabled = false;
    $("matchStatus").textContent =
        "Identity confirmed. You can now check the patient in.";
}

async function checkInPatient() {
    if (!matchedQrToken || !matchedPatient || !identityConfirmed) {
        $("matchStatus").textContent =
            "Scan a patient QR and confirm identity before check-in.";
        return;
    }

    const departmentByRole = {
        DOCTOR: "CONSULTATION",
        RECEPTIONIST: "RECEPTION",
        XRAY: "XRAY",
        SCAN: "SCAN",
        PHARMACY: "PHARMACY"
    };
    const department = departmentByRole[currentRole];
    if (!department) {
        $("matchStatus").textContent =
            "This staff role cannot check in patients from this page.";
        return;
    }

    const button = $("checkInButton");
    button.disabled = true;
    button.textContent = "Checking in...";
    $("matchStatus").textContent =
        `Recording ${department.toLowerCase()} check-in...`;

    try {
        const journey = await apiRequest(API.checkIn, {
            method: "POST",
            body: JSON.stringify({
                qrToken: matchedQrToken,
                department
            })
        });
        $("matchStatus").textContent =
            `Patient checked in to ${journey.department}.`;
        $("scannerStatus").textContent =
            "Check-in saved to the patient journey.";
    } catch (error) {
        button.disabled = false;
        $("matchStatus").textContent =
            `Check-in failed: ${error.message}`;
    } finally {
        button.textContent = "Check in";
    }
}

/*  INITIALIZATION */

document.addEventListener("DOMContentLoaded", async () => {
    const startButton = $("startScanner");
    const stopButton = $("stopScanner");
    const cameraSelect = $("cameraSelect");
    const status = $("scannerStatus");

    if (
        !startButton ||
        !stopButton ||
        !cameraSelect ||
        !status
    ) {
        console.error(
            "Required QR Scanner elements are missing."
        );
        return;
    }

    startButton.disabled = true;

    try {
        initializeRole();
    } catch (error) {
        console.error(error);

        status.textContent =
            "Invalid staff role. Open the scanner from a staff sidebar.";
        return;
    }

    // Load role navigation and original CSS.
    const stylesPromise = loadNavigationStyles()
        .catch(error => {
            console.error(
                "Navigation CSS loading failed:",
                error
            );
        });

    try {
        const loaded = await loadNavigationComponents();

        if (loaded > 0) {
            initializeMobileSidebar();
        }
    } catch (error) {
        console.error(
            "Navigation loading failed:",
            error
        );
    }

    startButton.addEventListener(
        "click",
        startScanner
    );

    $("identityCheck").addEventListener("change", () => {
        $("confirmIdentityButton").disabled =
            !matchedPatient || !$("identityCheck").checked;
    });
    $("confirmIdentityButton").addEventListener(
        "click",
        confirmPatientIdentity
    );
    $("checkInButton").addEventListener(
        "click",
        checkInPatient
    );

    stopButton.addEventListener("click", () => {
        stopScanner();
        status.textContent = "Scanner stopped.";
    });

    cameraSelect.addEventListener(
        "change",
        async () => {
            if (scannerActive) {
                stopScanner();
                await startScanner();
            }
        }
    );

    try {
        await loadCameraDevices();
    } catch (error) {
        console.warn(
            "Camera devices unavailable:",
            error
        );
    }

    startButton.disabled = false;

    await stylesPromise;

    syncNavigationLayout();

    window.addEventListener(
        "resize",
        syncNavigationLayout
    );

    console.log(
        "Common Staff QR Scanner initialized:",
        currentRole
    );
});

/* CLEANUP */

window.addEventListener(
    "pagehide",
    stopScanner
);
