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


/* ======log_in.html====== */

const passwordInput = document.getElementById("password");
const togglePassword = document.getElementById("togglePassword");
const loginForm = document.getElementById("loginForm");
const feedback = document.getElementById("feedback");

togglePassword.addEventListener("click", () => {
  const isPassword = passwordInput.type === "password";
  passwordInput.type = isPassword ? "text" : "password";
  togglePassword.setAttribute("aria-label", isPassword ? "Hide password" : "Show password");
  togglePassword.textContent = isPassword ? "◉" : "◎";
});

loginForm.addEventListener("submit", (event) => {
  event.preventDefault();
  if (!loginForm.reportValidity()) return;
  feedback.textContent = "Demo only: patient sign-in form submitted. Connect this form to your authentication backend to log in securely.";
});

document.getElementById("forgotButton").addEventListener("click", () => {
  feedback.textContent = "Password recovery selected. Connect this action to your secure password-reset workflow.";
});

document.getElementById("otpButton").addEventListener("click", () => {
  feedback.textContent = "OTP verification selected. Connect this action to your SMS or email verification service.";
});

document.getElementById("registerButton").addEventListener("click", () => {
  feedback.textContent = "New patient registration selected. Connect this action to your patient registration page.";
});

document.getElementById("backButton").addEventListener("click", () => {
  if (window.history.length > 1) {
    window.history.back();
  } else {
    document.getElementById("home").scrollIntoView({ behavior: "smooth" });
  }
});


/*                                                  W.P.T.Dilshan                                               */

/* ======my_qr.html====== */

// ================= BACK BUTTON =================

function goBack() {
    window.history.back();
}


// ================= LOGIN BUTTON =================

function login() {
    alert("Login page");
}


// ================= COPY PATIENT ID =================

function copyPatientID() {

    const patientID = "MH-89241029";

    navigator.clipboard.writeText(patientID)
        .then(function() {
            alert("Patient ID copied: " + patientID);
        })
        .catch(function() {
            alert("Patient ID: " + patientID);
        });
}


// ================= GENERATE DEMO QR CODE =================

// This is a sample QR code, not a real medical pass.
// It contains no private medical records.

function generateQR() {

    if (typeof QRCode === "undefined") {
        document.getElementById("qrCode").textContent =
            "QR library could not load.";
        return;
    }

    new QRCode(document.getElementById("qrCode"), {
        text: "MEDI-HOUSE-DEMO-PASS",
        width: 220,
        height: 220,
        colorDark: "#102238",
        colorLight: "#ffffff",
        correctLevel: QRCode.CorrectLevel.H
    });
}


// ================= PRINT PASS =================

function printPass() {
    window.print();
}


// ================= DOWNLOAD QR =================

function downloadQR() {

    const qrContainer = document.getElementById("qrCode");

    const canvas = qrContainer.querySelector("canvas");
    const image = qrContainer.querySelector("img");

    let imageURL = "";

    if (canvas) {
        imageURL = canvas.toDataURL("image/png");
    } else if (image) {
        imageURL = image.src;
    }

    if (!imageURL) {
        alert("QR Code is not available.");
        return;
    }

    const link = document.createElement("a");

    link.href = imageURL;
    link.download = "Medi-House-Demo-QR.png";

    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
}


// ================= PAGE LOAD =================

window.addEventListener("DOMContentLoaded", function() {
    generateQR();
});


/* ======appointments.html====== */

// ================= BACK BUTTON =================

function goBack() {
    window.history.back();
}


// ================= LOGIN BUTTON =================

function login() {
    alert("Login page");
}


// ================= CALENDAR =================

const today = new Date();
today.setHours(0, 0, 0, 0);

let currentMonth = today.getMonth();
let currentYear = today.getFullYear();

let selectedDate = null;
let selectedTime = "";

const calendarMonth = document.getElementById("calendarMonth");
const calendarDays = document.getElementById("calendarDays");


// Format date as DD/MM/YYYY
function formatDate(date) {

    const day = String(date.getDate()).padStart(2, "0");
    const month = String(date.getMonth() + 1).padStart(2, "0");
    const year = date.getFullYear();

    return day + "/" + month + "/" + year;
}


// Display calendar
function renderCalendar() {

    calendarDays.innerHTML = "";

    const monthNames = [
        "January", "February", "March", "April",
        "May", "June", "July", "August",
        "September", "October", "November", "December"
    ];

    calendarMonth.textContent =
        monthNames[currentMonth] + " " + currentYear;

    // First weekday of month (Monday = 0)
    const firstDay = new Date(currentYear, currentMonth, 1);
    const startDay = (firstDay.getDay() + 6) % 7;

    // Number of days in month
    const daysInMonth =
        new Date(currentYear, currentMonth + 1, 0).getDate();

    // Empty spaces before first day
    for (let i = 0; i < startDay; i++) {

        const empty = document.createElement("span");
        empty.className = "empty-day";
        calendarDays.appendChild(empty);
    }

    // Create calendar dates
    for (let day = 1; day <= daysInMonth; day++) {

        const button = document.createElement("button");
        button.type = "button";
        button.textContent = day;

        const date = new Date(currentYear, currentMonth, day);

        // Disable past dates
        if (date < today) {
            button.disabled = true;
        }

        // Highlight selected date
        if (
            selectedDate &&
            date.getTime() === selectedDate.getTime()
        ) {
            button.classList.add("selected");
        }

        button.onclick = function() {
            selectDate(date);
        };

        calendarDays.appendChild(button);
    }
}


// Change month
function changeMonth(direction) {

    const newDate = new Date(
        currentYear,
        currentMonth + direction,
        1
    );

    // Do not allow previous months
    const firstCurrentMonth = new Date(
        today.getFullYear(),
        today.getMonth(),
        1
    );

    if (newDate < firstCurrentMonth) {
        return;
    }

    currentMonth = newDate.getMonth();
    currentYear = newDate.getFullYear();

    renderCalendar();
}


// Select date
function selectDate(date) {

    selectedDate = date;

    // Clear previous time when date changes
    selectedTime = "";

    document.querySelectorAll(".time-grid button")
        .forEach(function(button) {
            button.classList.remove("selected");
        });

    renderCalendar();
    updateSummary();
}


// ================= SELECT TIME =================

function selectTime(button, time) {

    if (!selectedDate) {
        alert("Please select a date first.");
        return;
    }

    selectedTime = time;

    document.querySelectorAll(".time-grid button")
        .forEach(function(item) {
            item.classList.remove("selected");
        });

    button.classList.add("selected");

    updateSummary();
}


// ================= APPOINTMENT SUMMARY =================

function updateSummary() {

    const summaryDate = document.getElementById("summaryDate");
    const summaryTime = document.getElementById("summaryTime");
    const summaryDoctor = document.getElementById("summaryDoctor");

    summaryDate.textContent = selectedDate
        ? formatDate(selectedDate)
        : "Not selected";

    summaryTime.textContent = selectedTime || "Not selected";

    const doctor = document.getElementById("doctorName").value;

    summaryDoctor.textContent = doctor
        ? "Doctor : " + doctor
        : "";
}


// Update summary when doctor changes
document.getElementById("doctorName")
    .addEventListener("change", updateSummary);


// ================= BOOK APPOINTMENT =================

document.getElementById("appointmentForm")
    .addEventListener("submit", function(event) {

        event.preventDefault();

        // Check date
        if (!selectedDate) {
            alert("Please select an appointment date.");
            return;
        }

        // Check time
        if (!selectedTime) {
            alert("Please select an appointment time.");
            return;
        }

        // Collect patient information
        const name = document.getElementById("patientName").value;
        const email = document.getElementById("email").value;
        const phone = document.getElementById("phone").value;
        const age = document.getElementById("age").value;
        const type = document.getElementById("appointmentType").value;
        const doctor = document.getElementById("doctorName").value;
        const notes = document.getElementById("notes").value;

        // Demo confirmation
        alert(
            "Appointment Details (Demo)\n\n" +
            "Patient: " + name + "\n" +
            "Email: " + email + "\n" +
            "Phone: " + phone + "\n" +
            "Age: " + age + "\n" +
            "Type: " + type + "\n" +
            "Doctor: " + doctor + "\n" +
            "Date: " + formatDate(selectedDate) + "\n" +
            "Time: " + selectedTime + "\n" +
            "Notes: " + (notes || "None") + "\n\n" +
            "This is a demo. No appointment has been saved."
        );

    });


// ================= INITIAL LOAD =================

renderCalendar();
updateSummary();


/* ======appointments_view.html====== */

// ================= BACK BUTTON =================

function goBack() {
    window.history.back();
}


// ================= LOGIN BUTTON =================

function login() {
    alert("Login page");
}


// ================= COPY PHONE NUMBER =================

function copyPhone() {
    copyText("0723647921", "Phone number");
}


// ================= COPY APPOINTMENT ID =================

function copyAppointmentID() {
    copyText("2023109728", "Appointment ID");
}


// ================= COPY FUNCTION =================

function copyText(text, label) {

    if (navigator.clipboard) {

        navigator.clipboard.writeText(text)
            .then(function() {
                alert(label + " copied successfully!");
            })
            .catch(function() {
                alert(label + ": " + text);
            });

    } else {
        alert(label + ": " + text);
    }
}


// ================= EMAIL DOCTOR =================

function emailDoctor() {

    window.location.href =
        "mailto:ayesha.fernando@gmail.com";
}


// ================= OPEN MAP =================

function openMap() {

    const location =
        "Wadduwa Clinic, Galle Road, Wadduwa, Sri Lanka";

    window.open(
        "https://www.google.com/maps/search/?api=1&query=" +
        encodeURIComponent(location),
        "_blank"
    );
}


// ================= RESCHEDULE APPOINTMENT =================

function rescheduleAppointment() {

    const confirmReschedule = confirm(
        "Do you want to reschedule this appointment?"
    );

    if (confirmReschedule) {

        // Open the booking page
        window.location.href = "appointment.html";
    }
}


// ================= CANCEL APPOINTMENT =================

function cancelAppointment() {

    const confirmCancel = confirm(
        "Are you sure you want to cancel this appointment?"
    );

    if (!confirmCancel) {
        return;
    }

    // Demo cancellation - no backend changes
    const status = document.getElementById("appointmentStatus");

    status.textContent = "● Cancelled";
    status.style.background = "#ffe8e8";
    status.style.color = "#d52222";
    status.style.borderColor = "#efb7b7";

    alert(
        "Appointment cancelled in this demo only. " +
        "No real appointment was changed."
    );
}


/* ======payments.html====== */

// ================= PAYMENT HISTORY DATA =================

// Sample data from the Figma design

const paymentHistoryData = [
    {
        invoice: "INV-2026-00172",
        date: "02 July 2026",
        amount: "LKR 5,000",
        status: "Paid"
    },
    {
        invoice: "INV-2026-00118",
        date: "06 Jan 2026",
        amount: "LKR 7,000",
        status: "Paid"
    },
    {
        invoice: "INV-2026-00079",
        date: "27 Dec 2025",
        amount: "LKR 2,000",
        status: "Paid"
    },
    {
        invoice: "INV-2025-00065",
        date: "15 Nov 2025",
        amount: "LKR 3,500",
        status: "Paid"
    },
    {
        invoice: "INV-2025-00042",
        date: "10 Oct 2025",
        amount: "LKR 1,800",
        status: "Paid"
    }
];


// ================= VARIABLES =================

let showAllPaymentHistory = false;


// ================= DISPLAY PAYMENT HISTORY =================

function displayPaymentHistory() {

    const container = document.getElementById("paymentHistory");

    container.innerHTML = "";

    const visiblePayments = showAllPaymentHistory
        ? paymentHistoryData
        : paymentHistoryData.slice(0, 3);

    visiblePayments.forEach(function(payment) {

        const item = document.createElement("div");

        item.className = "history-item";

        item.innerHTML = `
            <div>
                <strong>${payment.invoice}</strong>
                <small>${payment.date}</small>
            </div>

            <div class="history-amount">
                <strong>${payment.amount}</strong>
                <span>${payment.status}</span>
            </div>
        `;

        container.appendChild(item);
    });

}


// ================= VIEW MORE HISTORY =================

function toggleHistory() {

    showAllPaymentHistory = !showAllPaymentHistory;

    const button = document.getElementById("historyButton");

    button.textContent = showAllPaymentHistory
        ? "View Less History"
        : "View More History";

    displayPaymentHistory();
}


// ================= SELECT PAYMENT METHOD =================

const paymentOptions = document.querySelectorAll(".method-option");

paymentOptions.forEach(function(option) {

    option.addEventListener("click", function() {

        paymentOptions.forEach(function(item) {
            item.classList.remove("selected");
        });

        option.classList.add("selected");

        option.querySelector("input").checked = true;
    });

});


// ================= MAKE PAYMENT =================

function makePayment() {

    const selectedMethod = document.querySelector(
        'input[name="paymentMethod"]:checked'
    );

    if (!selectedMethod) {
        alert("Please select a payment method.");
        return;
    }

    const method = selectedMethod.value;

    if (method === "Cash") {

        alert(
            "Cash Payment Selected!\n\n" +
            "Amount: LKR 17,000.00\n\n" +
            "Please visit the clinic reception to complete your payment."
        );

    } else {

        alert(
            "Selected Payment Method: " + method +
            "\n\nAmount: LKR 17,000.00\n\n" +
            "Online payment gateway is not connected yet."
        );

    }
}


// ================= BACK BUTTON =================

function goBack() {
    window.history.back();
}


// ================= LOGIN BUTTON =================

function login() {
    alert("Login page");
}


// ================= INITIAL LOAD =================

displayPaymentHistory();


/*                                                T.A.D.Deshan                                               */


/* =========patient_profile.html=========== */

// ================= PRESCRIPTION DATA =================

// Sample data from the Figma design.

const prescribedMedicines = [
    {
        name: "Amoxicillin 500mg",
        dosage: "1 Capsule",
        frequency: "Every 8 hours",
        duration: "3 Days",
        instructions: "After meals"
    },
    {
        name: "Cetrazine",
        dosage: "1 Tablet",
        frequency: "Every 6 hours",
        duration: "3 Days",
        instructions: "After meals"
    },
    {
        name: "Paracetamol",
        dosage: "1 Tablet",
        frequency: "Once daily",
        duration: "5 Days",
        instructions: "At night"
    }
];


// ================= DISPLAY MEDICINES =================

function displayMedicines() {

    const table = document.getElementById("medicinesTable");

    table.innerHTML = "";

    prescribedMedicines.forEach(function(medicine) {

        const row = document.createElement("tr");

        const instructionClass =
            medicine.instructions === "At night"
                ? "instruction-badge night"
                : "instruction-badge";

        row.innerHTML = `
            <td>${medicine.name}</td>
            <td>${medicine.dosage}</td>
            <td>${medicine.frequency}</td>
            <td>${medicine.duration}</td>
            <td>
                <span class="${instructionClass}">
                    ${medicine.instructions}
                </span>
            </td>
        `;

        table.appendChild(row);
    });
}


// ================= BACK BUTTON =================

function goBack() {
    window.history.back();
}


// ================= LOGIN BUTTON =================

function login() {
    alert("Login page");
}


// ================= CONTACT CLINIC =================

function contactClinic() {

    const email = "support@medihouse.com";

    const subject = "Prescription Assistance";

    const message =
        "Hello MEDI HOUSE Team,\n\n" +
        "I need assistance regarding my prescription.\n\n" +
        "Prescription ID: RX-2026-089421\n\n" +
        "Thank you.";

    window.location.href =
        "mailto:" + email +
        "?subject=" + encodeURIComponent(subject) +
        "&body=" + encodeURIComponent(message);
}


// ================= INITIAL LOAD =================

displayMedicines();

/* ======profile.html====== */

// ================= PROFILE PAGE =================

// Demo profile information
// Saved data is kept only while this page remains open.

let savedProfileData = {};
let profilePhotoUrl = "";
let savedPhotoUrl = "";
let demoTwoFactorActive = true;


// ================= GET FORM DATA =================

function getProfileData() {

    return {
        fullName: document.getElementById("fullName").value,
        email: document.getElementById("email").value,
        phone: document.getElementById("phone").value,
        dob: document.getElementById("dob").value,
        gender: document.getElementById("gender").value,
        nationalId: document.getElementById("nationalId").value,
        address: document.getElementById("address").value
    };
}


// ================= UPDATE PROFILE AVATAR =================

function updateAvatar() {

    const name = document.getElementById("fullName").value.trim();

    const avatar = document.getElementById("profileAvatar");

    document.getElementById("displayName").textContent = name;

    const initials = name
        .split(/\s+/)
        .filter(Boolean)
        .map(function(word) {
            return word.charAt(0).toUpperCase();
        })
        .slice(0, 2)
        .join("");

    if (profilePhotoUrl) {

        avatar.style.backgroundImage = "url('" + profilePhotoUrl + "')";
        avatar.textContent = "";

    } else {

        avatar.style.backgroundImage = "none";
        avatar.textContent = initials || "SS";

    }
}


// ================= CHANGE PHOTO =================

function changePhoto(event) {

    const file = event.target.files[0];

    if (!file) {
        return;
    }

    if (!file.type.startsWith("image/")) {
        alert("Please select an image file.");
        return;
    }

    if (file.size > 2 * 1024 * 1024) {
        alert("Please select an image smaller than 2 MB.");
        return;
    }

    const reader = new FileReader();

    reader.onload = function() {

        profilePhotoUrl = reader.result;

        updateAvatar();
    };

    reader.readAsDataURL(file);
}


// ================= SAVE PROFILE =================

function saveProfile() {

    const form = document.getElementById("profileForm");

    if (!form.reportValidity()) {
        return;
    }

    savedProfileData = getProfileData();
    savedPhotoUrl = profilePhotoUrl;

    updateAvatar();

    document.getElementById("twoFactorPhone").textContent =
        savedProfileData.phone;

    alert("Profile changes saved for this demo session!");
}


// ================= DISCARD CHANGES =================

function discardChanges() {

    Object.keys(savedProfileData).forEach(function(key) {

        const input = document.getElementById(key);

        if (input) {
            input.value = savedProfileData[key];
        }
    });

    profilePhotoUrl = savedPhotoUrl;

    updateAvatar();

    alert("Unsaved changes discarded.");
}


// ================= CHANGE PASSWORD =================

function changePassword() {

    alert(
        "Change Password\n\n" +
        "This is a demo page.\n" +
        "Connect your backend authentication system " +
        "to securely update passwords."
    );
}


// ================= CONFIGURE 2FA =================

function configure2FA() {

    alert(
        "Two-Factor Authentication\n\n" +
        "SMS verification settings require " +
        "a connected authentication backend.\n\n" +
        "Current demo status: " +
        (demoTwoFactorActive ? "Active" : "Inactive")
    );
}


// ================= BACK BUTTON =================

function goBack() {
    window.history.back();
}


// ================= LOGIN BUTTON =================

function login() {
    alert("Login page");
}


// ================= INITIAL LOAD =================

savedProfileData = getProfileData();
updateAvatar();




//======================================================
                  // ACHINTHA//
//======================================================
//$=====================sign_up======================//$


// =====================================================
// 1. Select HTML Elements
// =====================================================

// Select all verification method buttons
const methods = document.querySelectorAll(".method");

// Select phone and email input rows
const phoneRow = document.getElementById("phoneRow");
const emailRow = document.getElementById("emailRow");

// Select contact labels and information messages
const contactLabel = document.getElementById("contactLabel");
const deliveryNote = document.getElementById("deliveryNote");
const contactHint = document.getElementById("contactHint");

// Select phone number and email input fields
const phone = document.getElementById("phone");
const email = document.getElementById("email");

// Select the element that displays the masked destination
const maskedDestination = document.getElementById("maskedDestination");

// Select the feedback message element
const feedback = document.getElementById("feedback");

// Store all six OTP input fields in an array
const otpDigits = [...document.querySelectorAll(".otp-digit")];

// Set the default verification method to phone
let method = "phone";

// Set the initial countdown time in seconds
let seconds = 48;


// =====================================================
// 2. Handle Phone and Email Verification Selection
// =====================================================

// Add a click event listener to each verification button
methods.forEach(button => button.addEventListener("click", () => {

  // Get the selected verification method
  method = button.dataset.method;

  // Activate the selected button and deactivate the others
  methods.forEach(item => {
    const selected = item === button;

    item.classList.toggle("active", selected);

    // Update the accessibility state of each button
    item.setAttribute("aria-selected", String(selected));
  });

  // Check whether the phone method is selected
  const usingPhone = method === "phone";

  // Display the appropriate input row
  phoneRow.classList.toggle("hidden", !usingPhone);
  emailRow.classList.toggle("hidden", usingPhone);

  // Make the selected input field required
  phone.required = usingPhone;
  email.required = !usingPhone;

  // Update the contact label based on the selected method
  contactLabel.innerHTML = usingPhone
    ? 'MOBILE NUMBER FOR SMS PASSCODE <em>*</em>'
    : 'PRIMARY EMAIL ADDRESS FOR VERIFICATION <em>*</em>';

  // Update the delivery information message
  deliveryNote.textContent = usingPhone
    ? "Instant Delivery Guaranteed"
    : "Secure Email Delivery";

  // Display the appropriate verification instructions
  contactHint.textContent = usingPhone
    ? "ⓘ  Standard operator SMS rates waived by Wadduwa Telehealth gateway."
    : "ⓘ  A secure verification code will be sent to your registered email address.";

  // Display the default masked phone number or email address
  maskedDestination.textContent = usingPhone
    ? "+94 77 •••• 567"
    : "your registered email";

  // Clear any previous feedback message
  feedback.textContent = "";
}));


// =====================================================
// 3. Handle OTP Input Fields
// =====================================================

// Add event listeners to all OTP input fields
otpDigits.forEach((input, index) => {

  // Handle user input in each OTP field
  input.addEventListener("input", () => {

    // Allow only one numeric digit in each field
    input.value = input.value.replace(/\D/g, "").slice(0, 1);

    // Move focus to the next field after entering a digit
    if (input.value && index < otpDigits.length - 1) {
      otpDigits[index + 1].focus();
    }
  });

  // Handle keyboard navigation between OTP fields
  input.addEventListener("keydown", event => {

    // Move to the previous field when Backspace is pressed
    // and the current field is empty
    if (event.key === "Backspace" && !input.value && index > 0) {
      otpDigits[index - 1].focus();
    }

    // Move to the previous field using the left arrow key
    if (event.key === "ArrowLeft" && index > 0) {
      otpDigits[index - 1].focus();
    }

    // Move to the next field using the right arrow key
    if (event.key === "ArrowRight" && index < otpDigits.length - 1) {
      otpDigits[index + 1].focus();
    }
  });

  // Handle pasting an OTP into the input fields
  input.addEventListener("paste", event => {

    // Extract up to six numeric digits from the clipboard
    const pasted = (event.clipboardData || window.clipboardData)
      .getData("text")
      .replace(/\D/g, "")
      .slice(0, 6);

    // Stop if the pasted content contains no digits
    if (!pasted) return;

    // Prevent the browser from performing its default paste action
    event.preventDefault();

    // Distribute the pasted digits across the OTP fields
    pasted.split("").forEach((digit, i) => {
      if (otpDigits[i]) otpDigits[i].value = digit;
    });

    // Move focus to the next available field
    otpDigits[Math.min(pasted.length, 5)].focus();
  });
});


// =====================================================
// 4. Update the Masked Phone Number or Email Address
// =====================================================

function updateDestination() {

  // Check whether phone verification is selected
  if (method === "phone") {

    // Extract only numeric digits from the phone number
    const digits = phone.value.replace(/\D/g, "");

    // Display the masked phone number when enough digits exist
    // Otherwise, display the default masked phone number
    maskedDestination.textContent = digits.length >= 4
      ? `+94 ${digits.slice(0, 2)} •••• ${digits.slice(-3)}`
      : "+94 77 •••• 567";

  } else {

    // Remove unnecessary spaces from the email address
    const value = email.value.trim();

    // Split the email address into its username and domain
    const parts = value.split("@");

    // Mask the username while keeping the email domain visible
    // Display a default message if the email format is invalid
    maskedDestination.textContent =
      parts.length === 2 && parts[0]
        ? `${parts[0].slice(0, 2)}•••@${parts[1]}`
        : "your registered email";
  }
}

// Update the masked destination whenever the phone number changes
phone.addEventListener("input", updateDestination);

// Update the masked destination whenever the email changes
email.addEventListener("input", updateDestination);


// =====================================================
// 5. Handle Editing Contact Details
// =====================================================

// Add a click event listener to the Edit Contact button
document.getElementById("editContact").addEventListener("click", () => {

  // Focus the input field for the selected verification method
  (method === "phone" ? phone : email).focus();

  // Display instructions for editing contact details
  feedback.textContent =
    "Edit your contact detail above, then continue with the verification code.";
});


// =====================================================
// 6. Start the OTP Countdown Timer
// =====================================================

function startCountdown() {

  // Reset the countdown to 48 seconds
  seconds = 48;

  // Select the countdown display element
  const countdown = document.getElementById("countdown");

  // Display the initial countdown value
  countdown.textContent = "00:48";

  // Decrease the countdown every second
  const timer = setInterval(() => {

    // Decrease the remaining time by one second
    seconds--;

    // Update the countdown display in MM:SS format
    countdown.textContent =
      `00:${String(Math.max(seconds, 0)).padStart(2, "0")}`;

    // Stop the timer when the countdown reaches zero
    if (seconds <= 0) clearInterval(timer);

  }, 1000); // Repeat every 1000 milliseconds (one second)
}

// Start the countdown when the script runs
startCountdown();


// =====================================================
// 7. Handle the Resend OTP Button
// =====================================================

// Add a click event listener to the Resend button
document.getElementById("resend").addEventListener("click", () => {

  // Display a demo message instead of sending a real OTP
  feedback.textContent =
    "Demo only: a new verification code would be sent using your selected verification method.";

  // Restart the countdown timer
  startCountdown();
});


// =====================================================
// 8. Handle Registration Form Submission
// =====================================================

// Add a submit event listener to the registration form
document.getElementById("registrationForm").addEventListener("submit", event => {

  // Prevent the form from reloading the page
  event.preventDefault();

  // Combine all six OTP digits into a single string
  const code = otpDigits.map(input => input.value).join("");

  // Validate the required HTML form fields
  if (!document.getElementById("registrationForm").reportValidity()) {
    return;
  }

  // Check whether all six OTP digits have been entered
  if (code.length !== 6) {

    // Display an error message if the OTP is incomplete
    feedback.textContent =
      "Please enter all 6 digits of your verification code.";

    // Focus the first empty OTP field
    otpDigits.find(input => !input.value)?.focus();

    // Stop the submission process
    return;
  }

  // Check whether the user has accepted the consent checkbox
  if (!document.getElementById("consent").checked) return;

  // Display a demo registration completion message
  // A backend is required to verify the OTP and create an account
  feedback.textContent =
    "Demo only: registration form completed. Connect an authentication backend to validate the OTP and create the patient account securely.";
});


// =====================================================
// 9. Handle the Top Login Button
// =====================================================

// Add a click event listener to the top Login button
document.getElementById("loginTop").addEventListener("click", () => {

  // Display a message indicating that sign-in was selected
  feedback.textContent =
    "Sign-in selected. Connect this button to your patient portal login page.";

  // Smoothly scroll to the registration card
  document.querySelector(".register-card").scrollIntoView({
    behavior: "smooth",
    block: "start"
  });
});


// =====================================================
// 10. Handle the Patient Portal Sign-In Button
// =====================================================

// Add a click event listener to the Sign In button
document.getElementById("signIn").addEventListener("click", () => {

  // Display a message indicating that sign-in was selected
  // Connect this action to the actual login page
  feedback.textContent =
    "Patient portal sign-in selected. Link this action to your login page.";
});


// =====================================================
// 11. Handle the Back Button
// =====================================================

// Add a click event listener to the Back button
document.getElementById("backButton").addEventListener("click", () => {

  // Navigate to the previous page if browser history exists
  if (window.history.length > 1) {
    window.history.back();
  }

  // Otherwise, scroll to the Home section
  else {
    document.getElementById("home").scrollIntoView({
      behavior: "smooth"
    });
  }
});




//======================================================
                  // ACHINTHA//
//======================================================
//$=====================channel_status======================//$

/* ==========================================================
   Chanel Status Page JavaScript
   Separated from script(1).js; section comments retained.
   Include this file only on the matching HTML page.
   ========================================================== */

// ================= BACK BUTTON =================

function goBack() {
    window.history.back();
}


// ================= LOGIN BUTTON =================

function login() {
    alert("Login page");
}


// ================= CONTACT SUPPORT =================

function contactSupport() {

    const email = "support@medihouse.com";

    const subject = "Channel Status Support";

    const message =
        "Hello MEDI HOUSE Support Team,\n\n" +
        "I need assistance regarding my channel status.\n\n" +
        "Appointment Number: APP-2026-0821-14\n\n" +
        "Thank you.";

    // Open email application
    window.location.href =
        "mailto:" + email +
        "?subject=" + encodeURIComponent(subject) +
        "&body=" + encodeURIComponent(message);
}




//======================================================
                  // ACHINTHA//
//======================================================
//$=====================doctors======================//$


// ================= DOCTOR DETAILS =================

const doctors = [
    {
        name: "Dr. Ayesha Fernando",
        specialty: "General Physician",
        experience: "12+ Years Experience",
        location: "Colombo",
        image: "images/doctor1.jpg"
    },
    {
        name: "Dr. Kavinda Perera",
        specialty: "Cardiologist",
        experience: "18+ Years Experience",
        location: "Colombo",
        image: "images/doctor2.jpg"
    },
    {
        name: "Dr. Nethmi Gunawardana",
        specialty: "Orthopedic Surgeon",
        experience: "15+ Years Experience",
        location: "Galle",
        image: "images/doctor3.jpg"
    },
    {
        name: "Dr. Dineth Silva",
        specialty: "Dermatologist",
        experience: "10+ Years Experience",
        location: "Kandy",
        image: "images/doctor4.jpg"
    },
    {
        name: "Dr. Chamodi Weerasinghe",
        specialty: "Paediatrician",
        experience: "9+ Years Experience",
        location: "Colombo",
        image: "images/doctor5.jpg"
    },
    {
        name: "Dr. Shalini De Silva",
        specialty: "Gynecologist",
        experience: "14+ Years Experience",
        location: "Mount Lavinia",
        image: "images/doctor6.jpg"
    }
];


// ================= DISPLAY DOCTORS =================

let currentPage = 1;
const doctorsPerPage = 6;

function displayDoctors() {

    const grid = document.getElementById("doctorsGrid");

    grid.innerHTML = "";

    // Select doctors for current page
    const start = (currentPage - 1) * doctorsPerPage;
    const end = start + doctorsPerPage;

    const pageDoctors = doctors.slice(start, end);

    // Create each doctor card
    pageDoctors.forEach((doctor, index) => {

        const doctorIndex = start + index;

        grid.innerHTML += `
            <div class="doctor-card">

                <div class="doctor-content">

                    <img
                        src="${doctor.image}"
                        alt="${doctor.name}"
                        class="doctor-photo"
                    >

                    <div class="doctor-details">

                        <h2>${doctor.name}</h2>

                        <p class="specialty">
                            ${doctor.specialty}
                        </p>

                        <p class="experience">
                            ◷ ${doctor.experience}
                        </p>

                        <p class="location">
                            ♧ ${doctor.location}
                        </p>

                    </div>

                </div>

                <div class="doctor-actions">

                    <button class="profile-btn"
                        onclick="viewProfile(${doctorIndex})">
                        ♙ View Profile
                    </button>

                    <button class="book-btn"
                        onclick="bookAppointment(${doctorIndex})">
                        ▣ Book Appointment
                    </button>

                </div>

            </div>
        `;
    });

    // Highlight selected page
    document.querySelectorAll(".page-number").forEach(button => {

        button.classList.remove("active");

        if (Number(button.textContent) === currentPage) {
            button.classList.add("active");
        }

    });
}


// ================= PAGINATION =================

function changePage(page) {

    const totalPages = Math.ceil(doctors.length / doctorsPerPage);

    if (page >= 1 && page <= totalPages) {
        currentPage = page;
        displayDoctors();
    }
}

function nextPage() {
    changePage(currentPage + 1);
}

function previousPage() {
    changePage(currentPage - 1);
}


// ================= VIEW PROFILE =================

function viewProfile(index) {

    const doctor = doctors[index];

    alert("View Profile: " + doctor.name);

    // Add profile page navigation here later
}


// ================= BOOK APPOINTMENT =================

function bookAppointment(index) {

    const doctor = doctors[index];

    alert("Book Appointment with " + doctor.name);

    // Add booking page navigation here later
}


// ================= BACK BUTTON =================

function goBack() {
    window.history.back();
}


// ================= LOGIN BUTTON =================

function login() {
    alert("Login page");
}


// Display doctors when page loads
displayDoctors();





//======================================================
                  // ACHINTHA//
//======================================================
//$==================doctor_profile===================//$


/* ==========================================================
   Doctor Profile Page JavaScript
   Separated from script(1).js; section comments retained.
   Include this file only on the matching HTML page.
   ========================================================== */

// ================= BACK BUTTON =================

function goBack() {
    window.history.back();
}


// ================= LOGIN BUTTON =================

function login() {
    alert("Login page");
}


// ================= BOOK APPOINTMENT =================

function bookAppointment() {

    const doctorName = "Dr. Ayesha Fernando";

    alert("Book Appointment with " + doctorName);

    // When booking page is ready, replace alert with:
    // window.location.href = "appointment.html";
}





//======================================================
                  // ACHINTHA//
//======================================================
//$=====================services======================//$


/* ==========================================================
   Services Page JavaScript
   Separated from script(1).js; section comments retained.
   Include this file only on the matching HTML page.
   ========================================================== */

// ================= BACK BUTTON =================

function goBack() {
    window.history.back();
}


// ================= LOGIN BUTTON =================

function login() {
    alert("Login page");
}


// ================= BOOK APPOINTMENT =================

function bookAppointment() {

    alert("Book Appointment - Laboratory Services");

    // When booking page is ready, replace alert with:
    // window.location.href = "appointment.html";
}

