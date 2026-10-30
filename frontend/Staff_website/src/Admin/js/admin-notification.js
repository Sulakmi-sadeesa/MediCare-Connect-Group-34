
// ==========================================
// MEDICARE CONNECT - NOTIFICATIONS
// Frontend demonstration
// No real SMS or email is sent.
// ==========================================

// Screenshot reference date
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

let filteredNotifications = [];
let currentPage = 1;
const rowsPerPage = 5;
let pendingNotification = null;

// Screenshot statistics are sample values.
const demoStatistics = {
  sent: 248,
  delivered: 242,
  failed: 6,
  scheduled: 18
};

// ==========================================
// SIDEBAR
// ==========================================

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

// ==========================================
// HELPERS
// ==========================================

function formatDateTime(value) {
  const date = new Date(value);

  return date.toLocaleString("en-GB", {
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

function createTextElement(tag, text, className = "") {
  const element = document.createElement(tag);
  element.textContent = text;

  if (className) element.className = className;

  return element;
}

function showFormMessage(message, type = "success") {
  const element = document.getElementById("formMessage");
  element.textContent = message;
  element.className = "form-message " + type;
}

// ==========================================
// STATISTICS
// ==========================================

function updateStatistics() {
  document.getElementById("sentCount").textContent =
    demoStatistics.sent;

  document.getElementById("deliveredCount").textContent =
    demoStatistics.delivered;

  document.getElementById("failedCount").textContent =
    demoStatistics.failed;

  document.getElementById("scheduledCount").textContent =
    demoStatistics.scheduled;
}

// ==========================================
// NOTIFICATION TABLE
// ==========================================

function renderNotifications() {
  const tbody = document.getElementById("notificationTableBody");
  tbody.innerHTML = "";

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

    const viewBtn = createTextElement("button", "View", "table-action");
    viewBtn.type = "button";
    viewBtn.addEventListener("click", () => {
      viewNotification(notification.id);
    });
    actionsCell.appendChild(viewBtn);

    if (notification.status === "Failed") {
      const retryBtn = createTextElement(
        "button",
        "· Retry",
        "table-action"
      );

      retryBtn.type = "button";
      retryBtn.addEventListener("click", () => {
        retryNotification(notification.id);
      });

      actionsCell.appendChild(retryBtn);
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

  document.getElementById("tableInfo").textContent =
    filteredNotifications.length === 0
      ? "Showing 0 notifications"
      : `Showing ${start + 1}–${end} of ${filteredNotifications.length} loaded notifications`;

  renderPagination();
}

// ==========================================
// SEARCH AND FILTERS
// ==========================================

function filterNotifications() {
  const search = document.getElementById("notificationSearch")
    .value.toLowerCase().trim();

  const channel = document.getElementById("channelFilter").value;
  const status = document.getElementById("statusFilter").value;
  const dateFilter = document.getElementById("dateFilter").value;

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
    const diffDays = Math.floor(
      (referenceDate - new Date(
        notificationDate.getFullYear(),
        notificationDate.getMonth(),
        notificationDate.getDate()
      )) / 86400000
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

document.getElementById("notificationSearch")
  .addEventListener("input", filterNotifications);

document.getElementById("channelFilter")
  .addEventListener("change", filterNotifications);

document.getElementById("statusFilter")
  .addEventListener("change", filterNotifications);

document.getElementById("dateFilter")
  .addEventListener("change", filterNotifications);

// ==========================================
// PAGINATION
// ==========================================

function renderPagination() {
  const container = document.getElementById("pagination");
  container.innerHTML = "";

  const totalPages = Math.ceil(
    filteredNotifications.length / rowsPerPage
  );

  function addButton(label, page, disabled = false, active = false) {
    const button = document.createElement("button");
    button.textContent = label;
    button.disabled = disabled;

    if (active) button.classList.add("active");

    button.addEventListener("click", () => {
      currentPage = page;
      renderNotifications();
    });

    container.appendChild(button);
  }

  addButton("‹", currentPage - 1, currentPage === 1);

  for (let page = 1; page <= totalPages; page++) {
    addButton(page.toString(), page, false, page === currentPage);
  }

  addButton(
    "›",
    currentPage + 1,
    currentPage >= totalPages
  );
}

// ==========================================
// VIEW NOTIFICATION DETAILS
// ==========================================

const detailsModal = document.getElementById("detailsModal");

function viewNotification(id) {
  const notification = notifications.find(item => item.id === id);
  if (!notification) return;

  const container = document.getElementById("notificationDetails");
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

document.getElementById("closeModal")
  .addEventListener("click", closeDetails);

document.getElementById("closeDetailsBtn")
  .addEventListener("click", closeDetails);

// ==========================================
// RETRY FAILED NOTIFICATION
// ==========================================

function retryNotification(id) {
  const notification = notifications.find(item => item.id === id);

  if (!notification || notification.status !== "Failed") return;

  // This is only a demo. Do not mark delivered without
  // confirmation from an actual messaging provider.
  alert(
    "Demo retry requested for " + notification.id +
    ". Real delivery requires SMS/email provider integration."
  );
}

// ==========================================
// COMPOSE BUTTON
// ==========================================

document.getElementById("composeTopBtn")
  .addEventListener("click", () => {
    document.getElementById("composeCard").scrollIntoView({
      behavior: "smooth",
      block: "center"
    });

    document.getElementById("audience").focus();
  });

// ==========================================
// AUDIENCE AND RECIPIENT
// ==========================================

function updateRecipients() {
  const audience = document.getElementById("audience").value;
  const recipientSelect = document.getElementById("recipient");

  recipientSelect.innerHTML = "";

  const list = audience === "Patient" ? patients : staff;

  list.forEach(person => {
    const option = document.createElement("option");
    option.value = person.id;
    option.textContent = `${person.name} • ${person.id}`;
    recipientSelect.appendChild(option);
  });
}

document.getElementById("audience")
  .addEventListener("change", updateRecipients);

// ==========================================
// MESSAGE TEMPLATES
// ==========================================

const templates = {
  appointment:
    "Medi House reminder: Your appointment with Dr. Ayesha Fernando is on 09 Dec at 10:00 AM. Please arrive 15 minutes early.",

  report:
    "Medi House: A new report is available. Please sign in to your secure patient portal to view it.",

  payment:
    "Medi House: You have an outstanding payment. Please contact reception for more information.",

  custom: ""
};

document.getElementById("template")
  .addEventListener("change", event => {
    document.getElementById("message").value =
      templates[event.target.value] || "";
  });

// ==========================================
// SEND TIME
// ==========================================

document.getElementById("sendTime")
  .addEventListener("change", event => {
    const scheduledDate = document.getElementById("scheduledDate");

    scheduledDate.disabled = event.target.value === "now";
  });

// ==========================================
// CONFIRM NOTIFICATION
// ==========================================

const confirmModal = document.getElementById("confirmModal");

document.getElementById("notificationForm")
  .addEventListener("submit", event => {
    event.preventDefault();

    const audience = document.getElementById("audience").value;
    const recipientSelect = document.getElementById("recipient");

    const recipientId = recipientSelect.value;
    const recipientName = recipientSelect.selectedOptions[0]
      ?.textContent.split(" • ")[0];

    const channel = document.getElementById("channel").value;
    const template = document.getElementById("template").value;
    const message = document.getElementById("message").value.trim();
    const sendTime = document.getElementById("sendTime").value;
    const scheduledAt = document.getElementById("scheduledDate").value;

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

    // Browser-local time validation for demo purposes.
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

    document.getElementById("confirmSummary").textContent =
      `${sendTime === "now" ? "Send now" : "Schedule"} • ${channel} • ${recipientName}`;

    document.getElementById("confirmPreview").textContent = message;

    confirmModal.classList.add("show");
  });

function closeConfirm() {
  confirmModal.classList.remove("show");
}

document.getElementById("closeConfirmModal")
  .addEventListener("click", closeConfirm);

document.getElementById("cancelConfirm")
  .addEventListener("click", closeConfirm);

// ==========================================
// CONFIRM ACTION
// ==========================================

document.getElementById("confirmSend")
  .addEventListener("click", () => {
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
      // A real system would enqueue this on the backend.
      // Do not claim delivery without provider confirmation.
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

      document.getElementById("dateFilter").value = "all";
      filterNotifications();
    }

    pendingNotification = null;
    closeConfirm();
  });

function getTemplateTitle(template) {
  const titles = {
    appointment: "Appointment reminder",
    report: "Report available",
    payment: "Payment reminder",
    custom: "Custom notification"
  };

  return titles[template] || "Notification";
}

// ==========================================
// SCHEDULED MESSAGES
// ==========================================

function renderScheduledMessages() {
  const container = document.getElementById("scheduledMessages");
  container.innerHTML = "";

  scheduledMessages
    .slice()
    .sort((a, b) =>
      new Date(a.scheduledAt) - new Date(b.scheduledAt)
    )
    .forEach(item => {
      const box = document.createElement("div");
      box.className = "info-box";

      box.appendChild(createTextElement("strong", item.title));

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

document.getElementById("manageScheduledBtn")
  .addEventListener("click", () => {
    document.getElementById("scheduledMessages").scrollIntoView({
      behavior: "smooth",
      block: "center"
    });

    alert(
      "Scheduled messages are displayed here. Editing and cancellation require backend integration."
    );
  });

// ==========================================
// MODAL CLOSE BEHAVIOUR
// ==========================================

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
  }
});

// ==========================================
// HEADER SEARCH
// ==========================================

document.getElementById("globalSearch")
  .addEventListener("keydown", event => {
    if (event.key === "Enter") {
      event.preventDefault();

      document.getElementById("notificationSearch").value =
        event.target.value;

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
    document.getElementById("globalSearch").focus();
  }
});

document.getElementById("notificationIcon")
  .addEventListener("click", () => {
    document.querySelector(".records-card").scrollIntoView({
      behavior: "smooth"
    });
  });

// ==========================================
// INITIALIZE
// ==========================================

function initializePage() {
  updateRecipients();
  updateStatistics();
  filterNotifications();
  renderScheduledMessages();
}

initializePage();
