
"use strict";

// Frontend demo data
const invoices = [
  {
    id: "INV-2026-00342",
    transaction: "",
    patient: "Sahan Fernando",
    patientId: "MH-PT-0001",
    amount: 2500,
    paidAmount: 0,
    method: "",
    status: "Pending",
    date: "2026-12-08",
    notes: "Reception counter • General consultation"
  },
  {
    id: "INV-2026-00341",
    transaction: "TXN-2026-00792",
    patient: "Dilini Perera",
    patientId: "MH-PT-0002",
    amount: 5000,
    paidAmount: 5000,
    method: "Card",
    status: "Paid",
    date: "2026-12-08",
    notes: "Card terminal"
  },
  {
    id: "INV-2026-00340",
    transaction: "TXN-2026-00791",
    patient: "Nuwan Silva",
    patientId: "MH-PT-0003",
    amount: 3500,
    paidAmount: 3500,
    method: "Cash",
    status: "Paid",
    date: "2026-12-08",
    notes: "Reception counter"
  },
  {
    id: "INV-2026-00339",
    transaction: "TXN-2026-00790",
    patient: "Amali Jayasinghe",
    patientId: "MH-PT-0004",
    amount: 1500,
    paidAmount: 1500,
    method: "Bank transfer",
    status: "Paid",
    date: "2026-12-08",
    notes: "Bank transfer verified"
  },
  {
    id: "INV-2026-00338",
    transaction: "",
    patient: "Kumari Wijesinghe",
    patientId: "MH-PT-0006",
    amount: 4000,
    paidAmount: 0,
    method: "",
    status: "Pending",
    date: "2026-12-08",
    notes: "Not yet paid"
  }
];

let selectedInvoiceId = "INV-2026-00342";
let activeTab = "all";
let currentPage = 1;
const rowsPerPage = 5;

let toastTimeout = null;
let lastReceipt = null;

const $ = id => document.getElementById(id);

const searchInput = $("invoiceSearch");
const methodFilter = $("methodFilter");
const dateFilter = $("dateFilter");
const tableBody = $("invoiceTableBody");
const pagination = $("pagination");
const invoiceSelect = $("invoiceSelect");
const paymentAmount = $("paymentAmount");
const paymentMethod = $("paymentMethod");
const paymentDate = $("paymentDate");
const paymentNotes = $("paymentNotes");
const paymentForm = $("paymentForm");

// Mobile sidebar
const menuToggle = $("menuToggle");
const sidebar = $("sidebar");
const sidebarOverlay = $("sidebarOverlay");

function isMobileLayout() {
  return window.matchMedia("(max-width: 1050px)").matches;
}

function setSidebar(open) {
  const shouldOpen = Boolean(open && isMobileLayout());

  sidebar.classList.toggle("open", shouldOpen);
  sidebarOverlay.classList.toggle("show", shouldOpen);
  document.body.classList.toggle("sidebar-open", shouldOpen);

  menuToggle.setAttribute(
    "aria-expanded",
    String(shouldOpen)
  );

  menuToggle.setAttribute(
    "aria-label",
    shouldOpen ? "Close sidebar" : "Open sidebar"
  );

  const icon = menuToggle.querySelector("i");

  if (icon) {
    icon.classList.toggle("fa-bars", !shouldOpen);
    icon.classList.toggle("fa-xmark", shouldOpen);
  }
}

menuToggle.addEventListener("click", () => {
  setSidebar(!sidebar.classList.contains("open"));
});

sidebarOverlay.addEventListener("click", () => {
  setSidebar(false);
});

window.addEventListener("resize", () => {
  if (!isMobileLayout()) {
    setSidebar(false);
  }
});

sidebar.querySelectorAll("a").forEach(link => {
  link.addEventListener("click", () => {
    setSidebar(false);
  });
});

// Helpers
function escapeHTML(value) {
  return String(value).replace(/[&<>"']/g, character => ({
    "&": "&amp;",
    "<": "&lt;",
    ">": "&gt;",
    '"': "&quot;",
    "'": "&#39;"
  })[character]);
}

function money(amount) {
  return Number(amount).toLocaleString("en-LK", {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2
  });
}

function formatDate(dateString) {
  return new Date(`${dateString}T00:00:00`)
    .toLocaleDateString("en-GB", {
      day: "2-digit",
      month: "short",
      year: "numeric"
    });
}

function getSelectedInvoice() {
  return invoices.find(item => item.id === selectedInvoiceId);
}

function showToast(message) {
  const toast = $("toast");

  toast.textContent = message;
  toast.classList.add("show");

  clearTimeout(toastTimeout);

  toastTimeout = setTimeout(() => {
    toast.classList.remove("show");
  }, 3500);
}

// Tabs
document.querySelectorAll(".tab").forEach(button => {
  button.addEventListener("click", () => {
    document.querySelectorAll(".tab").forEach(tab => {
      tab.classList.remove("active");
    });

    button.classList.add("active");
    activeTab = button.dataset.status;
    currentPage = 1;

    renderInvoices();
  });
});

// Filter invoices
function getFilteredInvoices() {
  const search = searchInput.value.toLowerCase().trim();
  const method = methodFilter.value;
  const dateRange = dateFilter.value;

  return invoices.filter(item => {
    const searchMatch = [
      item.id,
      item.transaction,
      item.patient,
      item.patientId
    ].some(value => value.toLowerCase().includes(search));

    const statusMatch =
      activeTab === "all" || item.status === activeTab;

    const methodMatch =
      method === "all" || item.method === method;

    const dateMatch =
      dateRange === "all" ||
      (dateRange === "today" && item.date === "2026-12-08") ||
      (dateRange === "month" && item.date.startsWith("2026-12"));

    return (
      searchMatch &&
      statusMatch &&
      methodMatch &&
      dateMatch
    );
  });
}

// Render invoice table
function renderInvoices() {
  const filtered = getFilteredInvoices();

  const totalPages = Math.max(
    1,
    Math.ceil(filtered.length / rowsPerPage)
  );

  currentPage = Math.min(currentPage, totalPages);

  const start = (currentPage - 1) * rowsPerPage;
  const visible = filtered.slice(start, start + rowsPerPage);

  tableBody.innerHTML = "";

  if (visible.length === 0) {
    tableBody.innerHTML = `
      <tr>
        <td colspan="6" style="text-align:center;padding:28px">
          No invoices found.
        </td>
      </tr>
    `;
  }

  visible.forEach(item => {
    const row = document.createElement("tr");

    if (item.id === selectedInvoiceId) {
      row.classList.add("selected-row");
    }

    const actionLabel =
      item.status === "Paid" ? "View receipt" : "Record payment";

    row.innerHTML = `
      <td>
        <span class="invoice-id">${escapeHTML(item.id)}</span>
        <span class="invoice-sub">
          ${escapeHTML(item.transaction || "Not yet paid")}
        </span>
      </td>

      <td>
        <span class="patient-name">${escapeHTML(item.patient)}</span>
        <span class="patient-id">${escapeHTML(item.patientId)}</span>
      </td>

      <td>${money(item.amount)}</td>

      <td>${escapeHTML(item.method || "—")}</td>

      <td>
        <span class="status-text ${item.status.toLowerCase()}">
          ● ${escapeHTML(item.status)}
        </span>
      </td>

      <td>
        <button type="button" class="table-action">
          ${actionLabel}
        </button>
      </td>
    `;

    row.querySelector(".table-action").addEventListener(
      "click",
      () => {
        if (item.status === "Paid") {
          openReceipt(item);
        } else {
          selectInvoice(item.id, true);
        }
      }
    );

    tableBody.appendChild(row);
  });

  const first = filtered.length ? start + 1 : 0;
  const last = Math.min(start + rowsPerPage, filtered.length);

  $("tableCount").textContent =
    `Showing ${first}–${last} of ${filtered.length} loaded invoices`;

  renderPagination(totalPages);
}

// Pagination
function renderPagination(totalPages) {
  pagination.innerHTML = "";

  function addButton(label, page, active = false, disabled = false) {
    const button = document.createElement("button");

    button.type = "button";
    button.textContent = label;
    button.disabled = disabled;

    if (active) {
      button.classList.add("active");
      button.setAttribute("aria-current", "page");
    }

    button.addEventListener("click", () => {
      currentPage = page;
      renderInvoices();
    });

    pagination.appendChild(button);
  }

  addButton("‹", currentPage - 1, false, currentPage === 1);

  for (let page = 1; page <= totalPages; page++) {
    addButton(String(page), page, page === currentPage);
  }

  addButton(
    "›",
    currentPage + 1,
    false,
    currentPage === totalPages
  );
}

// Populate unpaid invoices
function populateInvoiceDropdown() {
  invoiceSelect.innerHTML = "";

  invoices
    .filter(item => item.status !== "Paid")
    .forEach(item => {
      const option = document.createElement("option");

      option.value = item.id;
      option.textContent = `${item.id} • ${item.patient}`;

      invoiceSelect.appendChild(option);
    });
}

// Select an invoice
function selectInvoice(id, scrollToForm = false) {
  const item = invoices.find(invoice => invoice.id === id);

  if (!item || item.status === "Paid") return;

  selectedInvoiceId = id;
  invoiceSelect.value = id;

  $("selectedInvoiceText").textContent =
    `Selected: ${item.id} • ${item.patient}`;

  paymentAmount.value = (
    item.amount - item.paidAmount
  ).toFixed(2);

  paymentMethod.value = "Cash";
  paymentNotes.value = item.notes || "";

  renderInvoices();

  if (scrollToForm) {
    $("recordPaymentSection").scrollIntoView({
      behavior: "smooth",
      block: "center"
    });
  }
}

invoiceSelect.addEventListener("change", () => {
  selectInvoice(invoiceSelect.value);
});

// Record payment
paymentForm.addEventListener("submit", event => {
  event.preventDefault();

  const item = getSelectedInvoice();

  if (!item || item.status === "Paid") {
    showToast("Please select an unpaid invoice.");
    return;
  }

  const amount = Number(paymentAmount.value);

  const remaining = Number(
    (item.amount - item.paidAmount).toFixed(2)
  );

  if (!Number.isFinite(amount) || amount <= 0) {
    showToast("Enter a valid payment amount.");
    return;
  }

  if (amount > remaining) {
    showToast(
      `Payment cannot exceed LKR ${money(remaining)}.`
    );
    return;
  }

  if (!paymentDate.value) {
    showToast("Please select the payment date.");
    return;
  }

  const confirmed = window.confirm(
    `Record LKR ${money(amount)} against ${item.id}?`
  );

  if (!confirmed) return;

  // Demo payment: no backend transaction is created.
  item.paidAmount = Number(
    (item.paidAmount + amount).toFixed(2)
  );

  item.method = paymentMethod.value;
  item.date = paymentDate.value;
  item.notes = paymentNotes.value;

  item.status =
    item.paidAmount >= item.amount ? "Paid" : "Pending";

  const transactionId = `DEMO-TXN-${Date.now()}`;

  item.transaction = transactionId;

  lastReceipt = {
    invoiceId: item.id,
    transactionId,
    patient: item.patient,
    patientId: item.patientId,
    amount,
    method: item.method,
    date: item.date,
    notes: item.notes,
    demo: true
  };

  populateInvoiceDropdown();

  if (item.status === "Paid") {
    const nextUnpaid = invoices.find(
      invoice => invoice.status !== "Paid"
    );

    if (nextUnpaid) {
      selectInvoice(nextUnpaid.id);
    } else {
      selectedInvoiceId = "";
      paymentForm.reset();

      $("selectedInvoiceText").textContent =
        "All loaded invoices are paid.";
    }
  } else {
    selectInvoice(item.id);
  }

  renderInvoices();
  showReceipt(lastReceipt);

  showToast("Demo payment recorded in this browser session.");
});

// Receipt
function receiptLine(label, value) {
  return `
    <div class="receipt-line">
      <span>${escapeHTML(label)}</span>
      <span>${escapeHTML(value)}</span>
    </div>
  `;
}

function showReceipt(receipt) {
  $("receiptContent").innerHTML = `
    <div class="receipt-title">
      <h3>MEDICARE CONNECT</h3>
      <p>DEMO PAYMENT RECEIPT — NOT VALID FOR ACCOUNTING</p>
    </div>

    ${receiptLine("Invoice", receipt.invoiceId)}
    ${receiptLine("Transaction", receipt.transactionId)}
    ${receiptLine("Patient", receipt.patient)}
    ${receiptLine("Patient ID", receipt.patientId)}
    ${receiptLine("Date", formatDate(receipt.date))}
    ${receiptLine("Payment method", receipt.method)}
    ${receiptLine("Amount received", `LKR ${money(receipt.amount)}`)}
    ${receiptLine("Reference / notes", receipt.notes || "—")}
  `;

  $("receiptModal").classList.add("show");
}

function openReceipt(item) {
  if (!item.transaction.startsWith("DEMO-TXN-")) {
    showToast(
      "Original receipt is not available in this frontend demo."
    );
    return;
  }

  if (
    !lastReceipt ||
    lastReceipt.transactionId !== item.transaction
  ) {
    showToast("Receipt details are unavailable in this session.");
    return;
  }

  showReceipt(lastReceipt);
}

function closeReceipt() {
  $("receiptModal").classList.remove("show");
}

$("closeReceipt").addEventListener("click", closeReceipt);
$("doneReceipt").addEventListener("click", closeReceipt);

$("printReceipt").addEventListener("click", () => {
  window.print();
});

$("receiptModal").addEventListener("click", event => {
  if (event.target.id === "receiptModal") {
    closeReceipt();
  }
});

// Keyboard controls
document.addEventListener("keydown", event => {
  if (event.key === "Escape") {
    closeReceipt();
    setSidebar(false);
  }
});

// Record payment top button
$("recordPaymentTop").addEventListener("click", () => {
  $("recordPaymentSection").scrollIntoView({
    behavior: "smooth",
    block: "center"
  });

  invoiceSelect.focus();
});

// Export transactions to CSV
$("exportBtn").addEventListener("click", () => {
  const headers = [
    "Invoice ID",
    "Transaction ID",
    "Patient",
    "Patient ID",
    "Amount",
    "Paid Amount",
    "Method",
    "Status",
    "Date"
  ];

  const rows = getFilteredInvoices().map(item => [
    item.id,
    item.transaction,
    item.patient,
    item.patientId,
    item.amount,
    item.paidAmount,
    item.method,
    item.status,
    item.date
  ]);

  function csvValue(value) {
    let text = String(value);

    if (/^[\s]*[=+\-@\t\r]/.test(text)) {
      text = "'" + text;
    }

    return `"${text.replace(/"/g, '""')}"`;
  }

  const csv = [headers, ...rows]
    .map(row => row.map(csvValue).join(","))
    .join("\r\n");

  const blob = new Blob(["\uFEFF" + csv], {
    type: "text/csv;charset=utf-8;"
  });

  const url = URL.createObjectURL(blob);
  const link = document.createElement("a");

  link.href = url;
  link.download = "payment_transactions.csv";

  document.body.appendChild(link);
  link.click();
  link.remove();

  setTimeout(() => URL.revokeObjectURL(url), 1000);

  showToast("Loaded demo transactions exported.");
});

// Filters
searchInput.addEventListener("input", () => {
  currentPage = 1;
  renderInvoices();
});

methodFilter.addEventListener("change", () => {
  currentPage = 1;
  renderInvoices();
});

dateFilter.addEventListener("change", () => {
  currentPage = 1;
  renderInvoices();
});

// Header search
$("globalSearch").addEventListener("keydown", event => {
  if (event.key !== "Enter") return;

  event.preventDefault();

  searchInput.value = event.target.value;
  currentPage = 1;
  renderInvoices();

  document.querySelector(".invoices-card").scrollIntoView({
    behavior: "smooth",
    block: "start"
  });
});

// Initialize page
function initializePage() {
  setSidebar(false);

  paymentDate.value = "2026-12-08";

  populateInvoiceDropdown();
  renderInvoices();

  const selected = getSelectedInvoice();

  if (selected) {
    selectInvoice(selected.id);
  }
}

initializePage();
