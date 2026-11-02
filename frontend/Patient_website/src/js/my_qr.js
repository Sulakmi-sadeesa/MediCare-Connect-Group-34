const API_BASE_URL = "http://localhost:8080";

// ----------------------------------------
// 1. SIDEBAR
// ----------------------------------------

const sidebar = document.getElementById("sidebar");
const sidebarOverlay = document.getElementById("sidebarOverlay");
const logoToggle = document.getElementById("logoToggle");
const sidebarClose = document.getElementById("sidebarClose");

function openSidebar() {
    if (!sidebar) return;

    sidebar.classList.add("open");
    document.body.classList.add("sidebar-open");

    if (logoToggle) {
        logoToggle.setAttribute("aria-expanded", "true");
    }

    if (sidebarOverlay && window.innerWidth <= 1000) {
        sidebarOverlay.classList.add("show");
    }
}

function closeSidebar() {
    if (sidebar) sidebar.classList.remove("open");

    document.body.classList.remove("sidebar-open");

    if (sidebarOverlay) {
        sidebarOverlay.classList.remove("show");
    }

    if (logoToggle) {
        logoToggle.setAttribute("aria-expanded", "false");
    }
}

function toggleSidebar() {
    if (sidebar && sidebar.classList.contains("open")) {
        closeSidebar();
    } else {
        openSidebar();
    }
}

if (logoToggle) {
    logoToggle.addEventListener("click", toggleSidebar);
}

if (sidebarClose) {
    sidebarClose.addEventListener("click", closeSidebar);
}

if (sidebarOverlay) {
    sidebarOverlay.addEventListener("click", closeSidebar);
}

document.addEventListener("keydown", function (event) {
    if (event.key === "Escape") {
        closeSidebar();
    }
});

window.addEventListener("resize", function () {
    if (!sidebarOverlay || !sidebar) return;

    if (window.innerWidth > 1000) {
        sidebarOverlay.classList.remove("show");
    } else if (sidebar.classList.contains("open")) {
        sidebarOverlay.classList.add("show");
    }
});

// ----------------------------------------
// 2. QR ELEMENTS AND STATE
// ----------------------------------------

const qrContainer = document.getElementById("qrcode");
const patientIdElement = document.getElementById("patientId");
const lastUpdatedElement = document.getElementById("lastUpdated");

let currentQrToken = null;
let currentPatientId = null;

// ----------------------------------------
// 3. DISPLAY QR STATUS
// ----------------------------------------

function showQrStatus(message) {
    if (!qrContainer) return;

    qrContainer.innerHTML = "";
    qrContainer.textContent = message;
}

// ----------------------------------------
// 4. GENERATE QR IMAGE
// ----------------------------------------

function generateQR(token) {
    if (!qrContainer) return false;

    if (typeof QRCode === "undefined") {
        showQrStatus("QR library could not be loaded.");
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

// ----------------------------------------
// 5. UPDATE DISPLAYED TIME
// ----------------------------------------

function updateLastUpdated() {
    if (!lastUpdatedElement) return;

    const now = new Date();

    const time = now.toLocaleTimeString("en-US", {
        hour: "2-digit",
        minute: "2-digit",
        hour12: true
    });

    lastUpdatedElement.textContent = "Today, " + time;
}

// ----------------------------------------
// 6. FETCH REAL QR FROM BACKEND
// ----------------------------------------

async function loadPatientQR() {
    if (!qrContainer) return;

    const token = sessionStorage.getItem("medicare_token");
    const savedUser = sessionStorage.getItem("medicare_user");

    currentQrToken = null;
    currentPatientId = null;

    if (!token) {
        showQrStatus("Please log in to view your QR code.");
        return;
    }

    if (savedUser) {
        try {
            const user = JSON.parse(savedUser);

            if (user.role !== "PATIENT") {
                showQrStatus("Patient access required.");
                return;
            }

            currentPatientId = user.userId;

            if (patientIdElement && currentPatientId != null) {
                patientIdElement.textContent =
                    "User ID: " + currentPatientId;
            }
        } catch (error) {
            console.warn("Saved user details are invalid.");
        }
    }

    showQrStatus("Loading your secure QR code...");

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
            sessionStorage.removeItem("medicare_token");
            sessionStorage.removeItem("medicare_user");

            showQrStatus(
                "Your login session has expired. Please log in again."
            );
            return;
        }

        if (response.status === 403) {
            showQrStatus(
                "You do not have permission to access this QR code."
            );
            return;
        }

        if (!response.ok) {
            throw new Error("QR request failed.");
        }

        const data = await response.json();

        if (
            typeof data.qrToken !== "string" ||
            !data.qrToken.trim()
        ) {
            throw new Error("QR token was not returned.");
        }

        const generated = generateQR(data.qrToken);

        if (!generated) return;

        currentQrToken = data.qrToken;
        updateLastUpdated();

    } catch (error) {
        console.error("QR loading error:", error.message);

        showQrStatus(
            "Unable to load QR code. Please check your connection."
        );
    }
}

// ----------------------------------------
// 7. COPY PATIENT IDENTIFIER
// ----------------------------------------

async function copyPatientID() {
    if (currentPatientId == null) {
        alert("Patient identifier is not available.");
        return;
    }

    const text = String(currentPatientId);

    try {
        await navigator.clipboard.writeText(text);
        alert("User ID copied.");
    } catch (error) {
        const temp = document.createElement("textarea");

        temp.value = text;
        temp.style.position = "fixed";
        temp.style.opacity = "0";

        document.body.appendChild(temp);
        temp.select();

        const copied = document.execCommand("copy");
        temp.remove();

        alert(copied ? "User ID copied." : "Unable to copy User ID.");
    }
}

// ----------------------------------------
// 8. DOWNLOAD QR CODE
// ----------------------------------------

function downloadQR() {
    if (!currentQrToken || !qrContainer) {
        alert("QR code is not ready.");
        return;
    }

    const canvas = qrContainer.querySelector("canvas");
    const image = qrContainer.querySelector("img");

    if (!canvas && !image) {
        alert("QR code is not ready.");
        return;
    }

    const downloadCanvas = document.createElement("canvas");

    downloadCanvas.width = 600;
    downloadCanvas.height = 600;

    const ctx = downloadCanvas.getContext("2d");

    ctx.fillStyle = "#ffffff";
    ctx.fillRect(0, 0, 600, 600);

    function saveImage(source) {
        ctx.imageSmoothingEnabled = false;

        ctx.drawImage(source, 40, 40, 520, 520);

        const link = document.createElement("a");

        link.download = "Medicare_Connect_QR.png";
        link.href = downloadCanvas.toDataURL("image/png");

        document.body.appendChild(link);
        link.click();
        link.remove();
    }

    if (canvas) {
        saveImage(canvas);
    } else if (image && image.complete && image.naturalWidth > 0) {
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

// ----------------------------------------
// 9. PRINT DIGITAL PASS
// ----------------------------------------

function printPass() {
    if (!currentQrToken) {
        alert("Please load your QR code before printing.");
        return;
    }

    window.print();
}

// ----------------------------------------
// 10. INITIALIZE PAGE
// ----------------------------------------

document.addEventListener("DOMContentLoaded", function () {
    closeSidebar();
    loadPatientQR();
});
