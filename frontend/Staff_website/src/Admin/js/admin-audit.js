
// ===========================================
// MEDICARE CONNECT - AUDIT LOGS
// Frontend demonstration
// ===========================================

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

// ===========================================
// SAMPLE AUDIT EVENTS
// ===========================================

const auditEvents = [
  {
    id: "EVT-2026-00428",
    date: "2026-12-08",
    timestamp: "08 Dec • 09:42:18",
    fullTimestamp: "08 Dec 2026, 09:42:18 +05:30",
    actor: "Tharushi Silva",
    actorId: "STF-00124",
    role: "Receptionist",
    department: "General Medicine",
    action: "Called patient token",
    module: "Queue",
    record: "CH-GM-1208 / 07",
    recordDetail: "CH-GM-1208 • Token 07",
    result: "Success",
    source: "Staff portal • Reception terminal",
    session: "SES-2026-00618",
    description:
      "Change: Token 07 moved from Waiting to In progress. Actor had queue-management permission for General Medicine."
  },
  {
    id: "EVT-2026-00427",
    date: "2026-12-08",
    timestamp: "08 Dec • 09:25:04",
    fullTimestamp: "08 Dec 2026, 09:25:04 +05:30",
    actor: "Dr. Nimesha Perera",
    actorId: "STF-00123",
    role: "Doctor",
    department: "General Medicine",
    action: "Approved medical report",
    module: "Reports",
    record: "REP-2026-00318",
    recordDetail: "REP-2026-00318",
    result: "Success",
    source: "Doctor portal",
    session: "SES-2026-00617",
    description:
      "Medical report approved after clinical review. Report is ready for authorised release."
  },
  {
    id: "EVT-2026-00426",
    date: "2026-12-08",
    timestamp: "08 Dec • 09:18:12",
    fullTimestamp: "08 Dec 2026, 09:18:12 +05:30",
    actor: "Hiruni Fernando",
    actorId: "STF-00127",
    role: "Pharmacist",
    department: "Pharmacy",
    action: "Dispensed medicine",
    module: "Pharmacy",
    record: "RX-2026-00185",
    recordDetail: "RX-2026-00185",
    result: "Success",
    source: "Pharmacy portal",
    session: "SES-2026-00616",
    description:
      "Prescription-linked medicine dispensing recorded by authorised pharmacy staff."
  },
  {
    id: "EVT-2026-00425",
    date: "2026-12-08",
    timestamp: "08 Dec • 09:10:33",
    fullTimestamp: "08 Dec 2026, 09:10:33 +05:30",
    actor: "Dilan Jayasinghe",
    actorId: "STF-00126",
    role: "Lab Technician",
    department: "Laboratory",
    action: "Uploaded report",
    module: "Reports",
    record: "REP-2026-00318",
    recordDetail: "REP-2026-00318",
    result: "Success",
    source: "Laboratory portal",
    session: "SES-2026-00615",
    description:
      "Diagnostic report uploaded for clinical review. Patient release requires clinician approval."
  },
  {
    id: "EVT-2026-00424",
    date: "2026-12-08",
    timestamp: "08 Dec • 08:55:02",
    fullTimestamp: "08 Dec 2026, 08:55:02 +05:30",
    actor: "Kasun De Silva",
    actorId: "STF-00001",
    role: "Administrator",
    department: "Administration",
    action: "Updated staff assignment",
    module: "Staff",
    record: "STF-00125",
    recordDetail: "STF-00125",
    result: "Success",
    source: "Admin portal",
    session: "SES-2026-00614",
    description:
      "Staff role or department assignment updated by an authorised administrator."
  },
  {
    id: "EVT-2026-00423",
    date: "2026-12-08",
    timestamp: "08 Dec • 08:48:50",
    fullTimestamp: "08 Dec 2026, 08:48:50 +05:30",
    actor: "Reception account",
    actorId: "STF-00124",
    role: "Receptionist",
    department: "General Medicine",
    action: "Permission denied",
    module: "User accounts",
    record: "USR-00003",
    recordDetail: "USR-00003",
    result: "Failed",
    source: "Staff portal",
    session: "SES-2026-00613",
    description:
      "Attempt to access a restricted user-account function was denied by role-based access control."
  }
];

let currentPage = 1;
const pageSize = 6;
let selectedEventId = auditEvents[0].id;

// ===========================================
// FILTER ELEMENTS
// ===========================================

const auditSearch = document.getElementById("auditSearch");
const dateFilter = document.getElementById("dateFilter");
const moduleFilter = document.getElementById("moduleFilter");
const resultFilter = document.getElementById("resultFilter");

function getFilteredEvents() {
  const search = auditSearch.value.toLowerCase().trim();
  const date = dateFilter.value;
  const module = moduleFilter.value;
  const result = resultFilter.value;

  return auditEvents.filter(event => {
    const searchableText = [
      event.id,
      event.actor,
      event.actorId,
      event.action,
      event.module,
      event.record,
      event.result
    ].join(" ").toLowerCase();

    const matchesSearch = searchableText.includes(search);
    const matchesDate = date === "all" || event.date === date;
    const matchesModule = module === "all" || event.module === module;
    const matchesResult = result === "all" || event.result === result;

    return matchesSearch && matchesDate &&
           matchesModule && matchesResult;
  });
}

// ===========================================
// SAFE TABLE HELPERS
// ===========================================

function makeCell(text) {
  const cell = document.createElement("td");
  cell.textContent = text;
  return cell;
}

// ===========================================
// RENDER TABLE
// ===========================================

function renderAuditTable() {
  const tbody = document.getElementById("auditTableBody");
  tbody.innerHTML = "";

  const filtered = getFilteredEvents();
  const totalPages = Math.max(1, Math.ceil(filtered.length / pageSize));

  if (currentPage > totalPages) {
    currentPage = totalPages;
  }

  const start = (currentPage - 1) * pageSize;
  const pageEvents = filtered.slice(start, start + pageSize);

  if (filtered.length === 0) {
    const row = document.createElement("tr");
    const cell = makeCell("No matching audit events found.");
    cell.colSpan = 6;
    cell.style.padding = "25px";
    row.appendChild(cell);
    tbody.appendChild(row);
  }

  pageEvents.forEach(event => {
    const row = document.createElement("tr");

    if (event.id === selectedEventId) {
      row.classList.add("selected");
    }

    row.tabIndex = 0;
    row.setAttribute("aria-label", "View event " + event.id);

    row.appendChild(makeCell(event.timestamp));

    const actorCell = document.createElement("td");

    const actorName = document.createElement("div");
    actorName.className = "actor-name";
    actorName.textContent = event.actor;

    const actorId = document.createElement("div");
    actorId.className = "actor-id";
    actorId.textContent = event.actorId;

    actorCell.append(actorName, actorId);
    row.appendChild(actorCell);

    row.appendChild(makeCell(event.action));
    row.appendChild(makeCell(event.module));
    row.appendChild(makeCell(event.record));

    const resultCell = document.createElement("td");
    const resultSpan = document.createElement("span");

    resultSpan.className =
      "result " + event.result.toLowerCase();

    resultSpan.textContent = event.result;
    resultCell.appendChild(resultSpan);
    row.appendChild(resultCell);

    row.addEventListener("click", () => {
      selectEvent(event.id);
    });

    row.addEventListener("keydown", keyboardEvent => {
      if (keyboardEvent.key === "Enter" ||
          keyboardEvent.key === " ") {
        keyboardEvent.preventDefault();
        selectEvent(event.id);
      }
    });

    tbody.appendChild(row);
  });

  const first = filtered.length ? start + 1 : 0;
  const last = Math.min(start + pageSize, filtered.length);

  document.getElementById("showingText").textContent =
    `Showing ${first}–${last} of ${filtered.length} loaded events`;

  renderPagination(totalPages);
  updateExportScope(filtered);
}

// ===========================================
// PAGINATION
// ===========================================

function renderPagination(totalPages) {
  const pageNumbers = document.getElementById("pageNumbers");
  pageNumbers.innerHTML = "";

  for (let page = 1; page <= totalPages; page++) {
    const button = document.createElement("button");
    button.textContent = page;

    if (page === currentPage) {
      button.classList.add("current");
    }

    button.addEventListener("click", () => {
      currentPage = page;
      renderAuditTable();
    });

    pageNumbers.appendChild(button);
  }

  document.getElementById("prevPage").disabled =
    currentPage === 1;

  document.getElementById("nextPage").disabled =
    currentPage === totalPages;
}

document.getElementById("prevPage")
  .addEventListener("click", () => {
    if (currentPage > 1) {
      currentPage--;
      renderAuditTable();
    }
  });

document.getElementById("nextPage")
  .addEventListener("click", () => {
    const totalPages = Math.ceil(getFilteredEvents().length / pageSize);

    if (currentPage < totalPages) {
      currentPage++;
      renderAuditTable();
    }
  });

// ===========================================
// EVENT DETAILS
// ===========================================

function selectEvent(eventId) {
  const event = auditEvents.find(item => item.id === eventId);
  if (!event) return;

  selectedEventId = eventId;

  document.getElementById("selectedEventText").textContent =
    `${event.id} • Selected event`;

  document.getElementById("detailAction").textContent =
    event.action;

  document.getElementById("detailActor").textContent =
    `${event.actor} • ${event.role} • ${event.department}`;

  const result = document.getElementById("detailResult");
  result.textContent = "● " + event.result;
  result.className =
    "detail-status " + event.result.toLowerCase();

  document.getElementById("detailTimestamp").textContent =
    event.fullTimestamp;

  document.getElementById("detailRecord").textContent =
    event.recordDetail;

  document.getElementById("detailSource").textContent =
    event.source;

  document.getElementById("detailSession").textContent =
    event.session;

  document.getElementById("detailDescription").textContent =
    event.description;

  renderAuditTable();
}

// ===========================================
// SEARCH & FILTERS
// ===========================================

[auditSearch, dateFilter, moduleFilter, resultFilter].forEach(element => {
  element.addEventListener("input", () => {
    currentPage = 1;

    const filtered = getFilteredEvents();

    if (filtered.length > 0 &&
        !filtered.some(event => event.id === selectedEventId)) {
      selectEvent(filtered[0].id);
    } else {
      renderAuditTable();
    }
  });
});

// ===========================================
// EXPORT SCOPE
// ===========================================

function updateExportScope(filtered) {
  const dateLabel =
    dateFilter.options[dateFilter.selectedIndex].text;

  const moduleLabel =
    moduleFilter.options[moduleFilter.selectedIndex].text;

  const resultLabel =
    resultFilter.options[resultFilter.selectedIndex].text;

  document.getElementById("exportScope").textContent =
    `${dateLabel} • ${moduleLabel} • ${resultLabel} • ${filtered.length} loaded events`;
}

// ===========================================
// CSV EXPORT
// ===========================================

function escapeCSV(value) {
  let text = String(value ?? "");

  // Prevent spreadsheet formula injection.
  if (/^[\s]*[=+\-@\t\r]/.test(text)) {
    text = "'" + text;
  }

  return '"' + text.replace(/"/g, '""') + '"';
}

function exportAuditCSV() {
  const filtered = getFilteredEvents();

  if (filtered.length === 0) {
    showFeedback("No audit events available to export.");
    return;
  }

  const headers = [
    "Event ID",
    "Timestamp",
    "Actor",
    "Actor ID",
    "Role",
    "Department",
    "Action",
    "Module",
    "Record",
    "Result",
    "Source",
    "Session",
    "Description"
  ];

  const rows = filtered.map(event => [
    event.id,
    event.fullTimestamp,
    event.actor,
    event.actorId,
    event.role,
    event.department,
    event.action,
    event.module,
    event.record,
    event.result,
    event.source,
    event.session,
    event.description
  ]);

  const metadata = [
    ["Export type", "Filtered audit events"],
    ["Date filter", dateFilter.value],
    ["Module filter", moduleFilter.value],
    ["Result filter", resultFilter.value],
    ["Search", auditSearch.value],
    ["Timezone", "Asia/Colombo"],
    ["Exported records", filtered.length],
    []
  ];

  const csvContent = [
    ...metadata.map(row => row.map(escapeCSV).join(",")),
    headers.map(escapeCSV).join(","),
    ...rows.map(row => row.map(escapeCSV).join(","))
  ].join("\r\n");

  const blob = new Blob(
    ["\uFEFF" + csvContent],
    { type: "text/csv;charset=utf-8;" }
  );

  const url = URL.createObjectURL(blob);
  const link = document.createElement("a");

  link.href = url;
  link.download = "medicare_audit_logs_demo.csv";

  document.body.appendChild(link);
  link.click();
  link.remove();

  URL.revokeObjectURL(url);

  showFeedback(
    `${filtered.length} demo audit events exported successfully.`
  );
}

document.getElementById("exportTopButton")
  .addEventListener("click", exportAuditCSV);

document.getElementById("exportFilteredButton")
  .addEventListener("click", exportAuditCSV);

// ===========================================
// FEEDBACK
// ===========================================

function showFeedback(message) {
  document.getElementById("feedbackMessage").textContent = message;
}

// ===========================================
// GLOBAL SEARCH
// ===========================================

const globalSearch = document.getElementById("globalSearch");

document.addEventListener("keydown", event => {
  if (
    (event.ctrlKey || event.metaKey) &&
    event.key.toLowerCase() === "k"
  ) {
    event.preventDefault();
    globalSearch.focus();
  }
});

globalSearch.addEventListener("keydown", event => {
  if (event.key === "Enter") {
    event.preventDefault();

    auditSearch.value = globalSearch.value;
    currentPage = 1;
    renderAuditTable();

    document.querySelector(".activity-card")
      .scrollIntoView({ behavior: "smooth" });
  }
});

// ===========================================
// NOTIFICATION BUTTON
// ===========================================

document.getElementById("notificationButton")
  .addEventListener("click", () => {
    window.location.href = "notifications.html";
  });

// ===========================================
// INITIALIZE
// ===========================================

selectEvent(selectedEventId);
