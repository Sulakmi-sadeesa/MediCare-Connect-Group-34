
/* SIDEBAR ELEMENTS */

const sidebar =
    document.getElementById("sidebar");

const sidebarOverlay =
    document.getElementById("sidebarOverlay");

const logoToggle =
    document.getElementById("logoToggle");

const sidebarClose =
    document.getElementById("sidebarClose");


/* OPEN SIDEBAR */

function openSidebar() {

    sidebar.classList.add("open");

    document.body.classList.add("sidebar-open");

    logoToggle.setAttribute("aria-expanded", "true");

    if (window.innerWidth <= 1000) {

        sidebarOverlay.classList.add("show");

    }

}


/* CLOSE SIDEBAR */

function closeSidebar() {

    sidebar.classList.remove("open");

    document.body.classList.remove("sidebar-open");

    sidebarOverlay.classList.remove("show");

    logoToggle.setAttribute("aria-expanded", "false");

}


/*  TOGGLE SIDEBAR */

function toggleSidebar() {

    if (sidebar.classList.contains("open")) {

        closeSidebar();

    } else {

        openSidebar();

    }

}


/* LOGO CLICK */

logoToggle.addEventListener("click", function () {

    toggleSidebar();

});


/*  SIDEBAR CLOSE BUTTON */

sidebarClose.addEventListener("click", function () {

    closeSidebar();

});


/* OVERLAY CLICK */

sidebarOverlay.addEventListener("click", function () {

    closeSidebar();

});


/* ESCAPE KEY */

document.addEventListener("keydown", function (event) {

    if (event.key === "Escape") {

        closeSidebar();

    }

});


/* WINDOW RESIZE */

window.addEventListener("resize", function () {

    if (window.innerWidth > 1000) {

        sidebarOverlay.classList.remove("show");

    } else if (sidebar.classList.contains("open")) {

        sidebarOverlay.classList.add("show");

    }

});


/*  QR CODE GENERATION */

const qrContainer =
    document.getElementById("qrcode");

const patientId =
    document.getElementById("patientId");


// DEMO IDENTIFIER
const patientID = "MH-89241029";

// A real medical QR should contain only a secure
// reference or short-lived token, not medical records.
const qrData = "MEDICARE-CONNECT-DEMO:" + patientID;


/* GENERATE QR */

function generateQR() {

    if (typeof QRCode === "undefined") {

        qrContainer.textContent =
            "QR library could not be loaded.";

        return;

    }

    qrContainer.innerHTML = "";

    new QRCode(qrContainer, {

        text: qrData,

        width: 210,

        height: 210,

        colorDark: "#0d1e36",

        colorLight: "#ffffff",

        correctLevel: QRCode.CorrectLevel.H

    });

}


/*  COPY PATIENT ID */

async function copyPatientID() {

    try {

        await navigator.clipboard.writeText(patientID);

        alert("Patient ID copied: " + patientID);

    } catch (error) {

        // Fallback for browsers without clipboard access
        const temp = document.createElement("textarea");

        temp.value = patientID;

        temp.style.position = "fixed";
        temp.style.opacity = "0";

        document.body.appendChild(temp);

        temp.select();

        const copied = document.execCommand("copy");

        temp.remove();

        if (copied) {

            alert("Patient ID copied: " + patientID);

        } else {

            alert("Patient ID: " + patientID);

        }

    }

}


/*  DOWNLOAD QR CODE */

function downloadQR() {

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

    const ctx = downloadCanvas.getContext("2d");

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

        const link = document.createElement("a");

        link.download = "Medicare_Connect_QR.png";

        link.href =
            downloadCanvas.toDataURL("image/png");

        document.body.appendChild(link);

        link.click();

        link.remove();

    }


    if (canvas) {

        saveImage(canvas);

    } else if (image && image.complete) {

        saveImage(image);

    } else if (image) {

        image.addEventListener("load", function () {

            saveImage(image);

        }, { once: true });

    }

}


/*  PRINT DIGITAL PASS */

function printPass() {

    window.print();

}


/* UPDATE TIME */

function updateLastUpdated() {

    const updatedElement =
        document.getElementById("lastUpdated");

    const now = new Date();

    const time = now.toLocaleTimeString("en-US", {

        hour: "2-digit",

        minute: "2-digit",

        hour12: true

    });

    updatedElement.textContent =
        "Today, " + time + " (Demo QR)";

}


/* INITIALIZE PAGE */

document.addEventListener("DOMContentLoaded", function () {

    // Sidebar must be closed on page load

    closeSidebar();


    // Generate QR code

    generateQR();


    // Update displayed time

    updateLastUpdated();

});
