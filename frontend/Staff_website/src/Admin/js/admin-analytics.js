
"use strict";

// ============================================
// MEDICARE CONNECT - REPORTS & ANALYTICS
// Frontend demonstration data
// ============================================


// ============================================
// 2. SAMPLE DEPARTMENT DATA
// ============================================

const departmentData = [];

const appointmentChartData = [];

const revenueChartData = [];


// ============================================
// 3. ELEMENT SELECTORS
// ============================================

const departmentFilter = document.getElementById(
  "departmentFilter"
);

const compareFilter = document.getElementById(
  "compareFilter"
);

const feedbackMessage = document.getElementById(
  "feedbackMessage"
);


// ============================================
// 4. HELPER FUNCTIONS
// ============================================

function formatMoney(amount) {
  return Number(amount).toLocaleString("en-LK", {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2
  });
}

function formatCompactMoney(amount) {
  if (amount >= 1000000) {
    return "LKR " +
      (amount / 1000000).toFixed(2) + "M";
  }

  return "LKR " + Number(amount).toLocaleString(
    "en-LK"
  );
}

function showFeedback(message) {
  if (feedbackMessage) {
    feedbackMessage.textContent = message;
  }
}

function setText(id, value) {
  const element = document.getElementById(id);

  if (element) {
    element.textContent = value;
  }
}


// ============================================
// 5. FILTER DEPARTMENT DATA
// ============================================

function getFilteredDepartments() {
  if (!departmentFilter) {
    return departmentData;
  }

  const selected = departmentFilter.value;

  if (selected === "all") {
    return departmentData;
  }

  return departmentData.filter(
    department => department.name === selected
  );
}


// ============================================
// 6. UPDATE KPI CARDS
// ============================================

function updateKpis() {
  const selected = departmentFilter
    ? departmentFilter.value
    : "all";

  const data = getFilteredDepartments();

  if (selected === "all") {
    setText("appointmentsKpi", "0");
    setText("revenueKpi", "LKR 0");
    setText("attendanceKpi", "0%");
    setText("waitKpi", "0 min");
  } else {
    const department = data[0];

    if (!department) {
      setText("appointmentsKpi", "0");
      setText("revenueKpi", "LKR 0");
      setText("attendanceKpi", "0%");
      setText("waitKpi", "0 min");
      return;
    }

    setText(
      "appointmentsKpi",
      department.appointments
    );

    setText(
      "revenueKpi",
      formatCompactMoney(department.revenue)
    );

    setText(
      "attendanceKpi",
      department.attendance.toFixed(1) + "%"
    );

    setText(
      "waitKpi",
      department.wait + " min"
    );
  }

  const showComparison = compareFilter
    ? compareFilter.value === "previous"
    : true;

  if (showComparison && selected === "all") {
    setText(
      "appointmentsChange",
      "No comparison data available"
    );

    setText(
      "revenueChange",
      "No comparison data available"
    );

    setText(
      "attendanceChange",
      "No comparison data available"
    );

    setText(
      "waitChange",
      "No comparison data available"
    );
  } else {
    setText(
      "appointmentsChange",
      "Selected reporting period"
    );

    setText(
      "revenueChange",
      "Selected reporting period"
    );

    setText(
      "attendanceChange",
      "Selected reporting period"
    );

    setText(
      "waitChange",
      "Selected reporting period"
    );
  }
}


// ============================================
// 7. DEPARTMENT PERFORMANCE TABLE
// ============================================

function renderDepartmentTable() {
  const tbody = document.getElementById(
    "departmentTableBody"
  );

  if (!tbody) {
    return;
  }

  tbody.innerHTML = "";

  const departments = getFilteredDepartments();

  if (departments.length === 0) {
    const row = document.createElement("tr");
    const cell = document.createElement("td");

    cell.colSpan = 6;
    cell.className = "table-empty";
    cell.textContent = "No department data found.";

    row.appendChild(cell);
    tbody.appendChild(row);

    return;
  }

  departments.forEach(department => {
    const row = document.createElement("tr");

    const values = [
      department.name,
      department.appointments,
      department.completed,
      department.attendance.toFixed(1) + "%",
      formatMoney(department.revenue),
      department.wait + " min"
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
// 8. APPOINTMENT AND REVENUE CHARTS
// ============================================

function renderBarChart(containerId, data) {
  const container = document.getElementById(
    containerId
  );

  if (!container) {
    return;
  }

  container.innerHTML = "";

  if (!data.length) {
    return;
  }

  const maxValue = Math.max(
    ...data.map(item => item.value)
  );

  data.forEach((item, index) => {
    const column = document.createElement("div");
    column.className = "chart-column";

    const valueLabel = document.createElement("span");
    valueLabel.className = "bar-value";
    valueLabel.textContent = item.value;

    const bar = document.createElement("div");
    bar.className = "chart-bar";

    if (index === data.length - 1) {
      bar.classList.add("highlight");
    }

    const barHeight = maxValue > 0
      ? (item.value / maxValue) * 155
      : 0;

    bar.style.height = barHeight + "px";
    bar.title = item.day + ": " + item.value;

    const dayLabel = document.createElement("span");
    dayLabel.className = "chart-label";
    dayLabel.textContent = item.day;

    column.appendChild(valueLabel);
    column.appendChild(bar);
    column.appendChild(dayLabel);

    container.appendChild(column);
  });
}


// ============================================
// 9. CSV EXPORT HELPERS
// ============================================

function escapeCSV(value) {
  let text = String(value ?? "");

  // Prevent spreadsheet formula execution
  if (/^\s*[=+\-@\t\r]/.test(text)) {
    text = "'" + text;
  }

  return '"' + text.replace(/"/g, '""') + '"';
}

function downloadCSV(filename, headers, rows) {
  const content = [
    headers.map(escapeCSV).join(","),
    ...rows.map(row =>
      row.map(escapeCSV).join(",")
    )
  ].join("\r\n");

  const blob = new Blob(
    ["\uFEFF" + content],
    {
      type: "text/csv;charset=utf-8;"
    }
  );

  const url = URL.createObjectURL(blob);

  const link = document.createElement("a");
  link.href = url;
  link.download = filename;

  document.body.appendChild(link);
  link.click();
  link.remove();

  // Release the object URL after download starts
  setTimeout(() => {
    URL.revokeObjectURL(url);
  }, 1000);
}


// ============================================
// 10. EXPORT ANALYTICS OVERVIEW
// ============================================

function exportOverview() {
  const departments = getFilteredDepartments();

  const headers = [
    "Department",
    "Appointments",
    "Completed",
    "Attendance %",
    "Revenue LKR",
    "Average Wait Minutes"
  ];

  const rows = departments.map(department => [
    department.name,
    department.appointments,
    department.completed,
    department.attendance,
    department.revenue,
    department.wait
  ]);

  downloadCSV(
    "medicare_analytics_overview.csv",
    headers,
    rows
  );

  showFeedback(
    "Analytics overview exported successfully."
  );
}

const exportOverviewButton = document.getElementById(
  "exportOverview"
);

if (exportOverviewButton) {
  exportOverviewButton.addEventListener(
    "click",
    exportOverview
  );
}


// ============================================
// 11. DOWNLOADABLE REPORT DATA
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

      rows: departments.map(department => [
        department.name,
        department.appointments,
        department.completed,
        department.attendance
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

      rows: departments.map(department => [
        department.name,
        department.revenue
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

      rows: []
    };
  }

  return null;
}


// ============================================
// 12. SAFE HTML FOR PRINTED REPORTS
// ============================================

function escapeHTML(value) {
  return String(value ?? "")
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&#39;");
}


// ============================================
// 13. PRINTABLE PDF REPORTS
// ============================================

function printReport(report) {
  const printWindow = window.open("", "_blank");

  if (!printWindow) {
    showFeedback(
      "Please allow pop-ups to print this report."
    );
    return;
  }

  const headersHTML = report.headers
    .map(header => {
      return `<th>${escapeHTML(header)}</th>`;
    })
    .join("");

  const rowsHTML = report.rows
    .map(row => {
      const cells = row
        .map(value => {
          return `<td>${escapeHTML(value)}</td>`;
        })
        .join("");

      return `<tr>${cells}</tr>`;
    })
    .join("");

  const html = `
    <!DOCTYPE html>
    <html lang="en">
    <head>
      <meta charset="UTF-8">

      <title>${escapeHTML(report.title)}</title>

      <style>
        * {
          box-sizing: border-box;
        }

        body {
          font-family: Arial, sans-serif;
          padding: 30px;
          color: #14213d;
        }

        h1 {
          font-size: 23px;
          color: #2861ed;
        }

        h2 {
          font-size: 19px;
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

        th,
        td {
          padding: 12px;
          border: 1px solid #dce4ef;
          text-align: left;
        }

        th {
          background: #f2f6fc;
        }

        tr {
          break-inside: avoid;
        }

        @media print {
          body {
            padding: 10px;
          }
        }
      </style>
    </head>

    <body>
      <h1>MEDICARE CONNECT</h1>

      <h2>${escapeHTML(report.title)}</h2>

      <p>
        No reporting period selected.
      </p>

      <p>
        Illustrative clinic data
      </p>

      <table>
        <thead>
          <tr>${headersHTML}</tr>
        </thead>

        <tbody>
          ${rowsHTML}
        </tbody>
      </table>
    </body>
    </html>
  `;

  printWindow.document.open();
  printWindow.document.write(html);
  printWindow.document.close();

  printWindow.onload = function () {
    printWindow.focus();
    printWindow.print();
  };
}


// ============================================
// 14. REPORT DOWNLOAD HANDLERS
// ============================================

function downloadReport(reportType, format) {
  const report = getReportData(reportType);

  if (!report) {
    showFeedback("Report data is unavailable.");
    return;
  }

  if (format === "csv") {
    downloadCSV(
      `medicare_${reportType}_report.csv`,
      report.headers,
      report.rows
    );

    showFeedback(
      report.title + " downloaded as CSV."
    );

    return;
  }

  if (format === "pdf") {
    printReport(report);

    showFeedback(
      "Print preview opened. Select Save as PDF."
    );
  }
}

document.querySelectorAll(
  ".download-links button"
).forEach(button => {
  button.addEventListener("click", () => {
    const reportType = button.dataset.report;
    const format = button.dataset.format;

    downloadReport(reportType, format);
  });
});


// ============================================
// 15. DEPARTMENT AND COMPARISON FILTERS
// ============================================

if (departmentFilter) {
  departmentFilter.addEventListener(
    "change",
    () => {
      updateKpis();
      renderDepartmentTable();
    }
  );
}

if (compareFilter) {
  compareFilter.addEventListener(
    "change",
    updateKpis
  );
}

// ============================================
// 18. INITIALIZE PAGE
// ============================================

function initializePage() {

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
}

initializePage();

document.addEventListener("adminComponentsReady", () => {
  const globalSearch = document.getElementById("globalSearch");
  const notificationButton = document.getElementById("notificationButton");

  if (globalSearch) {
    globalSearch.addEventListener("keydown", (event) => {
      if (event.key !== "Enter") return;

      const query = globalSearch.value.toLowerCase().trim();

      if (!query) {
        showFeedback("Enter a department name to search.");
        return;
      }

      const match = departmentData.find(department =>
        department.name.toLowerCase().includes(query)
      );

      if (!match) {
        showFeedback("No matching department found.");
        return;
      }

      if (departmentFilter) {
        departmentFilter.value = match.name;
      }

      updateKpis();
      renderDepartmentTable();

      document.querySelector(".department-card")?.scrollIntoView({
        behavior: "smooth",
        block: "start"
      });

      showFeedback("Showing results for " + match.name + ".");
    });
  }

  if (notificationButton) {
    notificationButton.addEventListener("click", () => {
      window.location.href = "notifications.html";
    });
  }
});

document.addEventListener("keydown", (event) => {
  if ((event.ctrlKey || event.metaKey) &&
      event.key.toLowerCase() === "k") {
    const search = document.getElementById("globalSearch");

    if (search) {
      event.preventDefault();
      search.focus();
    }
  }
});
