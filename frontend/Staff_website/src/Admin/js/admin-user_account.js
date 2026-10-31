
// ===========================================
// MEDICARE CONNECT
// USER ACCOUNTS & PERMISSIONS
// Frontend demonstration
// ===========================================

// ===========================================
// SIDEBAR
// ===========================================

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
// DEMO ACCOUNT DATA
// ===========================================

const initialAccounts = [
  {
    id: "STF-00001",
    name: "Kasun De Silva",
    email: "kasun@medihouse.lk",
    role: "Administrator",
    department: "Administration",
    mfa: "Enabled",
    status: "Active"
  },
  {
    id: "STF-00123",
    name: "Dr. Nimesha Perera",
    email: "nimesha.perera@medihouse.lk",
    role: "Doctor",
    department: "General Medicine",
    mfa: "Enabled",
    status: "Active"
  },
  {
    id: "STF-00124",
    name: "Tharushi Silva",
    email: "tharushi@medihouse.lk",
    role: "Receptionist",
    department: "General Medicine",
    mfa: "Enabled",
    status: "Active"
  },
  {
    id: "STF-00138",
    name: "Sewwandi Jayasekara",
    email: "sewwandi@medihouse.lk",
    role: "Pharmacist",
    department: "Pharmacy",
    mfa: "Pending",
    status: "Invited"
  },
  {
    id: "STF-00126",
    name: "Ravindu Peiris",
    email: "ravindu.p@medihouse.lk",
    role: "Lab Technician",
    department: "Laboratory",
    mfa: "—",
    status: "Disabled"
  }
];

const STORAGE_KEY = "medicareAccountsDemo";
const MFA_STORAGE_KEY = "medicareRequireMFADemo";

function loadAccounts() {
  try {
    const saved = localStorage.getItem(STORAGE_KEY);
    if (saved) {
      const parsed = JSON.parse(saved);
      if (Array.isArray(parsed)) {
        return parsed;
      }
    }
  } catch (error) {
    console.error("Account loading failed:", error);
  }

  return initialAccounts.map(account => ({ ...account }));
}

let accounts = loadAccounts();
let currentPage = 1;
const pageSize = 5;

// Screenshot totals are illustrative.
// Only the visible sample accounts are available locally.

function saveAccounts() {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(accounts));
    return true;
  } catch (error) {
    console.error("Saving accounts failed:", error);
    showFeedback("Could not save account changes.", "error");
    return false;
  }
}

// ===========================================
// FEEDBACK
// ===========================================

function showFeedback(message, type = "success") {
  const feedback = document.getElementById("feedbackMessage");
  feedback.textContent = message;
  feedback.className = "feedback " + type;
}

// ===========================================
// FILTER ACCOUNTS
// ===========================================

const accountSearch = document.getElementById("accountSearch");
const roleFilter = document.getElementById("roleFilter");
const statusFilter = document.getElementById("statusFilter");

function getFilteredAccounts() {
  const search = accountSearch.value.toLowerCase().trim();
  const role = roleFilter.value;
  const status = statusFilter.value;

  return accounts.filter(account => {
    const matchesSearch =
      account.name.toLowerCase().includes(search) ||
      account.email.toLowerCase().includes(search) ||
      account.id.toLowerCase().includes(search);

    const matchesRole =
      role === "all" || account.role === role;

    const matchesStatus =
      status === "all" || account.status === status;

    return matchesSearch && matchesRole && matchesStatus;
  });
}

// ===========================================
// SAFE DOM HELPERS
// ===========================================

function createCell(text) {
  const cell = document.createElement("td");
  cell.textContent = text;
  return cell;
}

function createAction(label, handler) {
  const button = document.createElement("button");
  button.className = "table-action";
  button.type = "button";
  button.textContent = label;
  button.addEventListener("click", handler);
  return button;
}

// ===========================================
// RENDER ACCOUNT TABLE
// ===========================================

function renderAccounts() {
  const tbody = document.getElementById("accountsTableBody");
  tbody.innerHTML = "";

  const filtered = getFilteredAccounts();
  const totalPages = Math.max(1, Math.ceil(filtered.length / pageSize));

  if (currentPage > totalPages) {
    currentPage = totalPages;
  }

  const start = (currentPage - 1) * pageSize;
  const pageAccounts = filtered.slice(start, start + pageSize);

  if (pageAccounts.length === 0) {
    const row = document.createElement("tr");
    const cell = createCell("No matching accounts found.");
    cell.colSpan = 6;
    cell.style.padding = "25px";
    row.appendChild(cell);
    tbody.appendChild(row);
  }

  pageAccounts.forEach(account => {
    const row = document.createElement("tr");

    const userCell = document.createElement("td");

    const name = document.createElement("div");
    name.className = "user-name";
    name.textContent = account.name;

    const email = document.createElement("div");
    email.className = "user-email";
    email.textContent = account.email;

    userCell.append(name, email);
    row.appendChild(userCell);

    row.appendChild(createCell(account.role));
    row.appendChild(createCell(account.department));
    row.appendChild(createCell(account.mfa));

    const statusCell = document.createElement("td");
    const status = document.createElement("span");
    status.className = "status " + account.status.toLowerCase();
    status.textContent = account.status;
    statusCell.appendChild(status);
    row.appendChild(statusCell);

    const actionsCell = document.createElement("td");

    if (account.status === "Active") {
      if (account.role === "Administrator") {
        actionsCell.appendChild(
          createAction("View", () => openAccountDetails(account.id))
        );
      }

      actionsCell.appendChild(
        createAction("Reset", () => openActionModal(account.id, "reset"))
      );

      if (account.role !== "Administrator") {
        actionsCell.appendChild(
          createAction("· Disable", () => openActionModal(account.id, "disable"))
        );
      }
    }

    if (account.status === "Invited") {
      actionsCell.appendChild(
        createAction("Resend", () => openActionModal(account.id, "resend"))
      );
      actionsCell.appendChild(
        createAction("· Revoke", () => openActionModal(account.id, "revoke"))
      );
    }

    if (account.status === "Disabled") {
      actionsCell.appendChild(
        createAction("View", () => openAccountDetails(account.id))
      );
      actionsCell.appendChild(
        createAction("· Enable", () => openActionModal(account.id, "enable"))
      );
    }

    row.appendChild(actionsCell);
    tbody.appendChild(row);
  });

  const first = filtered.length ? start + 1 : 0;
  const last = Math.min(start + pageSize, filtered.length);

  document.getElementById("accountsShowing").textContent =
    `Showing ${first}–${last} of ${filtered.length} loaded accounts`;

  renderPagination(totalPages);
  updateSummary();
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
      renderAccounts();
    });

    pageNumbers.appendChild(button);
  }

  document.getElementById("previousPage").disabled =
    currentPage === 1;

  document.getElementById("nextPage").disabled =
    currentPage === totalPages;
}

document.getElementById("previousPage")
  .addEventListener("click", () => {
    if (currentPage > 1) {
      currentPage--;
      renderAccounts();
    }
  });

document.getElementById("nextPage")
  .addEventListener("click", () => {
    const pages = Math.ceil(getFilteredAccounts().length / pageSize);

    if (currentPage < pages) {
      currentPage++;
      renderAccounts();
    }
  });

[accountSearch, roleFilter, statusFilter].forEach(element => {
  element.addEventListener("input", () => {
    currentPage = 1;
    renderAccounts();
  });
});

// ===========================================
// SUMMARY COUNTS
// ===========================================

function updateSummary() {
  const active = accounts.filter(a => a.status === "Active").length;
  const invited = accounts.filter(a => a.status === "Invited").length;
  const disabled = accounts.filter(a => a.status === "Disabled").length;

  const mfaEnabled = accounts.filter(a =>
    a.status === "Active" && a.mfa === "Enabled"
  ).length;

  document.getElementById("staffCount").textContent = accounts.length;

  document.getElementById("mfaCount").textContent =
    `${mfaEnabled} / ${active}`;

  document.getElementById("pendingCount").textContent = invited;

  document.querySelector(".stat-card small").textContent =
    `${active} active • ${invited} invited • ${disabled} disabled`;
}

// ===========================================
// ACCOUNT MODAL
// ===========================================

const modal = document.getElementById("accountModal");
const modalTitle = document.getElementById("modalTitle");
const modalContent = document.getElementById("modalContent");
const modalConfirm = document.getElementById("modalConfirm");

let pendingAction = null;

function openModal() {
  modal.classList.add("show");
}

function closeModal() {
  modal.classList.remove("show");
  pendingAction = null;
}

document.getElementById("closeModal")
  .addEventListener("click", closeModal);

document.getElementById("modalCancel")
  .addEventListener("click", closeModal);

modal.addEventListener("click", event => {
  if (event.target === modal) {
    closeModal();
  }
});

function addModalLine(label, value) {
  const paragraph = document.createElement("p");
  const strong = document.createElement("strong");

  strong.textContent = label + ": ";
  paragraph.appendChild(strong);
  paragraph.appendChild(document.createTextNode(value));

  modalContent.appendChild(paragraph);
}

function openAccountDetails(id) {
  const account = accounts.find(a => a.id === id);
  if (!account) return;

  pendingAction = null;
  modalTitle.textContent = "Account details";
  modalContent.innerHTML = "";

  addModalLine("Name", account.name);
  addModalLine("Email", account.email);
  addModalLine("Employee ID", account.id);
  addModalLine("Role", account.role);
  addModalLine("Department", account.department);
  addModalLine("MFA", account.mfa);
  addModalLine("Status", account.status);

  modalConfirm.style.display = "none";
  openModal();
}

function openActionModal(id, action) {
  const account = accounts.find(a => a.id === id);
  if (!account) return;

  pendingAction = { id, action };

  const labels = {
    reset: "Reset password",
    disable: "Disable account",
    enable: "Enable account",
    resend: "Resend invitation",
    revoke: "Revoke invitation"
  };

  modalTitle.textContent = labels[action];
  modalContent.innerHTML = "";

  addModalLine("Staff member", account.name);
  addModalLine("Email", account.email);

  const descriptions = {
    reset: "A secure password reset request would be sent to this user.",
    disable: "The user will lose account access. Historical records will remain.",
    enable: "The account will be restored, subject to security checks.",
    resend: "A new invitation link would be generated for this user.",
    revoke: "The pending invitation will be revoked."
  };

  const message = document.createElement("p");
  message.textContent = descriptions[action];
  modalContent.appendChild(message);

  modalConfirm.style.display = "inline-flex";
  modalConfirm.textContent = "Confirm";
  openModal();
}

// ===========================================
// CONFIRM ACCOUNT ACTION
// ===========================================

modalConfirm.addEventListener("click", () => {
  if (!pendingAction) return;

  const { id, action } = pendingAction;
  const account = accounts.find(a => a.id === id);
  if (!account) return;

  if (action === "disable") {
    account.status = "Disabled";
    account.mfa = "—";
  }

  if (action === "enable") {
    // Restore only to invited status until account setup
    // and MFA enrollment are completed.
    account.status = "Invited";
    account.mfa = "Pending";
  }

  if (action === "revoke") {
    account.status = "Disabled";
    account.mfa = "—";
  }

  const stored = ["disable", "enable", "revoke"].includes(action);

  if (stored && !saveAccounts()) {
    return;
  }

  closeModal();
  renderAccounts();

  if (action === "reset" || action === "resend") {
    showFeedback(
      `${action === "reset" ? "Password reset" : "Invitation resend"} requested for ${account.name}. Email delivery requires backend integration.`
    );
  } else {
    showFeedback(
      `${account.name}: demo account status updated locally.`
    );
  }
});

// ===========================================
// INVITE STAFF USER
// ===========================================

const inviteForm = document.getElementById("inviteForm");

document.getElementById("inviteTopButton")
  .addEventListener("click", () => {
    document.getElementById("inviteSection")
      .scrollIntoView({ behavior: "smooth", block: "center" });

    document.getElementById("staffMember").focus();
  });

const staffMember = document.getElementById("staffMember");
const inviteEmail = document.getElementById("inviteEmail");

staffMember.addEventListener("change", () => {
  if (staffMember.value === "Sewwandi Jayasekara") {
    inviteEmail.value = "sewwandi@medihouse.lk";
  } else {
    inviteEmail.value = "";
  }
});

inviteForm.addEventListener("submit", event => {
  event.preventDefault();

  if (!inviteForm.reportValidity()) return;

  const name = staffMember.value;
  const email = inviteEmail.value.trim().toLowerCase();
  const role = document.getElementById("inviteRole").value;
  const department = document.getElementById("inviteDepartment").value;

  const duplicate = accounts.find(account =>
    account.email.toLowerCase() === email
  );

  if (duplicate) {
    showFeedback(
      "This email already belongs to an account. Use Resend for a pending invitation.",
      "error"
    );
    return;
  }

  // A real application must obtain the employee ID and
  // invitation token from the backend.
  const demoId = "DEMO-" + Date.now();

  const newAccount = {
    id: demoId,
    name,
    email,
    role,
    department,
    mfa: "Pending",
    status: "Invited"
  };

  accounts.push(newAccount);

  if (!saveAccounts()) {
    accounts.pop();
    return;
  }

  currentPage = 1;
  accountSearch.value = "";
  roleFilter.value = "all";
  statusFilter.value = "all";

  renderAccounts();

  showFeedback(
    `Demo invitation created for ${name}. No email has been sent; connect the backend invitation service.`
  );
});

// ===========================================
// MFA PROTECTION SETTING
// ===========================================

const requireMFA = document.getElementById("requireMFA");

try {
  const savedMFA = localStorage.getItem(MFA_STORAGE_KEY);

  if (savedMFA === "true") {
    requireMFA.checked = true;
  }
} catch (error) {
  console.error(error);
}

requireMFA.addEventListener("change", () => {
  if (!requireMFA.checked) {
    requireMFA.checked = true;

    showFeedback(
      "MFA is required for all new staff accounts and cannot be disabled in this demo.",
      "error"
    );
    return;
  }

  try {
    localStorage.setItem(MFA_STORAGE_KEY, "true");
    showFeedback("MFA requirement remains enabled.");
  } catch (error) {
    showFeedback("Unable to store MFA preference.", "error");
  }
});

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

  if (event.key === "Escape") {
    closeModal();
  }
});

globalSearch.addEventListener("keydown", event => {
  if (event.key === "Enter") {
    event.preventDefault();

    accountSearch.value = globalSearch.value;
    currentPage = 1;

    renderAccounts();

    document.querySelector(".accounts-card")
      .scrollIntoView({ behavior: "smooth" });
  }
});

// ===========================================
// NOTIFICATION NAVIGATION
// ===========================================

document.getElementById("notificationButton")
  .addEventListener("click", () => {
    window.location.href = "notifications.html";
  });

// ===========================================
// INITIAL RENDER
// ===========================================

renderAccounts();
