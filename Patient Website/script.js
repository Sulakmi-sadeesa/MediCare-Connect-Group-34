/*                                                  K.K.S.Sadeesa                                               */

/* index.html */

// IMAGE SLIDER 

const slides = document.querySelectorAll(".hero-slide");
const dots = document.querySelectorAll("#sliderDots button");

let currentSlide = 0;

function showSlide(index) {
    if (slides.length === 0) return;

    currentSlide = (index + slides.length) % slides.length;

    slides.forEach(function(slide, i) {
        slide.classList.toggle("active", i === currentSlide);
    });

    dots.forEach(function(dot, i) {
        dot.classList.toggle("active", i === currentSlide);
    });
}

function changeSlide(direction) {
    showSlide(currentSlide + direction);
}

// Automatically change the image every 5 seconds
setInterval(function() {
    changeSlide(1);
}, 5000);


// MOBILE MENU 

const menuBtn = document.getElementById("menuBtn");
const navLinks = document.getElementById("navLinks");

menuBtn.addEventListener("click", function() {
    const isOpen = navLinks.classList.toggle("open");

    menuBtn.textContent = isOpen ? "✕" : "☰";
    menuBtn.setAttribute("aria-expanded", String(isOpen));
});

// Close menu when a navigation link is clicked
document.querySelectorAll(".nav-links a").forEach(function(link) {
    link.addEventListener("click", function() {
        navLinks.classList.remove("open");
        menuBtn.textContent = "☰";
        menuBtn.setAttribute("aria-expanded", "false");
    });
});


// ACTIVE NAVIGATION 

const navItems = document.querySelectorAll(".nav-links a");

navItems.forEach(function(link) {
    link.addEventListener("click", function() {
        navItems.forEach(function(item) {
            item.classList.remove("active");
        });

        link.classList.add("active");
    });
});


/* about.html */

// BACK BUTTON 

function goBack() {
    if (window.history.length > 1) {
        window.history.back();
    } else {
        window.location.href = "index.html";
    }
}


// MOBILE MENU 

const aboutMenuBtn = document.getElementById("menuBtn");
const aboutNavLinks = document.getElementById("navLinks");

aboutMenuBtn.addEventListener("click", function() {
    const isOpen = aboutNavLinks.classList.toggle("open");

    aboutMenuBtn.textContent = isOpen ? "✕" : "☰";
    aboutMenuBtn.setAttribute("aria-expanded", String(isOpen));
});


// CLOSE MENU 

document.querySelectorAll("#navLinks a").forEach(function(link) {
    link.addEventListener("click", function() {
        aboutNavLinks.classList.remove("open");
        aboutMenuBtn.textContent = "☰";
        aboutMenuBtn.setAttribute("aria-expanded", "false");
    });
});


/* dashboard.html */

// BACK BUTTON 

function goBack() {
    window.history.back();
}


// LOGIN BUTTON 

function login() {
    alert("Login page");
}


// QR CODE 

function viewQR() {
    alert("Opening Patient QR Page");

    // window.location.href = "my-qr.html";
}


// APPOINTMENTS 

function viewAllAppointments() {
    alert("Opening All Appointments");
}

function viewAppointment() {
    alert("Opening Appointment Details");
}

function bookAppointment() {
    alert("Opening Book Appointment Page");
}


// REMINDERS 

function viewReminders() {
    alert("Opening All Reminders");
}


// REPORTS 

function viewReports() {
    alert("Opening Medical Reports");
}

function downloadReport(reportName) {
    alert("Download requested: " + reportName);
    // Connect the real report file URL here.
}


// AI CHAT 

function selectQuestion(button) {

    const question = button.textContent.trim();

    document.getElementById("chatInput").value = question;
    document.getElementById("chatInput").focus();
}


function sendMessage() {

    const input = document.getElementById("chatInput");
    const message = input.value.trim();

    if (message === "") {
        alert("Please type a message.");
        return;
    }

    const chat = document.getElementById("miniChat");

    // Create user message
    const userMessage = document.createElement("div");

    userMessage.className = "mini-message user-chat";
    userMessage.textContent = message;

    chat.appendChild(userMessage);

    // Clear input
    input.value = "";

    // Demo AI response
    const aiMessage = document.createElement("div");

    aiMessage.className = "mini-message";
    aiMessage.textContent =
        "This is a demo response from Medi AI. " +
        "Please connect the AI backend for real answers.";

    chat.appendChild(aiMessage);

    // Scroll to latest message
    chat.scrollTop = chat.scrollHeight;
}


// ENTER KEY 

document.getElementById("chatInput").addEventListener(
    "keydown",
    function(event) {

        if (event.key === "Enter") {
            event.preventDefault();
            sendMessage();
        }

    }
);


/* medical_report.html */

// ================= SAMPLE REPORT DATA =================

const reports = [
    { id: 1, name: "X-Ray Report", date: "12 August 2026", doctor: "Dr. Perera", status: "Ready", category: "X-ray Reports", file: "" },
    { id: 2, name: "Blood Test Report", date: "12 August 2026", doctor: "Dr. Perera", status: "Ready", category: "Laboratory Reports", file: "" },
    { id: 3, name: "CT Scan Report", date: "12 August 2026", doctor: "Dr. Perera", status: "Pending", category: "Scan Reports", file: "" },
    { id: 4, name: "Dental Checkup Report", date: "12 August 2026", doctor: "Dr. Perera", status: "Ready", category: "Dental Reports", file: "" },
    { id: 5, name: "Cholesterol Report", date: "10 August 2026", doctor: "Dr. Silva", status: "Ready", category: "Laboratory Reports", file: "" },
    { id: 6, name: "MRI Scan Report", date: "09 August 2026", doctor: "Dr. Fernando", status: "Pending", category: "Scan Reports", file: "" },
    { id: 7, name: "Blood Sugar Report", date: "08 August 2026", doctor: "Dr. Perera", status: "Ready", category: "Laboratory Reports", file: "" },
    { id: 8, name: "Dental X-Ray Report", date: "07 August 2026", doctor: "Dr. Silva", status: "Ready", category: "Dental Reports", file: "" },
    { id: 9, name: "ECG Report", date: "06 August 2026", doctor: "Dr. Fernando", status: "Ready", category: "Other Medical Reports", file: "" },
    { id: 10, name: "Urine Test Report", date: "05 August 2026", doctor: "Dr. Perera", status: "Ready", category: "Laboratory Reports", file: "" },
    { id: 11, name: "Chest X-Ray Report", date: "04 August 2026", doctor: "Dr. Silva", status: "Ready", category: "X-ray Reports", file: "" },
    { id: 12, name: "Liver Function Report", date: "03 August 2026", doctor: "Dr. Fernando", status: "Pending", category: "Laboratory Reports", file: "" },
    { id: 13, name: "Kidney Function Report", date: "02 August 2026", doctor: "Dr. Perera", status: "Ready", category: "Laboratory Reports", file: "" },
    { id: 14, name: "Ultrasound Scan Report", date: "01 August 2026", doctor: "Dr. Silva", status: "Ready", category: "Scan Reports", file: "" },
    { id: 15, name: "Thyroid Test Report", date: "30 July 2026", doctor: "Dr. Fernando", status: "Ready", category: "Laboratory Reports", file: "" },
    { id: 16, name: "Dental Cleaning Report", date: "28 July 2026", doctor: "Dr. Silva", status: "Ready", category: "Dental Reports", file: "" },
    { id: 17, name: "Full Blood Count Report", date: "25 July 2026", doctor: "Dr. Perera", status: "Ready", category: "Laboratory Reports", file: "" },
    { id: 18, name: "Medical Examination Report", date: "20 July 2026", doctor: "Dr. Fernando", status: "Pending", category: "Other Medical Reports", file: "" }
];


// VARIABLES

let selectedCategory = "Laboratory Reports";
let medicalcurrentPage = 1;
const reportsPerPage = 4;


// BACK BUTTON 

function goBack() {
    window.history.back();
}


// LOGIN BUTTON 

function login() {
    alert("Login page");
}


// CATEGORY FILTER 

function filterCategory(category, button) {

    selectedCategory = category;
    currentPage = 1;

    document.querySelectorAll(".category-btn").forEach(function(btn) {
        btn.classList.remove("active");
    });

    button.classList.add("active");

    displayReports();
}


// SEARCH REPORTS 

function searchReports() {
    currentPage = 1;
    displayReports();
}


// STATUS FILTER

function applyFilters() {
    currentPage = 1;
    displayReports();
}


// FILTER DATA 

function getFilteredReports() {

    const searchText = document.getElementById("searchInput")
        .value.toLowerCase().trim();

    const selectedStatus = document.getElementById("statusFilter").value;

    return reports.filter(function(report) {

        // Category filtering
        const matchCategory =
            selectedCategory === "All" ||
            report.category === selectedCategory;

        // Search filtering
        const matchSearch =
            report.name.toLowerCase().includes(searchText) ||
            report.doctor.toLowerCase().includes(searchText);

        // Status filtering
        const matchStatus =
            selectedStatus === "All" ||
            report.status === selectedStatus;

        return matchCategory && matchSearch && matchStatus;
    });
}


// DISPLAY REPORTS 

function displayReports() {

    const filteredReports = getFilteredReports();

    const table = document.getElementById("reportsTable");

    table.innerHTML = "";

    const startIndex = (currentPage - 1) * reportsPerPage;
    const endIndex = startIndex + reportsPerPage;

    const currentReports = filteredReports.slice(startIndex, endIndex);

    if (currentReports.length === 0) {

        table.innerHTML = `
            <tr>
                <td colspan="5" style="text-align:center; padding:35px;">
                    No reports found.
                </td>
            </tr>
        `;

    } else {

        currentReports.forEach(function(report) {

            const statusClass = report.status === "Ready"
                ? "status-ready"
                : "status-pending";

            const row = document.createElement("tr");

            row.innerHTML = `
                <td>
                    <div class="report-name">
                        <span class="pdf-icon">PDF</span>
                        <strong>${report.name}</strong>
                    </div>
                </td>

                <td>${report.date}</td>

                <td>${report.doctor}</td>

                <td>
                    <span class="status-badge ${statusClass}">
                        ● ${report.status}
                    </span>
                </td>

                <td>
                    <div class="action-buttons">
                        <button onclick="viewReport(${report.id})">
                            ◉ View
                        </button>

                        <button onclick="downloadReport(${report.id})"
                            ${report.status === "Pending" ? "disabled" : ""}>
                            ⇩ Download
                        </button>
                    </div>
                </td>
            `;

            table.appendChild(row);
        });
    }

    // Update report count
    const total = filteredReports.length;
    const first = total === 0 ? 0 : startIndex + 1;
    const last = Math.min(endIndex, total);

    document.getElementById("reportCount").textContent =
        "Showing " + first + " to " + last +
        " of " + total + " reports";

    renderPagination(total);
}


// PAGINATION 

function renderPagination(totalReports) {

    const pagination = document.getElementById("pagination");

    pagination.innerHTML = "";

    const totalPages = Math.ceil(totalReports / reportsPerPage);

    // Previous button
    const previous = document.createElement("button");
    previous.textContent = "‹";
    previous.disabled = currentPage === 1;

    previous.onclick = function() {
        changePage(currentPage - 1);
    };

    pagination.appendChild(previous);

    // Page number buttons
    for (let page = 1; page <= totalPages; page++) {

        const button = document.createElement("button");

        button.textContent = page;

        if (page === currentPage) {
            button.classList.add("active");
        }

        button.onclick = function() {
            changePage(page);
        };

        pagination.appendChild(button);
    }

    // Next button
    const next = document.createElement("button");
    next.textContent = "›";
    next.disabled = currentPage >= totalPages;

    next.onclick = function() {
        changePage(currentPage + 1);
    };

    pagination.appendChild(next);
}


// CHANGE PAGE 

function changePage(page) {
    currentPage = page;
    displayReports();
}


// VIEW REPORT 

function viewReport(id) {

    const report = reports.find(function(item) {
        return item.id === id;
    });

    if (!report) {
        return;
    }

    if (report.status === "Pending") {
        alert("This report is still pending.");
        return;
    }

    if (!report.file) {
        alert("Demo report: " + report.name +
              "\nNo PDF file has been connected yet.");
        return;
    }

    window.open(report.file, "_blank", "noopener");
}


// DOWNLOAD REPORT 

function downloadReport(id) {

    const report = reports.find(function(item) {
        return item.id === id;
    });

    if (!report || report.status !== "Ready") {
        alert("This report is not ready for download.");
        return;
    }

    if (!report.file) {
        alert("No PDF file has been connected for this demo report.");
        return;
    }

    const link = document.createElement("a");
    link.href = report.file;
    link.download = report.name.replaceAll(" ", "-") + ".pdf";

    document.body.appendChild(link);
    link.click();
    link.remove();
}


// INITIAL LOAD 

displayReports();
