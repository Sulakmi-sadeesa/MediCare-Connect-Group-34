
// =====================================
// MEDICARE CONNECT - PATIENT HISTORY
// Frontend demonstration data
// =====================================

const historyRecords = [
    {
        id: "APP-2026-1208-05",
        date: "2026-12-08",
        time: "09:30",
        type: "appointment",
        title: "Appointment scheduled",
        description: "Dr. Ayesha Fernando • Cardiology • Room 04",
        detail: "Not checked in • Consultation fee LKR 2,500 outstanding",
        audit: "Booking recorded by reception. Arrival is not yet confirmed."
    },
    {
        id: "APP-2026-1106-12",
        date: "2026-11-06",
        time: "10:00",
        type: "visit",
        title: "Visit completed",
        description: "Dr. Nimesha Perera • General Medicine",
        detail: "Checked in 09:45 • Completed 10:22 • Payment received",
        audit: "Visit completion recorded by authorised clinical staff."
    },
    {
        id: "APP-2026-0906-09",
        date: "2026-09-06",
        time: "16:00",
        type: "visit",
        title: "Visit completed",
        description: "Dr. Ayesha Fernando • Cardiology",
        detail: "Checked in 15:46 • Completed 16:20 • Payment received",
        audit: "Visit completion recorded by authorised clinical staff."
    },
    {
        id: "APP-2026-0824-05",
        date: "2026-08-24",
        time: "14:10",
        type: "administrative",
        title: "Appointment rescheduled",
        description: "Patient requested a date change to 06 Sep",
        detail: "Updated by reception • SMS notification recorded",
        audit: "Recorded by Nadeesha Perera • Reception. SMS consent verified and notification logged.",
        eventDetails: "From 24 Aug • 16:00 to 06 Sep • 16:00",
        reason: "Patient requested change"
    },
    {
        id: "MH-PT-0001",
        date: "2026-08-09",
        time: "09:00",
        type: "administrative",
        title: "Patient registration",
        description: "MH-PT-0001 created • Contact and privacy consent verified",
        detail: "Patient portal invitation sent • QR identity issued",
        audit: "Patient identity and contact information verified during registration."
    }
];

const paymentRecords = [
    {
        invoice: "INV-2026-00342",
        date: "08 Dec 2026",
        service: "Cardiology consultation",
        amount: 2500,
        status: "Outstanding",
        reference: "Cashier review"
    },
    {
        invoice: "INV-2026-00286",
        date: "06 Nov 2026",
        service: "General consultation",
        amount: 1500,
        status: "Completed",
        reference: "Receipt RC-00286"
    },
    {
        invoice: "INV-2026-00174",
        date: "06 Sep 2026",
        service: "Cardiology consultation",
        amount: 2500,
        status: "Completed",
        reference: "Receipt RC-00174"
    }
];

let activeTab = "all";
let selectedEventId = "APP-2026-0824-05";
let toastTimer;

// =====================================
// DOM ELEMENTS
// =====================================

const sidebar = document.getElementById("sidebar");
const sidebarOverlay = document.getElementById("sidebarOverlay");
const menuToggle = document.getElementById("menuToggle");

const historySearch = document.getElementById("historySearch");
const dateFilter = document.getElementById("dateFilter");
const eventFilter = document.getElementById("eventFilter");

const timelineList = document.getElementById("timelineList");
const paymentTable = document.getElementById("paymentTable");
const emptyMessage = document.getElementById("emptyMessage");

// =====================================
// SIDEBAR TOGGLE
// =====================================

function toggleSidebar() {
    sidebar.classList.toggle("open");
    sidebarOverlay.classList.toggle("show");
}

function closeSidebar() {
    sidebar.classList.remove("open");
    sidebarOverlay.classList.remove("show");
}

menuToggle.addEventListener("click", toggleSidebar);
sidebarOverlay.addEventListener("click", closeSidebar);

document.addEventListener("keydown", function(event) {
    if (event.key === "Escape") {
        closeSidebar();
    }
});

// =====================================
// DATE FORMATTING
// =====================================

function formatDate(dateString) {
    const [year, month, day] = dateString.split("-").map(Number);
    const date = new Date(year, month - 1, day);

    return date.toLocaleDateString("en-GB", {
        day: "2-digit",
        month: "short",
        year: "numeric"
    });
}

// =====================================
// FILTER HISTORY
// =====================================

function getFilteredHistory() {
    const searchText = historySearch.value.trim().toLowerCase();
    const selectedDate = dateFilter.value;
    const selectedType = eventFilter.value;

    return historyRecords.filter(record => {
        const searchableText = [
            record.id,
            record.title,
            record.description,
            record.detail
        ].join(" ").toLowerCase();

        const matchesSearch = searchableText.includes(searchText);

        const matchesDate =
            selectedDate === "all" ||
            record.date.startsWith(selectedDate);

        const matchesType =
            selectedType === "all" ||
            record.type === selectedType;

        let matchesTab = true;

        if (activeTab === "visits") {
            matchesTab =
                record.type === "visit" ||
                record.type === "appointment";
        }

        if (activeTab === "administrative") {
            matchesTab = record.type === "administrative";
        }

        if (activeTab === "payments") {
            matchesTab = false;
        }

        return matchesSearch && matchesDate && matchesType && matchesTab;
    });
}

// =====================================
// RENDER TIMELINE
// =====================================

function renderTimeline() {
    const records = getFilteredHistory();

    timelineList.innerHTML = "";

    emptyMessage.hidden = records.length > 0;

    records.forEach(record => {
        const button = document.createElement("button");

        button.type = "button";
        button.className = "timeline-item";

        if (record.id === selectedEventId) {
            button.classList.add("selected");
        }

        const title = document.createElement("strong");
        title.textContent =
            `${formatDate(record.date)} • ${record.time} • ${record.title}`;

        const description = document.createElement("p");
        description.textContent =
            `${record.id} • ${record.description}`;

        const detail = document.createElement("span");
        detail.textContent = record.detail;

        button.append(title, description, detail);

        button.addEventListener("click", () => {
            selectedEventId = record.id;
            showEventDetails(record);
            renderTimeline();
        });

        timelineList.appendChild(button);
    });
}

// =====================================
// SELECTED EVENT DETAILS
// =====================================

function showEventDetails(record) {
    const eventDate = document.getElementById("selectedEventDate");
    const details = document.getElementById("eventDetails");
    const audit = document.getElementById("eventAudit");

    eventDate.textContent =
        `Selected: ${formatDate(record.date)} • ${record.time}`;

    details.innerHTML = "";

    const title = document.createElement("strong");
    title.textContent = record.title;

    const description = document.createElement("p");
    description.textContent =
        record.eventDetails || record.description;

    const reason = document.createElement("span");
    reason.textContent =
        record.reason
            ? `Reason: ${record.reason}`
            : record.detail;

    details.append(title, description, reason);

    audit.textContent = record.audit;
}

// =====================================
// TABS
// =====================================

document.querySelectorAll(".tab").forEach(tab => {
    tab.addEventListener("click", () => {
        document.querySelectorAll(".tab").forEach(button => {
            button.classList.remove("active");
        });

        tab.classList.add("active");
        activeTab = tab.dataset.tab;

        const timelineCard = document.querySelector(".timeline-card");
        const paymentSection = document.getElementById("paymentSection");

        if (activeTab === "payments") {
            timelineCard.style.display = "none";
            paymentSection.scrollIntoView({
                behavior: "smooth",
                block: "start"
            });
        } else {
            timelineCard.style.display = "block";
            renderTimeline();
        }
    });
});

// =====================================
// SEARCH EVENTS
// =====================================

historySearch.addEventListener("input", renderTimeline);
dateFilter.addEventListener("change", renderTimeline);
eventFilter.addEventListener("change", renderTimeline);

// =====================================
// PAYMENT TABLE
// =====================================

function renderPayments() {
    paymentTable.innerHTML = "";

    paymentRecords.forEach(payment => {
        const row = document.createElement("tr");

        const fields = [
            payment.invoice,
            payment.date,
            payment.service,
            `LKR ${payment.amount.toLocaleString("en-US", {
                minimumFractionDigits: 2
            })}`
        ];

        fields.forEach(value => {
            const cell = document.createElement("td");
            cell.textContent = value;
            row.appendChild(cell);
        });

        const statusCell = document.createElement("td");
        const status = document.createElement("span");

        status.className =
            "payment-status " + payment.status.toLowerCase();

        status.textContent =
            (payment.status === "Completed" ? "● " : "● ") +
            payment.status;

        statusCell.appendChild(status);
        row.appendChild(statusCell);

        const referenceCell = document.createElement("td");
        const referenceLink = document.createElement("a");

        referenceLink.href = "#";
        referenceLink.textContent = payment.reference;

        referenceLink.addEventListener("click", event => {
            event.preventDefault();
            showToast(
                `${payment.invoice}: ${payment.reference}. ` +
                "This is a demonstration record."
            );
        });

        referenceCell.appendChild(referenceLink);
        row.appendChild(referenceCell);

        paymentTable.appendChild(row);
    });
}

// =====================================
// TOAST NOTIFICATION
// =====================================

function showToast(message) {
    const toast = document.getElementById("toast");

    clearTimeout(toastTimer);

    toast.textContent = message;
    toast.classList.add("show");

    toastTimer = setTimeout(() => {
        toast.classList.remove("show");
    }, 3000);
}

// =====================================
// GLOBAL SEARCH
// =====================================

document.getElementById("globalSearch").addEventListener(
    "keydown",
    event => {
        if (event.key === "Enter") {
            const query = event.target.value.trim();

            if (!query) return;

            window.location.href =
                "patient_search.html?q=" +
                encodeURIComponent(query);
        }
    }
);

// =====================================
// NOTIFICATIONS
// =====================================

document.getElementById("notificationBtn").addEventListener(
    "click",
    () => {
        showToast("No new notifications in this demo.");
    }
);

// =====================================
// CURRENT SRI LANKA DATE
// =====================================

function updateDate() {
    const now = new Date();

    const formatted = new Intl.DateTimeFormat("en-GB", {
        timeZone: "Asia/Colombo",
        weekday: "short",
        day: "2-digit",
        month: "short",
        year: "numeric",
        hour: "2-digit",
        minute: "2-digit",
        hour12: false
    }).format(now);

    document.getElementById("currentDate").textContent =
        `${formatted} • Asia/Colombo`;
}

// =====================================
// INITIALIZE PAGE
// =====================================

function initializePage() {
    updateDate();
    renderTimeline();
    renderPayments();

    const selectedRecord = historyRecords.find(
        record => record.id === selectedEventId
    );

    if (selectedRecord) {
        showEventDetails(selectedRecord);
    }
}

initializePage();
