
"use strict";

/* ==========================================
   MEDICARE CONNECT - AUDIT LOGS
   DEMO DATA ONLY
========================================== */

const auditEvents = [];

/* ==========================================
   STATE AND ELEMENTS
========================================== */

let currentPage = 1;
let selectedEventId = auditEvents[0]?.id || null;

const rowsPerPage = 6;

const byId = id => document.getElementById(id);

const auditSearch = byId("auditSearch");
const dateFilter = byId("dateFilter");
const moduleFilter = byId("moduleFilter");
const resultFilter = byId("resultFilter");

const auditTableBody = byId("auditTableBody");
const pageNumbers = byId("pageNumbers");

/* ==========================================
   HELPERS
========================================== */

function setText(id, value) {
  const element = byId(id);
  if (element) element.textContent = String(value);
}

function formatTimestamp(value) {
  const date = new Date(value);

  return new Intl.DateTimeFormat("en-GB", {
    timeZone: "Asia/Colombo",
    day: "2-digit",
    month: "short",
    year: "numeric",
    hour: "2-digit",
    minute: "2-digit",
    second: "2-digit",
    hour12: false
  }).format(date) + " +05:30";
}

function formatShortTimestamp(value) {
  const date = new Date(value);

  return new Intl.DateTimeFormat("en-GB", {
    timeZone: "Asia/Colombo",
    day: "2-digit",
    month: "short",
    hour: "2-digit",
    minute: "2-digit",
    hour12: true
  }).format(date);
}

function getDatePart(value) {
  return value.slice(0, 10);
}

function showFeedback(message) {
  setText("feedbackMessage", message);
}

/* ==========================================
   FILTER EVENTS
========================================== */

function getFilteredEvents() {
  const search = auditSearch?.value.toLowerCase().trim() || "";
  const date = dateFilter?.value || "all";
  const module = moduleFilter?.value || "all";
  const result = resultFilter?.value || "all";

  return auditEvents.filter(event => {
    const matchesSearch = [
      event.id,
      event.actor,
      event.role,
      event.action,
      event.module,
      event.record,
      event.session
    ].some(value => value.toLowerCase().includes(search));

    const matchesDate =
      date === "all" || getDatePart(event.timestamp) === date;

    const matchesModule =
      module === "all" || event.module === module;

    const matchesResult =
      result === "all" || event.result === result;

    return matchesSearch &&
      matchesDate &&
      matchesModule &&
      matchesResult;
  }).sort((a, b) =>
    new Date(b.timestamp) - new Date(a.timestamp)
  );
}

/* ==========================================
   EVENT DETAILS
========================================== */

function showEventDetails(event) {
  if (!event) return;

  selectedEventId = event.id;

  setText("selectedEventText", `${event.id} • Selected event`);
  setText("detailAction", event.action);

  setText(
    "detailActor",
    `${event.actor} • ${event.role} • ${event.department}`
  );

  setText("detailTimestamp", formatTimestamp(event.timestamp));
  setText("detailRecord", event.record);
  setText("detailSource", event.source);
  setText("detailSession", event.session);
  setText("detailDescription", event.description);

  const resultElement = byId("detailResult");

  if (resultElement) {
    resultElement.textContent = `● ${event.result}`;
    resultElement.className =
      "detail-status " + event.result.toLowerCase();
  }
}

/* ==========================================
   TABLE RENDERING
========================================== */

function renderTable() {
  if (!auditTableBody) return;

  const filtered = getFilteredEvents();

  const totalPages = Math.max(
    1,
    Math.ceil(filtered.length / rowsPerPage)
  );

  currentPage = Math.min(currentPage, totalPages);

  const start = (currentPage - 1) * rowsPerPage;
  const visible = filtered.slice(start, start + rowsPerPage);

  auditTableBody.innerHTML = "";

  if (!visible.length) {
    const row = document.createElement("tr");
    const cell = document.createElement("td");

    cell.colSpan = 6;
    cell.style.textAlign = "center";
    cell.style.padding = "25px";
    cell.textContent = "No audit events found.";

    row.appendChild(cell);
    auditTableBody.appendChild(row);
  }

  visible.forEach(event => {
    const row = document.createElement("tr");

    if (event.id === selectedEventId) {
      row.classList.add("selected-row");
    }

    const values = [
      formatShortTimestamp(event.timestamp),
      event.actor,
      event.action,
      event.module,
      event.record,
      event.result
    ];

    values.forEach((value, index) => {
      const cell = document.createElement("td");

      if (index === 1) {
        const name = document.createElement("span");
        name.className = "actor-name";
        name.textContent = event.actor;

        const role = document.createElement("span");
        role.className = "actor-role";
        role.textContent = event.role;

        cell.append(name, role);
      } else if (index === 5) {
        const badge = document.createElement("span");
        badge.className =
          "result-badge " + event.result.toLowerCase();
        badge.textContent = "● " + event.result;
        cell.appendChild(badge);
      } else {
        cell.textContent = value;
      }

      row.appendChild(cell);
    });

    row.tabIndex = 0;
    row.setAttribute("aria-label", `View event ${event.id}`);

    const select = () => {
      showEventDetails(event);
      renderTable();
    };

    row.addEventListener("click", select);
    row.addEventListener("keydown", e => {
      if (e.key === "Enter" || e.key === " ") {
        e.preventDefault();
        select();
      }
    });

    auditTableBody.appendChild(row);
  });

  const first = filtered.length ? start + 1 : 0;
  const last = Math.min(start + rowsPerPage, filtered.length);

  setText(
    "showingText",
    `Showing ${first}–${last} of ${filtered.length} events`
  );

  renderPagination(totalPages);
  updateExportScope(filtered);
}

/* ==========================================
   PAGINATION
========================================== */

function renderPagination(totalPages) {
  if (!pageNumbers) return;

  pageNumbers.innerHTML = "";

  const prev = byId("prevPage");
  const next = byId("nextPage");

  if (prev) {
    prev.disabled = currentPage <= 1;
    prev.onclick = () => {
      if (currentPage > 1) {
        currentPage--;
        renderTable();
      }
    };
  }

  if (next) {
    next.disabled = currentPage >= totalPages;
    next.onclick = () => {
      if (currentPage < totalPages) {
        currentPage++;
        renderTable();
      }
    };
  }

  for (let page = 1; page <= totalPages; page++) {
    const button = document.createElement("button");

    button.type = "button";
    button.textContent = page;

    if (page === currentPage) {
      button.classList.add("active");
    }

    button.addEventListener("click", () => {
      currentPage = page;
      renderTable();
    });

    pageNumbers.appendChild(button);
  }
}

/* ==========================================
   EXPORT SCOPE
========================================== */

function updateExportScope(events) {
  const dateText = dateFilter?.selectedOptions[0]?.text || "All dates";
  const moduleText = moduleFilter?.selectedOptions[0]?.text || "All modules";
  const resultText = resultFilter?.selectedOptions[0]?.text || "All results";

  setText(
    "exportScope",
    `${dateText} • ${moduleText} • ${resultText} • ${events.length} demo events`
  );
}

/* ==========================================
   CSV EXPORT
========================================== */

function csvCell(value) {
  let text = String(value ?? "");

  // Prevent spreadsheet formula injection.
  if (/^\s*[=+\-@\t\r]/.test(text)) {
    text = "'" + text;
  }

  return `"${text.replace(/"/g, '""')}"`;
}

function downloadCSV() {
  const events = getFilteredEvents();

  if (!events.length) {
    showFeedback("No events available for export.");
    return;
  }

  const headers = [
    "Event ID",
    "Timestamp",
    "Actor",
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

  const rows = events.map(event => [
    event.id,
    formatTimestamp(event.timestamp),
    event.actor,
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

  const csv = [
    headers.map(csvCell).join(","),
    ...rows.map(row => row.map(csvCell).join(","))
  ].join("\r\n");

  const blob = new Blob(["\uFEFF" + csv], {
    type: "text/csv;charset=utf-8;"
  });

  const url = URL.createObjectURL(blob);
  const link = document.createElement("a");

  link.href = url;
  link.download = "medicare_audit_logs_demo.csv";

  document.body.appendChild(link);
  link.click();
  link.remove();

  setTimeout(() => URL.revokeObjectURL(url), 1000);

  showFeedback("Filtered demo audit events exported as CSV.");
}

/* ==========================================
   PDF PRINT
========================================== */

function escapeHTML(value) {
  return String(value ?? "").replace(/[&<>"']/g, char => ({
    "&": "&amp;",
    "<": "&lt;",
    ">": "&gt;",
    '"': "&quot;",
    "'": "&#39;"
  })[char]);
}

function printPDF() {
  const events = getFilteredEvents();

  if (!events.length) {
    showFeedback("No events available for export.");
    return;
  }

  const printWindow = window.open("", "_blank");

  if (!printWindow) {
    showFeedback("Allow pop-ups to print the report.");
    return;
  }

  const rows = events.map(event => `
    <tr>
      <td>${escapeHTML(event.id)}</td>
      <td>${escapeHTML(formatTimestamp(event.timestamp))}</td>
      <td>${escapeHTML(event.actor)}</td>
      <td>${escapeHTML(event.action)}</td>
      <td>${escapeHTML(event.module)}</td>
      <td>${escapeHTML(event.record)}</td>
      <td>${escapeHTML(event.result)}</td>
    </tr>
  `).join("");

  const scope = byId("exportScope")?.textContent || "";

  printWindow.document.open();

  printWindow.document.write(`
    <!DOCTYPE html>
    <html lang="en">
    <head>
      <meta charset="UTF-8">
      <title>Medicare Connect Audit Logs</title>
      <style>
        body {
          font-family: Arial, sans-serif;
          color: #172136;
          padding: 20px;
        }
        h1 { color: #2861ef; }
        p { font-size: 12px; color: #64748b; }
        table {
          width: 100%;
          border-collapse: collapse;
          margin-top: 20px;
          font-size: 10px;
        }
        th, td {
          padding: 9px;
          border: 1px solid #dbe5f1;
          text-align: left;
          overflow-wrap: anywhere;
        }
        th { background: #edf4ff; }
        @page { size: landscape; margin: 12mm; }
      </style>
    </head>
    <body>
      <h1>MEDICARE CONNECT</h1>
      <h2>Audit Logs - Demo Export</h2>
      <p>${escapeHTML(scope)}</p>
      <p>Sample frontend records, not a verified security audit.</p>
      <table>
        <thead>
          <tr>
            <th>Event ID</th>
            <th>Timestamp</th>
            <th>Actor</th>
            <th>Action</th>
            <th>Module</th>
            <th>Record</th>
            <th>Result</th>
          </tr>
        </thead>
        <tbody>${rows}</tbody>
      </table>
    </body>
    </html>
  `);

  printWindow.document.close();

  printWindow.onload = () => {
    printWindow.focus();
    printWindow.print();
  };

  showFeedback("Print preview opened. Choose Save as PDF.");
}

/* ==========================================
   EXPORT BUTTONS
========================================== */

byId("exportTopButton")?.addEventListener("click", downloadCSV);
byId("exportFilteredButton")?.addEventListener("click", printPDF);

/* ==========================================
   FILTER EVENTS
========================================== */

[auditSearch, dateFilter, moduleFilter, resultFilter]
  .filter(Boolean)
  .forEach(element => {
    element.addEventListener(
      element === auditSearch ? "input" : "change",
      () => {
        currentPage = 1;
        const filtered = getFilteredEvents();

        if (!filtered.some(e => e.id === selectedEventId)) {
          if (filtered.length) {
            showEventDetails(filtered[0]);
          } else {
            selectedEventId = null;
            setText("selectedEventText", "No selected event");
            setText("detailAction", "No matching event");
            setText("detailActor", "Adjust the filters to view an event.");
            setText("detailTimestamp", "—");
            setText("detailRecord", "—");
            setText("detailSource", "—");
            setText("detailSession", "—");
            setText("detailDescription", "—");
            setText("detailResult", "—");
            const badge = byId("detailResult");
            if (badge) badge.className = "detail-status";
          }
        }

        renderTable();
      }
    );
  });

/* ==========================================
   INITIALIZE
========================================== */

function initializePage() {
  showEventDetails(auditEvents[0]);
  renderTable();
}

initializePage();

document.addEventListener("adminComponentsReady", () => {
  const globalSearch = document.getElementById("globalSearch");
  const notificationButton = document.getElementById("notificationButton");

  if (globalSearch && auditSearch) {
    globalSearch.addEventListener("keydown", event => {
      if (event.key !== "Enter") return;

      auditSearch.value = globalSearch.value;
      auditSearch.dispatchEvent(new Event("input"));

      document.querySelector(".activity-card")?.scrollIntoView({
        behavior: "smooth",
        block: "start"
      });
    });
  }

  if (notificationButton) {
    notificationButton.addEventListener("click", () => {
      window.location.href = "notifications.html";
    });
  }
});
