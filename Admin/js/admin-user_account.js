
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
let previousBodyOverflow = "";

function loadAccounts() {
  try {
    const saved = localStorage.getItem(STORAGE_KEY);

    if (saved) {
      const parsed = JSON.parse(saved);

      if (Array.isArray(parsed)) {
        const valid = parsed.every(account =>
          account &&
          typeof account.id === "string" &&
          typeof account.name === "string" &&
          typeof account.email === "string" &&
          typeof account.role === "string" &&
          typeof account.department === "string" &&
          typeof account.mfa === "string" &&
          typeof account.status === "string"
        );

        if (valid) {
          return parsed;
        }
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

    showFeedback(
      "Could not save account changes.",
      "error"
    );

    return false;
  }
}

function showFeedback(message, type = "success") {
  const feedback = $("feedbackMessage");

  if (!feedback) return;

  feedback.textContent = message;
  feedback.className = "feedback " + type;
}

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

const modal = $("accountModal");
const modalTitle = $("modalTitle");
const modalContent = $("modalContent");
const modalConfirm = $("modalConfirm");

function openModal() {
  lastFocusedElement = document.activeElement;
  previousBodyOverflow = document.body.style.overflow;

  modal.classList.add("show");
  modal.setAttribute("aria-hidden", "false");
  modal.setAttribute("aria-modal", "true");
  modal.setAttribute("role", "dialog");

  document.body.style.overflow = "hidden";
  $("closeModal").focus();
}

function closeModal() {
  if (!modal.classList.contains("show")) return;

  modal.classList.remove("show");
  modal.setAttribute("aria-hidden", "true");

  pendingAction = null;
  document.body.style.overflow = previousBodyOverflow;

  if (lastFocusedElement?.isConnected) {
    lastFocusedElement.focus();
  }
}

$("closeModal").addEventListener("click", closeModal);
$("modalCancel").addEventListener("click", closeModal);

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
  paragraph.appendChild(
    document.createTextNode(String(value))
  );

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

function isAllowedAction(account, action) {
  if (action === "reset") {
    return account.status === "Active";
  }

  if (action === "disable") {
    return (
      account.status === "Active" &&
      account.role !== "Administrator"
    );
  }

  if (action === "enable") {
    return account.status === "Disabled";
  }

  if (action === "resend" || action === "revoke") {
    return account.status === "Invited";
  }

  return false;
}

function openActionModal(id, action) {
  const account = accounts.find(item => item.id === id);

  if (!account || !isAllowedAction(account, action)) {
    showFeedback(
      "This account action is not available.",
      "error"
    );
    return;
  }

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

modalConfirm.addEventListener("click", () => {
  if (!pendingAction) return;

  const { id, action } = pendingAction;
  const account = accounts.find(item => item.id === id);

  if (!account || !isAllowedAction(account, action)) {
    closeModal();

    showFeedback(
      "Account state changed or the action is unavailable.",
      "error"
    );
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

  if (!name || !email || !role || !department) {
    showFeedback(
      "Please complete all invitation fields.",
      "error"
    );
    return;
  }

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

    showFeedback(
      "Demo MFA requirement remains enabled."
    );
  } catch (error) {
    console.error("Unable to save MFA preference:", error);

    showFeedback(
      "Unable to save the demo MFA preference.",
      "error"
    );
  }
});

function setupNavbarEvents() {
  const globalSearch = $("globalSearch");

  const notificationButton =
    $("notificationButton") || $("notificationBtn");

  if (
    globalSearch &&
    !globalSearch.dataset.userAccountsReady
  ) {
    globalSearch.dataset.userAccountsReady = "true";

    globalSearch.addEventListener("keydown", event => {
      if (event.key !== "Enter") return;

      event.preventDefault();

      accountSearch.value = globalSearch.value;
      currentPage = 1;
      renderAccounts();

      document.querySelector(".accounts-card")?.scrollIntoView({
        behavior: "smooth",
        block: "start"
      });
    });
  }

  if (
    notificationButton &&
    !notificationButton.dataset.userAccountsReady
  ) {
    notificationButton.dataset.userAccountsReady = "true";

    notificationButton.addEventListener("click", () => {
      window.location.href = "notifications.html";
    });
  }
}

document.addEventListener(
  "adminComponentsReady",
  setupNavbarEvents
);

setupNavbarEvents();

document.addEventListener("keydown", event => {
  if (
    event.key === "Escape" &&
    modal.classList.contains("show")
  ) {
    event.preventDefault();
    event.stopImmediatePropagation();
    closeModal();
    return;
  }

  if (
    event.key === "Tab" &&
    modal.classList.contains("show")
  ) {
    const focusable = [
      ...modal.querySelectorAll(
        "button:not([disabled]), input:not([disabled]), select:not([disabled])"
      )
    ].filter(element => element.offsetParent !== null);

    if (!focusable.length) {
      event.preventDefault();
      return;
    }

    const first = focusable[0];
    const last = focusable[focusable.length - 1];

    if (
      event.shiftKey &&
      document.activeElement === first
    ) {
      event.preventDefault();
      last.focus();
    } else if (
      !event.shiftKey &&
      document.activeElement === last
    ) {
      event.preventDefault();
      first.focus();
    }

    return;
  }

  if (
    (event.ctrlKey || event.metaKey) &&
    event.key.toLowerCase() === "k"
  ) {
    if (modal.classList.contains("show")) return;

    event.preventDefault();

    const globalSearch = $("globalSearch");

    const target =
      globalSearch && globalSearch.offsetParent !== null
        ? globalSearch
        : accountSearch;

    target.focus();
  }
});

function initializePage() {
  renderAccounts();
}

initializePage();
