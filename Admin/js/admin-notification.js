
"use strict";

// Demo data only. No real messages are sent.

const demoToday = "2026-12-08";

let notifications = [
  {
    id: "NTF-2026-00846",
    title: "Appointment confirmation",
    recipient: "Sahan Fernando",
    recipientId: "MH-PT-0001",
    channel: "SMS",
    sentAt: "2026-12-08T08:15:00",
    status: "Delivered",
    message: "Your appointment has been confirmed."
  },
  {
    id: "NTF-2026-00845",
    title: "Report available",
    recipient: "Nuwan Silva",
    recipientId: "MH-PT-0003",
    channel: "Email",
    sentAt: "2026-12-08T08:10:00",
    status: "Delivered",
    message: "A new medical report is available in your secure patient portal."
  },
  {
    id: "NTF-2026-00844",
    title: "Queue update",
    recipient: "Dilini Perera",
    recipientId: "MH-PT-0002",
    channel: "Portal",
    sentAt: "2026-12-08T08:05:00",
    status: "Delivered",
    message: "Your consultation queue has been updated."
  },
  {
    id: "NTF-2026-00843",
    title: "Payment reminder",
    recipient: "Kumari Wijesinghe",
    recipientId: "MH-PT-0006",
    channel: "SMS",
    sentAt: "2026-12-08T08:00:00",
    status: "Failed",
    message: "You have an outstanding clinic payment. Please contact reception."
  },
  {
    id: "NTF-2026-00842",
    title: "Staff session reminder",
    recipient: "Clinical staff",
    recipientId: "Morning shift",
    channel: "Email",
    sentAt: "2026-12-08T07:30:00",
    status: "Delivered",
    message: "Reminder: Morning clinical session starts at 08:00 AM."
  }
];

const patients = [
  { id: "MH-PT-0001", name: "Sahan Fernando" },
  { id: "MH-PT-0002", name: "Dilini Perera" },
  { id: "MH-PT-0003", name: "Nuwan Silva" },
  { id: "MH-PT-0006", name: "Kumari Wijesinghe" }
];

const staff = [
  { id: "STF-00001", name: "Kasun De Silva" },
  { id: "STF-00123", name: "Dr. Nimesha Perera" },
  { id: "STF-00124", name: "Tharushi Silva" },
  { id: "GROUP-CLINICAL", name: "Clinical staff" }
];

let scheduledMessages = [
  {
    id: "SCH-001",
    title: "Tomorrow’s appointment reminders",
    recipient: "14 patients",
    channel: "SMS",
    scheduledAt: "2026-12-09T08:00:00"
  },
  {
    id: "SCH-002",
    title: "Evening session staff reminder",
    recipient: "Clinical staff",
    channel: "Email",
    scheduledAt: "2026-12-08T15:00:00"
  }
];

const demoStatistics = {
  sent: 248,
  delivered: 242,
  failed: 6,
  scheduled: 18
};

let filteredNotifications = [];
let currentPage = 1;
const rowsPerPage = 5;
let pendingNotification = null;

const $ = id => document.getElementById(id);

// Sidebar

const menuToggle = $("menuToggle");
const sidebar = $("sidebar");
const sidebarOverlay = $("sidebarOverlay");

function setSidebar(open) {
  const shouldOpen = open && window.innerWidth <= 1050;

  sidebar.classList.toggle("open", shouldOpen);
  sidebarOverlay.classList.toggle("show", shouldOpen);
  document.body.classList.toggle("sidebar-open", shouldOpen);

  menuToggle.setAttribute("aria-expanded", String(shouldOpen));
  menuToggle.setAttribute(
    "aria-label",
    shouldOpen ? "Close sidebar" : "Open sidebar"
  );
}

menuToggle.addEventListener("click", () => {
  setSidebar(!sidebar.classList.contains("open"));
});

sidebarOverlay.addEventListener("click", () => {
  setSidebar(false);
});

window.addEventListener("resize", () => {
  if (window.innerWidth > 1050) {
    setSidebar(false);
  }
});

// Helpers

function formatDateTime(value) {
  return new Date(value).toLocaleString("en-GB", {
    day: "2-digit",
    month: "short",
    year: "numeric",
    hour: "2-digit",
    minute: "2-digit",
    hour12: true
  });
}

function formatTableTime(value) {
  const date = new Date(value);

  const day = date.toLocaleDateString("en-GB", {
    day: "2-digit",
    month: "short"
  });

  const time = date.toLocaleTimeString("en-GB", {
    hour: "2-digit",
    minute: "2-digit",
    hour12: false
  });

  return `${day} • ${time}`;
}

function createTextElement(tag, value, className = "") {
  const element = document.createElement(tag);
  element.textContent = value;
  if (className) element.className = className;
  return element;
}

function showFormMessage(message, type = "success") {
  const element = $("formMessage");
  element.textContent = message;
  element.className = "form-message " + type;
}

// Statistics

function updateStatistics() {
  $("sentCount").textContent = demoStatistics.sent;
  $("deliveredCount").textContent = demoStatistics.delivered;
  $("failedCount").textContent = demoStatistics.failed;
  $("scheduledCount").textContent = demoStatistics.scheduled;
}

// Notification table

function renderNotifications() {
  const tbody = $("notificationTableBody");
  tbody.innerHTML = "";

  const totalPages = Math.max(
    1,
    Math.ceil(filteredNotifications.length / rowsPerPage)
  );

  currentPage = Math.min(currentPage, totalPages);

  const start = (currentPage - 1) * rowsPerPage;
  const pageRecords = filteredNotifications.slice(
    start,
    start + rowsPerPage
  );

  if (pageRecords.length === 0) {
    const row = document.createElement("tr");
    const cell = document.createElement("td");

    cell.colSpan = 6;
    cell.textContent = "No notifications found.";
    cell.style.textAlign = "center";
    cell.style.padding = "30px";

    row.appendChild(cell);
    tbody.appendChild(row);
  }

  pageRecords.forEach(notification => {
    const row = document.createElement("tr");

    const titleCell = document.createElement("td");
    titleCell.appendChild(
      createTextElement("span", notification.title, "record-name")
    );
    titleCell.appendChild(
      createTextElement("span", notification.id, "record-sub")
    );

    const recipientCell = document.createElement("td");
    recipientCell.appendChild(
      createTextElement("span", notification.recipient, "record-name")
    );
    recipientCell.appendChild(
      createTextElement("span", notification.recipientId, "record-sub")
    );

    const channelCell = createTextElement("td", notification.channel);
    const dateCell = createTextElement(
      "td",
      formatTableTime(notification.sentAt)
    );

    const statusCell = document.createElement("td");
    statusCell.appendChild(
      createTextElement(
        "span",
        notification.status,
        "status " + notification.status
      )
    );

    const actionsCell = document.createElement("td");

    const viewButton = createTextElement(
      "button",
      "View",
      "table-action"
    );

    viewButton.type = "button";
    viewButton.addEventListener("click", () => {
      viewNotification(notification.id);
    });

    actionsCell.appendChild(viewButton);

    if (notification.status === "Failed") {
      const retryButton = createTextElement(
        "button",
        "· Retry",
        "table-action"
      );

      retryButton.type = "button";
      retryButton.addEventListener("click", () => {
        retryNotification(notification.id);
      });

      actionsCell.appendChild(retryButton);
    }

    row.append(
      titleCell,
      recipientCell,
      channelCell,
      dateCell,
      statusCell,
      actionsCell
    );

    tbody.appendChild(row);
  });

  const end = Math.min(
    start + rowsPerPage,
    filteredNotifications.length
  );

  $("tableInfo").textContent =
    filteredNotifications.length === 0
      ? "Showing 0 notifications"
      : `Showing ${start + 1}–${end} of ${filteredNotifications.length} loaded notifications`;

  renderPagination();
}

// Filters

function filterNotifications() {
  const search = $("notificationSearch").value.toLowerCase().trim();
  const channel = $("channelFilter").value;
  const status = $("statusFilter").value;
  const dateFilter = $("dateFilter").value;

  const referenceDate = new Date(demoToday + "T00:00:00");

  filteredNotifications = notifications.filter(notification => {
    const searchText = [
      notification.title,
      notification.id,
      notification.recipient,
      notification.recipientId
    ].join(" ").toLowerCase();

    const matchesSearch = searchText.includes(search);

    const matchesChannel =
      channel === "all" || notification.channel === channel;

    const matchesStatus =
      status === "all" || notification.status === status;

    const notificationDate = new Date(notification.sentAt);

    const dateOnly = new Date(
      notificationDate.getFullYear(),
      notificationDate.getMonth(),
      notificationDate.getDate()
    );

    const diffDays = Math.floor(
      (referenceDate - dateOnly) / 86400000
    );

    let matchesDate = true;

    if (dateFilter === "today") {
      matchesDate = notification.sentAt.slice(0, 10) === demoToday;
    } else if (dateFilter === "week") {
      matchesDate = diffDays >= 0 && diffDays <= 6;
    }

    return (
      matchesSearch &&
      matchesChannel &&
      matchesStatus &&
      matchesDate
    );
  });

  currentPage = 1;
  renderNotifications();
}

$("notificationSearch").addEventListener("input", filterNotifications);
$("channelFilter").addEventListener("change", filterNotifications);
$("statusFilter").addEventListener("change", filterNotifications);
$("dateFilter").addEventListener("change", filterNotifications);

// Pagination

function renderPagination() {
  const container = $("pagination");
  container.innerHTML = "";

  const totalPages = Math.max(
    1,
    Math.ceil(filteredNotifications.length / rowsPerPage)
  );

  function addButton(label, page, disabled = false, active = false) {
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
      renderNotifications();
    });

    container.appendChild(button);
  }

  addButton("‹", currentPage - 1, currentPage === 1);

  for (let page = 1; page <= totalPages; page++) {
    addButton(String(page), page, false, page === currentPage);
  }

  addButton(
    "›",
    currentPage + 1,
    currentPage >= totalPages
  );
}

// Notification details

const detailsModal = $("detailsModal");

function viewNotification(id) {
  const notification = notifications.find(item => item.id === id);
  if (!notification) return;

  const container = $("notificationDetails");
  container.innerHTML = "";

  const fields = [
    ["Notification ID", notification.id],
    ["Notification", notification.title],
    ["Recipient", notification.recipient],
    ["Recipient ID", notification.recipientId],
    ["Channel", notification.channel],
    ["Date / Time", formatDateTime(notification.sentAt)],
    ["Status", notification.status],
    ["Message", notification.message]
  ];

  fields.forEach(([label, value]) => {
    const row = document.createElement("div");
    row.className = "detail-row";

    row.appendChild(createTextElement("strong", label));
    row.appendChild(createTextElement("span", value));

    container.appendChild(row);
  });

  detailsModal.classList.add("show");
}

function closeDetails() {
  detailsModal.classList.remove("show");
}

$("closeModal").addEventListener("click", closeDetails);
$("closeDetailsBtn").addEventListener("click", closeDetails);

// Retry demo

function retryNotification(id) {
  const notification = notifications.find(item => item.id === id);

  if (!notification || notification.status !== "Failed") return;

  alert(
    "Demo retry requested for " + notification.id +
    ". Real delivery requires SMS/email provider integration."
  );
}

// Compose

$("composeTopBtn").addEventListener("click", () => {
  $("composeCard").scrollIntoView({
    behavior: "smooth",
    block: "center"
  });

  $("audience").focus();
});

function updateRecipients() {
  const audience = $("audience").value;
  const recipientSelect = $("recipient");

  recipientSelect.innerHTML = "";

  const list = audience === "Patient" ? patients : staff;

  list.forEach(person => {
    const option = document.createElement("option");
    option.value = person.id;
    option.textContent = `${person.name} • ${person.id}`;
    recipientSelect.appendChild(option);
  });
}

$("audience").addEventListener("change", updateRecipients);

// Templates

const templates = {
  appointment:
    "Medi House reminder: Your appointment with Dr. Ayesha Fernando is on 09 Dec at 10:00 AM. Please arrive 15 minutes early.",
  report:
    "Medi House: A new report is available. Please sign in to your secure patient portal to view it.",
  payment:
    "Medi House: You have an outstanding payment. Please contact reception for more information.",
  custom: ""
};

$("template").addEventListener("change", event => {
  $("message").value = templates[event.target.value] || "";
});

// Send time

function updateSendTime() {
  const isNow = $("sendTime").value === "now";

  $("scheduledDate").disabled = isNow;
  $("submitNotification").textContent = isNow
    ? "➤ Send notification"
    : "➤ Schedule notification";
}

$("sendTime").addEventListener("change", updateSendTime);

// Confirmation

const confirmModal = $("confirmModal");

$("notificationForm").addEventListener("submit", event => {
  event.preventDefault();

  const audience = $("audience").value;
  const recipientSelect = $("recipient");
  const recipientId = recipientSelect.value;

  const recipientName =
    recipientSelect.selectedOptions[0]?.textContent.split(" • ")[0];

  const channel = $("channel").value;
  const template = $("template").value;
  const message = $("message").value.trim();
  const sendTime = $("sendTime").value;
  const scheduledAt = $("scheduledDate").value;

  if (!recipientId || !message) {
    showFormMessage(
      "Please select a recipient and enter a message.",
      "error"
    );
    return;
  }

  if (sendTime === "later" && !scheduledAt) {
    showFormMessage(
      "Please select a scheduled date and time.",
      "error"
    );
    return;
  }

  if (
    sendTime === "later" &&
    new Date(scheduledAt).getTime() <= Date.now()
  ) {
    showFormMessage(
      "Please select a future date and time.",
      "error"
    );
    return;
  }

  pendingNotification = {
    audience,
    recipientId,
    recipientName,
    channel,
    template,
    message,
    sendTime,
    scheduledAt
  };

  $("confirmSummary").textContent =
    `${sendTime === "now" ? "Send now" : "Schedule"} • ${channel} • ${recipientName}`;

  $("confirmPreview").textContent = message;
  confirmModal.classList.add("show");
});

function closeConfirm() {
  confirmModal.classList.remove("show");
}

$("closeConfirmModal").addEventListener("click", closeConfirm);
$("cancelConfirm").addEventListener("click", closeConfirm);

function getTemplateTitle(template) {
  const titles = {
    appointment: "Appointment reminder",
    report: "Report available",
    payment: "Payment reminder",
    custom: "Custom notification"
  };

  return titles[template] || "Notification";
}

// Confirm action

$("confirmSend").addEventListener("click", () => {
  if (!pendingNotification) return;

  const item = pendingNotification;
  const id = "NTF-DEMO-" + String(Date.now());

  if (item.sendTime === "later") {
    scheduledMessages.push({
      id,
      title: getTemplateTitle(item.template),
      recipient: item.recipientName,
      channel: item.channel,
      scheduledAt: item.scheduledAt
    });

    showFormMessage(
      "Notification added to the demo schedule. No actual delivery is configured."
    );

    renderScheduledMessages();
  } else {
    notifications.unshift({
      id,
      title: getTemplateTitle(item.template),
      recipient: item.recipientName,
      recipientId: item.recipientId,
      channel: item.channel,
      sentAt: new Date().toISOString(),
      status: "Scheduled",
      message: item.message
    });

    showFormMessage(
      "Demo notification request created. No real message was sent."
    );

    $("dateFilter").value = "all";
    filterNotifications();
  }

  pendingNotification = null;
  closeConfirm();
});

// Scheduled messages

function renderScheduledMessages() {
  const container = $("scheduledMessages");
  container.innerHTML = "";

  scheduledMessages
    .slice()
    .sort((a, b) =>
      new Date(a.scheduledAt) - new Date(b.scheduledAt)
    )
    .forEach(item => {
      const box = document.createElement("div");
      box.className = "info-box";

      box.appendChild(
        createTextElement("strong", item.title)
      );

      box.appendChild(
        createTextElement(
          "p",
          `${item.recipient} • ${item.channel} • ${formatDateTime(item.scheduledAt)}`
        )
      );

      box.appendChild(
        createTextElement("span", "● Scheduled", "blue-text")
      );

      container.appendChild(box);
    });
}

$("manageScheduledBtn").addEventListener("click", () => {
  $("scheduledMessages").scrollIntoView({
    behavior: "smooth",
    block: "center"
  });

  alert(
    "Scheduled messages are displayed here. Editing and cancellation require backend integration."
  );
});

// Modal closing

[detailsModal, confirmModal].forEach(modal => {
  modal.addEventListener("click", event => {
    if (event.target === modal) {
      modal.classList.remove("show");
    }
  });
});

document.addEventListener("keydown", event => {
  if (event.key === "Escape") {
    closeDetails();
    closeConfirm();
    setSidebar(false);
  }
});

// Header search

$("globalSearch").addEventListener("keydown", event => {
  if (event.key === "Enter") {
    event.preventDefault();

    $("notificationSearch").value = event.target.value;
    filterNotifications();

    document.querySelector(".records-card").scrollIntoView({
      behavior: "smooth"
    });
  }
});

document.addEventListener("keydown", event => {
  if (
    (event.ctrlKey || event.metaKey) &&
    event.key.toLowerCase() === "k"
  ) {
    event.preventDefault();

    const search = window.innerWidth <= 1050
      ? $("notificationSearch")
      : $("globalSearch");

    search.focus();
  }
});

$("notificationIcon").addEventListener("click", () => {
  document.querySelector(".records-card").scrollIntoView({
    behavior: "smooth"
  });
});

// Initialize

function initializePage() {
  setSidebar(false);
  updateRecipients();
  updateStatistics();
  updateSendTime();
  filterNotifications();
  renderScheduledMessages();
}

initializePage();
