
// ============================================
// MEDICARE CONNECT - REPORTS & ANALYTICS
// Frontend demonstration
// ============================================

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

// ============================================
// SAMPLE REPORT DATA
// ============================================

const departmentData = [
  {
    name: "General Medicine",
    appointments: 286,
    completed: 269,
    attendance: 94.1,
    revenue: 715000,
    wait: 12
  },
  {
    name: "Cardiology",
    appointments: 142,
    completed: 128,
    attendance: 90.1,
    revenue: 640000,
    wait: 18
  },
  {
    name: "Laboratory",
    appointments: 108,
    completed: 104,
    attendance: 96.3,
    revenue: 162000,
    wait: 8
  },
  {
    name: "Dental Care",
    appointments: 64,
    completed: 58,
    attendance: 90.6,
    revenue: 174000,
    wait: 16
  },
  {
    name: "Paediatrics",
    appointments: 42,
    completed: 34,
    attendance: 81.0,
    revenue: 149000,
    wait: 15
  }
];

const appointmentChartData = [
  { day: "02 Dec", value: 58 },
  { day: "03 Dec", value: 66 },
  { day: "04 Dec", value: 72 },
  { day: "05 Dec", value: 92 },
  { day: "06 Dec", value: 40 },
  { day: "07 Dec", value: 72 },
  { day: "08 Dec", value: 84 }
];

const revenueChartData = [
  { day: "02 Dec", value: 164 },
  { day: "03 Dec", value: 188 },
  { day: "04 Dec", value: 212 },
  { day: "05 Dec", value: 240 },
  { day: "06 Dec", value: 128 },
  { day: "07 Dec", value: 236 },
  { day: "08 Dec", value: 186.5 }
];

// ============================================
// SELECTORS
// ============================================

const departmentFilter =
  document.getElementById("departmentFilter");

const compareFilter =
  document.getElementById("compareFilter");

// ============================================
// FORMATTERS
// ============================================

function formatMoney(amount) {
  return Number(amount).toLocaleString("en-LK", {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2
  });
}

function formatCompactMoney(amount) {
  if (amount >= 1000000) {
    return "LKR " + (amount / 1000000).toFixed(2) + "M";
  }

  return "LKR " + amount.toLocaleString("en-LK");
}

// ============================================
// FILTER DEPARTMENT DATA
// ============================================

function getFilteredDepartments() {
  const selected = departmentFilter.value;

  if (selected === "all") {
    return departmentData;
  }

  return departmentData.filter(dept => dept.name === selected);
}

// ============================================
// UPDATE KPI CARDS
// ============================================

function updateKpis() {
  const selected = departmentFilter.value;
  const data = getFilteredDepartments();

  if (selected === "all") {
    document.getElementById("appointmentsKpi").textContent = "642";
    document.getElementById("revenueKpi").textContent = "LKR 1.84M";
    document.getElementById("attendanceKpi").textContent = "92.4%";
    document.getElementById("waitKpi").textContent = "14 min";
  } else {
    const dept = data[0];
    if (!dept) return;

    document.getElementById("appointmentsKpi").textContent =
      dept.appointments;

    document.getElementById("revenueKpi").textContent =
      formatCompactMoney(dept.revenue);

    document.getElementById("attendanceKpi").textContent =
      dept.attendance.toFixed(1) + "%";

    document.getElementById("waitKpi").textContent =
      dept.wait + " min";
  }

  const showComparison = compareFilter.value === "previous";

  document.getElementById("appointmentsChange").textContent =
    showComparison && selected === "all"
      ? "+8.4% vs previous period"
      : "Selected reporting period";

  document.getElementById("revenueChange").textContent =
    showComparison && selected === "all"
      ? "+12.6% vs previous period"
      : "Selected reporting period";

  document.getElementById("attendanceChange").textContent =
    showComparison && selected === "all"
      ? "+2.1 percentage points"
      : "Selected reporting period";

  document.getElementById("waitChange").textContent =
    showComparison && selected === "all"
      ? "4 min faster than previous period"
      : "Selected reporting period";
}

// ============================================
// DEPARTMENT TABLE
// ============================================

function renderDepartmentTable() {
  const tbody = document.getElementById("departmentTableBody");
  tbody.innerHTML = "";

  const data = getFilteredDepartments();

  if (data.length === 0) {
    const row = document.createElement("tr");
    const cell = document.createElement("td");

    cell.colSpan = 6;
    cell.className = "table-empty";
    cell.textContent = "No department data found.";

    row.appendChild(cell);
    tbody.appendChild(row);
    return;
  }

  data.forEach(dept => {
    const row = document.createElement("tr");

    const values = [
      dept.name,
      dept.appointments,
      dept.completed,
      dept.attendance.toFixed(1) + "%",
      formatMoney(dept.revenue),
      dept.wait + " min"
    ];

    values.forEach(value => {
      const cell = document.createElement("td");
      cell.textContent = value;
      row.appendChild(cell);
    });

    tbody.appendChild(row);
  });
}

// ============================================
// DRAW BAR CHARTS
// ============================================

function renderBarChart(containerId, data) {
  const container = document.getElementById(containerId);
  container.innerHTML = "";

  const maxValue = Math.max(...data.map(item => item.value));

  data.forEach((item, index) => {
    const column = document.createElement("div");
    column.className = "chart-column";

    const value = document.createElement("span");
    value.className = "bar-value";
    value.textContent = item.value;

    const bar = document.createElement("div");
    bar.className = "chart-bar";

    if (index === data.length - 1) {
      bar.classList.add("highlight");
    }

    bar.style.height = ((item.value / maxValue) * 155) + "px";

    bar.title = item.day + ": " + item.value;

    const label = document.createElement("span");
    label.className = "chart-label";
    label.textContent = item.day;

    column.appendChild(value);
    column.appendChild(bar);
    column.appendChild(label);

    container.appendChild(column);
  });
}

// ============================================
// CSV EXPORT HELPERS
// ============================================

function escapeCSV(value) {
  let text = String(value ?? "");

  // Protect against spreadsheet formula injection.
  if (/^\s*[=+\-@\t\r]/.test(text)) {
    text = "'" + text;
  }

  return '"' + text.replace(/"/g, '""') + '"';
}

function downloadCSV(filename, headers, rows) {
  const content = [
    headers.map(escapeCSV).join(","),
    ...rows.map(row => row.map(escapeCSV).join(","))
  ].join("\r\n");

  const blob = new Blob(
    ["\uFEFF" + content],
    { type: "text/csv;charset=utf-8;" }
  );

  const url = URL.createObjectURL(blob);
  const link = document.createElement("a");

  link.href = url;
  link.download = filename;

  document.body.appendChild(link);
  link.click();
  link.remove();

  URL.revokeObjectURL(url);
}

function showFeedback(message) {
  document.getElementById("feedbackMessage").textContent = message;
}

// ============================================
// EXPORT OVERVIEW
// ============================================

function exportOverview() {
  const data = getFilteredDepartments();

  const headers = [
    "Department",
    "Appointments",
    "Completed",
    "Attendance %",
    "Revenue LKR",
    "Average Wait Minutes"
  ];

  const rows = data.map(dept => [
    dept.name,
    dept.appointments,
    dept.completed,
    dept.attendance,
    dept.revenue,
    dept.wait
  ]);

  downloadCSV(
    "medicare_analytics_overview.csv",
    headers,
    rows
  );

  showFeedback("Analytics overview exported successfully.");
}

document.getElementById("exportOverview")
  .addEventListener("click", exportOverview);

// ============================================
// DOWNLOADABLE REPORTS
// ============================================

function getReportData(reportType) {
  const departments = getFilteredDepartments();

  if (reportType === "appointments") {
    return {
      title: "Appointment & Attendance Report",
      headers: [
        "Department",
        "Appointments",
        "Completed",
        "Attendance %"
      ],
      rows: departments.map(dept => [
        dept.name,
        dept.appointments,
        dept.completed,
        dept.attendance
      ])
    };
  }

  if (reportType === "financial") {
    return {
      title: "Financial Collections Report",
      headers: [
        "Department",
        "Collected Revenue LKR"
      ],
      rows: departments.map(dept => [
        dept.name,
        dept.revenue
      ])
    };
  }

  if (reportType === "inventory") {
    return {
      title: "Inventory & Dispensing Report",
      headers: [
        "Medicine",
        "Batch",
        "Quantity",
        "Status"
      ],
      rows: [
        ["Amlodipine 5 mg", "AM-2608", 42, "Low stock"],
        ["Atorvastatin 10 mg", "AT-2610", 320, "Active"],
        ["Paracetamol 500 mg", "PC-2609", 1250, "Active"],
        ["Cetirizine 10 mg", "CT-2606", 28, "Low stock"],
        ["ORS sachet", "OR-2612", 18, "Expiring"],
        ["Vitamin C 500 mg", "VC-2611", 240, "Active"]
      ]
    };
  }

  return null;
}

function downloadReport(reportType, format) {
  const report = getReportData(reportType);
  if (!report) return;

  if (format === "csv") {
    downloadCSV(
      `medicare_${reportType}_report.csv`,
      report.headers,
      report.rows
    );

    showFeedback(report.title + " downloaded as CSV.");
  }

  if (format === "pdf") {
    printReport(report);
  }
}

// ============================================
// PRINTABLE PDF REPORT
// ============================================

function escapeHTML(value) {
  return String(value ?? "")
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&#39;");
}

function printReport(report) {
  const printWindow = window.open("", "_blank");

  if (!printWindow) {
    showFeedback("Allow pop-ups to open the printable report.");
    return;
  }

  const headersHTML = report.headers
    .map(header => `<th>${escapeHTML(header)}</th>`)
    .join("");

  const rowsHTML = report.rows.map(row => {
    const cells = row
      .map(value => `<td>${escapeHTML(value)}</td>`)
      .join("");

    return `<tr>${cells}</tr>`;
  }).join("");

  printWindow.document.write(`
    <!DOCTYPE html>
    <html lang="en">
    <head>
      <meta charset="UTF-8">
      <title>${escapeHTML(report.title)}</title>
      <style>
        body {
          font-family: Arial, sans-serif;
          padding: 30px;
          color: #14213d;
        }
        h1 {
          font-size: 23px;
        }
        p {
          color: #64748b;
          font-size: 12px;
        }
        table {
          width: 100%;
          border-collapse: collapse;
          margin-top: 25px;
          font-size: 12px;
        }
        th, td {
          padding: 12px;
          border: 1px solid #dce4ef;
          text-align: left;
        }
        th {
          background: #f2f6fc;
        }
        @media print {
          body { padding: 10px; }
        }
      </style>
    </head>
    <body>
      <h1>MEDICARE CONNECT</h1>
      <h2>${escapeHTML(report.title)}</h2>
      <p>Reporting period: 01–08 December 2026</p>
      <p>Illustrative clinic data</p>
      <table>
        <thead><tr>${headersHTML}</tr></thead>
        <tbody>${rowsHTML}</tbody>
      </table>
    </body>
    </html>
  `);

  printWindow.document.close();

  printWindow.addEventListener("load", () => {
    printWindow.focus();
    printWindow.print();
  });
}

document.querySelectorAll(".download-links button")
  .forEach(button => {
    button.addEventListener("click", () => {
      downloadReport(
        button.dataset.report,
        button.dataset.format
      );
    });
  });

// ============================================
// FILTER EVENTS
// ============================================

departmentFilter.addEventListener("change", () => {
  updateKpis();
  renderDepartmentTable();
});

compareFilter.addEventListener("change", () => {
  updateKpis();
});

// ============================================
// GLOBAL SEARCH
// ============================================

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
    const query = globalSearch.value.toLowerCase().trim();

    const match = departmentData.find(dept =>
      dept.name.toLowerCase().includes(query)
    );

    if (match) {
      departmentFilter.value = match.name;
      updateKpis();
      renderDepartmentTable();
      document.querySelector(".department-card")
        .scrollIntoView({ behavior: "smooth" });
    } else {
      showFeedback("No matching department found in this report.");
    }
  }
});

// ============================================
// NOTIFICATION BUTTON
// ============================================

document.getElementById("notificationButton")
  .addEventListener("click", () => {
    window.location.href = "notifications.html";
  });

// ============================================
// INITIALIZE PAGE
// ============================================

updateKpis();
renderDepartmentTable();

renderBarChart(
  "appointmentChart",
  appointmentChartData
);

renderBarChart(
  "revenueChart",
  revenueChartData
);
