
"use strict";

// Demo account records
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

const $ = id => document.getElementById(id);

let accounts = loadAccounts();
let currentPage = 1;
const pageSize = 5;

let pendingAction = null;
let lastFocusedElement = null;

// Sidebar
const menuToggle = $("menuToggle");
const sidebar = $("sidebar");
const sidebarOverlay = $("sidebarOverlay");

function mobileLayout() {
  return window.matchMedia("(max-width: 1050px)").matches;
}

function setSidebar(open) {
  const shouldOpen = Boolean(open && mobileLayout());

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

  icon.classList.toggle("fa-bars", !shouldOpen);
  icon.classList.toggle("fa-xmark", shouldOpen);
}

menuToggle.addEventListener("click", () => {
  const opening = !sidebar.classList.contains("open");
  setSidebar(opening);

  if (opening) {
    sidebar.querySelector("a")?.focus();
  }
});

sidebarOverlay.addEventListener("click", () => {
  setSidebar(false);
  menuToggle.focus();
});

sidebar.querySelectorAll("a").forEach(link => {
  link.addEventListener("click", () => {
    setSidebar(false);
  });
});

window.addEventListener("resize", () => {
  if (!mobileLayout()) {
    setSidebar(false);
  }
});

// Demo local storage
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

function saveAccounts() {
  try {
    localStorage.setItem(
      STORAGE_KEY,
      JSON.stringify(accounts)
    );
    return true;
  } catch (error) {
    console.error("Saving accounts failed:", error);
    showFeedback("Could not save account changes.", "error");
    return false;
  }
}

function showFeedback(message, type = "success") {
  const feedback = $("feedbackMessage");
  feedback.textContent = message;
  feedback.className = "feedback " + type;
}

// Safe DOM helpers
function createCell(text) {
  const cell = document.createElement("td");
  cell.textContent = text;
  return cell;
}

function createAction(label, handler) {
  const button = document.createElement("button");
  button.type = "button";
  button.className = "table-action";
  button.textContent = label;
  button.addEventListener("click", handler);
  return button;
}

// Filters
const accountSearch = $("accountSearch");
const roleFilter = $("roleFilter");
const statusFilter = $("statusFilter");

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

// Accounts table
function renderAccounts() {
  const tbody = $("accountsTableBody");
  tbody.innerHTML = "";

  const filtered = getFilteredAccounts();

  const totalPages = Math.max(
    1,
    Math.ceil(filtered.length / pageSize)
  );

  currentPage = Math.min(currentPage, totalPages);

  const start = (currentPage - 1) * pageSize;
  const pageAccounts = filtered.slice(
    start,
    start + pageSize
  );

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

    status.className =
      "status " + account.status.toLowerCase();

    status.textContent = account.status;
    statusCell.appendChild(status);
    row.appendChild(statusCell);

    const actionsCell = document.createElement("td");

    actionsCell.appendChild(
      createAction("View", () => openAccountDetails(account.id))
    );

    if (account.status === "Active") {
      actionsCell.appendChild(
        createAction("Reset", () =>
          openActionModal(account.id, "reset")
        )
      );

      if (account.role !== "Administrator") {
        actionsCell.appendChild(
          createAction("· Disable", () =>
            openActionModal(account.id, "disable")
          )
        );
      }
    }

    if (account.status === "Invited") {
      actionsCell.appendChild(
        createAction("Resend", () =>
          openActionModal(account.id, "resend")
        )
      );

      actionsCell.appendChild(
        createAction("· Revoke", () =>
          openActionModal(account.id, "revoke")
        )
      );
    }

    if (account.status === "Disabled") {
      actionsCell.appendChild(
        createAction("· Enable", () =>
          openActionModal(account.id, "enable")
        )
      );
    }

    row.appendChild(actionsCell);
    tbody.appendChild(row);
  });

  const first = filtered.length ? start + 1 : 0;
  const last = Math.min(start + pageSize, filtered.length);

  $("accountsShowing").textContent =
    `Showing ${first}–${last} of ${filtered.length} loaded accounts`;

  renderPagination(totalPages);
  updateSummary();
}

// Pagination
function renderPagination(totalPages) {
  const pageNumbers = $("pageNumbers");
  pageNumbers.innerHTML = "";

  for (let page = 1; page <= totalPages; page++) {
    const button = document.createElement("button");

    button.type = "button";
    button.textContent = page;

    if (page === currentPage) {
      button.classList.add("current");
      button.setAttribute("aria-current", "page");
    }

    button.addEventListener("click", () => {
      currentPage = page;
      renderAccounts();
    });

    pageNumbers.appendChild(button);
  }

  $("previousPage").disabled = currentPage === 1;
  $("nextPage").disabled = currentPage === totalPages;
}

$("previousPage").addEventListener("click", () => {
  if (currentPage > 1) {
    currentPage--;
    renderAccounts();
  }
});

$("nextPage").addEventListener("click", () => {
  const totalPages = Math.max(
    1,
    Math.ceil(getFilteredAccounts().length / pageSize)
  );

  if (currentPage < totalPages) {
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

// Statistics
function updateSummary() {
  const active = accounts.filter(
    account => account.status === "Active"
  ).length;

  const invited = accounts.filter(
    account => account.status === "Invited"
  ).length;

  const disabled = accounts.filter(
    account => account.status === "Disabled"
  ).length;

  const mfaEnabled = accounts.filter(
    account =>
      account.status === "Active" &&
      account.mfa === "Enabled"
  ).length;

  const adminCount = accounts.filter(
    account => account.role === "Administrator"
  ).length;

  $("staffCount").textContent = accounts.length;
  $("mfaCount").textContent = `${mfaEnabled} / ${active}`;
  $("adminCount").textContent = adminCount;
  $("pendingCount").textContent = invited;

  $("staffSummary").textContent =
    `${active} active • ${invited} invited • ${disabled} disabled`;
}

// Modal
const modal = $("accountModal");
const modalTitle = $("modalTitle");
const modalContent = $("modalContent");
const modalConfirm = $("modalConfirm");

function openModal() {
  lastFocusedElement = document.activeElement;
  modal.classList.add("show");
  modal.setAttribute("aria-hidden", "false");
  document.body.style.overflow = "hidden";
  $("closeModal").focus();
}

function closeModal() {
  if (!modal.classList.contains("show")) return;

  modal.classList.remove("show");
  modal.setAttribute("aria-hidden", "true");
  pendingAction = null;
  document.body.style.overflow = "";

  if (lastFocusedElement?.isConnected) {
    lastFocusedElement.focus();
  }
}

$("closeModal").addEventListener("click", closeModal);
$("modalCancel").addEventListener("click", closeModal);

modal.addEventListener("click", event => {
  if (event.target === modal) closeModal();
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
  const account = accounts.find(item => item.id === id);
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
  const account = accounts.find(item => item.id === id);
  if (!account) return;

  pendingAction = { id, action };

  const labels = {
    reset: "Reset password",
    disable: "Disable account",
    enable: "Enable account",
    resend: "Resend invitation",
    revoke: "Revoke invitation"
  };

  const descriptions = {
    reset: "A secure password reset request would be sent to this user. This demo does not send email.",
    disable: "The demo account will be marked disabled. Real access will not change.",
    enable: "The demo account will return to invited status until setup and MFA are completed.",
    resend: "A new invitation would be generated. This demo does not send email.",
    revoke: "The pending demo invitation will be marked disabled."
  };

  modalTitle.textContent = labels[action];
  modalContent.innerHTML = "";

  addModalLine("Staff member", account.name);
  addModalLine("Email", account.email);

  const message = document.createElement("p");
  message.textContent = descriptions[action];
  modalContent.appendChild(message);

  modalConfirm.style.display = "inline-flex";
  modalConfirm.textContent = "Confirm";

  openModal();
}

// Confirm demo account action
modalConfirm.addEventListener("click", () => {
  if (!pendingAction) return;

  const { id, action } = pendingAction;
  const account = accounts.find(item => item.id === id);

  if (!account) {
    closeModal();
    return;
  }

  const oldStatus = account.status;
  const oldMfa = account.mfa;

  if (action === "disable" || action === "revoke") {
    account.status = "Disabled";
    account.mfa = "—";
  }

  if (action === "enable") {
    account.status = "Invited";
    account.mfa = "Pending";
  }

  const needsSave = [
    "disable",
    "enable",
    "revoke"
  ].includes(action);

  if (needsSave && !saveAccounts()) {
    account.status = oldStatus;
    account.mfa = oldMfa;
    return;
  }

  closeModal();
  renderAccounts();

  if (action === "reset") {
    showFeedback(
      `Password reset preview for ${account.name}. No email was sent.`
    );
  } else if (action === "resend") {
    showFeedback(
      `Invitation resend preview for ${account.name}. No email was sent.`
    );
  } else {
    showFeedback(
      `${account.name}: demo status updated locally. Real account access is unchanged.`
    );
  }
});

// Invite staff
const inviteForm = $("inviteForm");
const staffMember = $("staffMember");
const inviteEmail = $("inviteEmail");

$("inviteTopButton").addEventListener("click", () => {
  $("inviteSection").scrollIntoView({
    behavior: "smooth",
    block: "center"
  });

  staffMember.focus();
});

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
  const role = $("inviteRole").value;
  const department = $("inviteDepartment").value;

  const duplicate = accounts.some(
    account => account.email.toLowerCase() === email
  );

  if (duplicate) {
    showFeedback(
      "This email already belongs to an account. Use Resend for a pending invitation.",
      "error"
    );
    return;
  }

  const newAccount = {
    id: "DEMO-" + Date.now(),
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

  accountSearch.value = "";
  roleFilter.value = "all";
  statusFilter.value = "all";
  currentPage = 1;

  renderAccounts();

  showFeedback(
    `Demo invitation created for ${name}. No email has been sent; backend integration is required.`
  );
});

// MFA demo setting
const requireMFA = $("requireMFA");

requireMFA.checked = true;

requireMFA.addEventListener("change", () => {
  if (!requireMFA.checked) {
    requireMFA.checked = true;

    showFeedback(
      "MFA cannot be disabled in this demo. Real enforcement requires backend security configuration.",
      "error"
    );
    return;
  }

  try {
    localStorage.setItem(MFA_STORAGE_KEY, "true");
    showFeedback("Demo MFA requirement remains enabled.");
  } catch (error) {
    showFeedback(
      "Unable to save the demo MFA preference.",
      "error"
    );
  }
});

// Global search
const globalSearch = $("globalSearch");

document.addEventListener("keydown", event => {
  if (event.key === "Escape") {
    if (modal.classList.contains("show")) {
      closeModal();
    } else if (sidebar.classList.contains("open")) {
      setSidebar(false);
      menuToggle.focus();
    }
  }

  if (
    (event.ctrlKey || event.metaKey) &&
    event.key.toLowerCase() === "k"
  ) {
    event.preventDefault();

    if (globalSearch.offsetParent !== null) {
      globalSearch.focus();
    } else {
      accountSearch.focus();
    }
  }

  if (event.key === "Tab" && modal.classList.contains("show")) {
    const focusable = [...modal.querySelectorAll(
      "button:not([disabled]), input:not([disabled]), select:not([disabled])"
    )].filter(element => element.offsetParent !== null);

    if (!focusable.length) return;

    const first = focusable[0];
    const last = focusable[focusable.length - 1];

    if (event.shiftKey && document.activeElement === first) {
      event.preventDefault();
      last.focus();
    } else if (
      !event.shiftKey &&
      document.activeElement === last
    ) {
      event.preventDefault();
      first.focus();
    }
  }

  if (
    event.key === "Tab" &&
    sidebar.classList.contains("open") &&
    !modal.classList.contains("show")
  ) {
    const focusable = [
      menuToggle,
      ...sidebar.querySelectorAll("a")
    ].filter(element => element.offsetParent !== null);

    const first = focusable[0];
    const last = focusable[focusable.length - 1];

    if (event.shiftKey && document.activeElement === first) {
      event.preventDefault();
      last.focus();
    } else if (
      !event.shiftKey &&
      document.activeElement === last
    ) {
      event.preventDefault();
      first.focus();
    }
  }
});

globalSearch.addEventListener("keydown", event => {
  if (event.key !== "Enter") return;

  event.preventDefault();

  accountSearch.value = globalSearch.value;
  currentPage = 1;
  renderAccounts();

  document.querySelector(".accounts-card").scrollIntoView({
    behavior: "smooth",
    block: "start"
  });
});

// Notifications
$("notificationButton").addEventListener("click", () => {
  window.location.href = "notifications.html";
});

// Current Sri Lankan date
function updateCurrentDate() {
  $("currentDate").textContent =
    new Intl.DateTimeFormat("en-GB", {
      timeZone: "Asia/Colombo",
      weekday: "short",
      day: "2-digit",
      month: "short",
      year: "numeric"
    }).format(new Date()) + " • Asia/Colombo";
}

// Initial page setup
function initializePage() {
  setSidebar(false);
  updateCurrentDate();
  renderAccounts();
}

initializePage();
