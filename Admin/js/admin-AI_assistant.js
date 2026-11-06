
"use strict";

// ===========================================
// MEDICARE CONNECT - AI ASSISTANT MANAGEMENT
// Frontend demonstration
// ===========================================

// ===========================================
// SIDEBAR - DESKTOP AND MOBILE
// ===========================================

const menuToggle = document.getElementById("menuToggle");
const menuBtn = document.getElementById("menuBtn");
const sidebar = document.getElementById("sidebar");
const sidebarOverlay = document.getElementById("sidebarOverlay");

function isMobileLayout() {
  return window.matchMedia("(max-width: 1050px)").matches;
}

function updateSidebarState() {
  const isOpen = document.body.classList.contains("sidebar-open");

  if (sidebar) {
    sidebar.classList.toggle("open", isOpen);
  }

  if (sidebarOverlay) {
    sidebarOverlay.classList.toggle("show", isOpen);
  }

  if (menuBtn) {
    menuBtn.setAttribute("aria-expanded", String(isOpen));
  }

  if (menuToggle) {
    const expanded = isMobileLayout()
      ? isOpen
      : !document.body.classList.contains("sidebar-collapsed");

    menuToggle.setAttribute("aria-expanded", String(expanded));
  }
}

function closeSidebar() {
  document.body.classList.remove("sidebar-open");
  updateSidebarState();
}

function toggleSidebar() {
  if (isMobileLayout()) {
    document.body.classList.toggle("sidebar-open");
  } else {
    document.body.classList.toggle("sidebar-collapsed");
  }

  updateSidebarState();
}

// Existing logo button
if (menuToggle) {
  menuToggle.addEventListener("click", toggleSidebar);
}

// Mobile hamburger button
if (menuBtn) {
  menuBtn.addEventListener("click", toggleSidebar);
}

// Close sidebar by clicking overlay
if (sidebarOverlay) {
  sidebarOverlay.addEventListener("click", closeSidebar);
}

// Reset sidebar when screen size changes
window.addEventListener("resize", () => {
  if (isMobileLayout()) {
    document.body.classList.remove("sidebar-collapsed");
  } else {
    document.body.classList.remove("sidebar-open");
  }

  updateSidebarState();
});

// Initialize sidebar
updateSidebarState();


// ===========================================
// AI SETTINGS
// ===========================================

const enableAI = document.getElementById("enableAI");
const restrictKnowledge = document.getElementById("restrictKnowledge");
const requireReview = document.getElementById("requireReview");

const escalationDestination =
  document.getElementById("escalationDestination");

const uncertaintyResponse =
  document.getElementById("uncertaintyResponse");

const assistantStatus =
  document.getElementById("assistantStatus");

const settingsFeedback =
  document.getElementById("settingsFeedback");

const defaultSettings = {
  enabled: true,
  restrictKnowledge: true,
  requireReview: true,
  destination: "general",
  uncertainty:
    "I'm unable to advise safely. Please contact the clinic team."
};

// Settings saved in this browser for demonstration.
// Production settings must be stored and enforced on the backend.

let savedSettings = loadSettings();

function loadSettings() {
  try {
    const stored = localStorage.getItem("medicareAISettings");

    if (stored) {
      return {
        ...defaultSettings,
        ...JSON.parse(stored)
      };
    }
  } catch (error) {
    console.error("Unable to load settings:", error);
  }

  return { ...defaultSettings };
}

function applySettings(settings) {
  enableAI.checked = settings.enabled;
  restrictKnowledge.checked = settings.restrictKnowledge;
  requireReview.checked = settings.requireReview;

  escalationDestination.value = settings.destination;
  uncertaintyResponse.value = settings.uncertainty;

  updateAssistantStatus(settings.enabled);
}

function updateAssistantStatus(enabled) {
  if (enabled) {
    assistantStatus.textContent = "● Enabled";
    assistantStatus.classList.remove("disabled");
  } else {
    assistantStatus.textContent = "● Disabled";
    assistantStatus.classList.add("disabled");
  }
}

function showSettingsFeedback(message, type = "success") {
  settingsFeedback.textContent = message;
  settingsFeedback.className = "feedback-message " + type;
}

// Save settings
document.getElementById("saveSettings")
  .addEventListener("click", () => {

    const uncertainty = uncertaintyResponse.value.trim();

    if (!uncertainty) {
      showSettingsFeedback(
        "Please enter an uncertainty response.",
        "error"
      );
      return;
    }

    const updatedSettings = {
      enabled: enableAI.checked,
      restrictKnowledge: restrictKnowledge.checked,
      requireReview: requireReview.checked,
      destination: escalationDestination.value,
      uncertainty
    };

    // Safety safeguards cannot be disabled
    // through this demo management interface.

    if (
      !updatedSettings.restrictKnowledge ||
      !updatedSettings.requireReview
    ) {
      showSettingsFeedback(
        "Approved knowledge restriction and human review must remain enabled.",
        "error"
      );
      return;
    }

    try {
      localStorage.setItem(
        "medicareAISettings",
        JSON.stringify(updatedSettings)
      );

      savedSettings = { ...updatedSettings };

      updateAssistantStatus(savedSettings.enabled);

      showSettingsFeedback(
        "AI settings saved in this browser. Backend integration is required to apply them to Medi AI."
      );

    } catch (error) {
      showSettingsFeedback(
        "Settings could not be saved.",
        "error"
      );
    }
  });

// Cancel changes
document.getElementById("cancelSettings")
  .addEventListener("click", () => {
    applySettings(savedSettings);
    showSettingsFeedback("Unsaved changes cancelled.");
  });


// ===========================================
// KNOWLEDGE SOURCES
// ===========================================

const knowledgeSources = [
  {
    name: "Clinic services & fees",
    description: "18 services",
    approved: "02 Dec 2026",
    status: "Active"
  },
  {
    name: "Booking & channel policies",
    description: "Version 3.2",
    approved: "01 Dec 2026",
    status: "Active"
  },
  {
    name: "Clinic FAQs & opening hours",
    description: "Version 2.1",
    approved: "28 Nov 2026",
    status: "Active"
  },
  {
    name: "Safety & escalation guidance",
    description: "Clinical lead approved",
    approved: "04 Dec 2026",
    status: "Active"
  }
];

const knowledgeModal =
  document.getElementById("knowledgeModal");

function renderKnowledgeSources() {
  const list = document.getElementById("knowledgeSourceList");
  list.innerHTML = "";

  knowledgeSources.forEach(source => {
    const box = document.createElement("div");
    box.className = "source-box";

    const title = document.createElement("strong");
    title.textContent = source.name;

    const description = document.createElement("p");
    description.textContent =
      `${source.description} • Approved ${source.approved}`;

    const status = document.createElement("span");
    status.className = "source-status";
    status.textContent = "● " + source.status;

    box.append(title, description, status);
    list.appendChild(box);
  });

  document.getElementById("sourceCount").textContent =
    knowledgeSources.filter(
      source => source.status === "Active"
    ).length;
}

function renderKnowledgeModal() {
  const list = document.getElementById("knowledgeModalList");
  list.innerHTML = "";

  knowledgeSources.forEach(source => {
    const box = document.createElement("div");
    box.className = "source-box";

    const title = document.createElement("strong");
    title.textContent = source.name;

    const description = document.createElement("p");
    description.textContent =
      `${source.description} • Approved ${source.approved}`;

    const status = document.createElement("span");
    status.className = "source-status";
    status.textContent = "● " + source.status;

    box.append(title, description, status);
    list.appendChild(box);
  });
}

document.getElementById("manageKnowledge")
  .addEventListener("click", () => {
    renderKnowledgeModal();
    knowledgeModal.classList.add("show");
  });

function closeKnowledgeModal() {
  knowledgeModal.classList.remove("show");
}

document.getElementById("closeKnowledgeModal")
  .addEventListener("click", closeKnowledgeModal);

document.getElementById("doneKnowledge")
  .addEventListener("click", closeKnowledgeModal);


// ===========================================
// FLAGGED CONVERSATIONS
// ===========================================

let conversations = [
  {
    id: "AI-2026-00164",
    reason: "Urgent symptom query",
    description: "Advice withheld; emergency guidance shown",
    escalatedAt: "08 Dec • 09:20",
    reviewer: "Dr. Nimesha Perera",
    status: "Flagged",
    notes: ""
  },
  {
    id: "AI-2026-00159",
    reason: "Medication change request",
    description: "Referred to treating doctor",
    escalatedAt: "08 Dec • 08:55",
    reviewer: "Dr. Ayesha Fernando",
    status: "Flagged",
    notes: ""
  },
  {
    id: "AI-2026-00152",
    reason: "Uncertain service information",
    description: "Reception follow-up completed",
    escalatedAt: "08 Dec • 08:15",
    reviewer: "Tharushi Silva",
    status: "Resolved",
    notes: "Reception follow-up completed."
  }
];

let selectedConversationId = null;

function createCell(text) {
  const cell = document.createElement("td");
  cell.textContent = text;
  return cell;
}

function renderConversations() {
  const tbody =
    document.getElementById("conversationTableBody");

  tbody.innerHTML = "";

  const search =
    document.getElementById("conversationSearch")
      .value.toLowerCase().trim();

  const statusFilter =
    document.getElementById("reviewStatusFilter").value;

  const filtered = conversations.filter(conversation => {

    const matchesSearch = [
      conversation.id,
      conversation.reason,
      conversation.description,
      conversation.reviewer
    ].join(" ").toLowerCase().includes(search);

    const matchesStatus =
      statusFilter === "all" ||
      conversation.status === statusFilter;

    return matchesSearch && matchesStatus;
  });

  filtered.forEach(conversation => {
    const row = document.createElement("tr");

    const idCell = createCell(conversation.id);

    const reasonCell = document.createElement("td");

    const reasonTitle = document.createElement("span");
    reasonTitle.className = "reason-title";
    reasonTitle.textContent = conversation.reason;

    const reasonSub = document.createElement("span");
    reasonSub.className = "reason-sub";
    reasonSub.textContent = conversation.description;

    reasonCell.append(reasonTitle, reasonSub);

    const dateCell = createCell(conversation.escalatedAt);
    const reviewerCell = createCell(conversation.reviewer);

    const statusCell = document.createElement("td");
    const statusSpan = document.createElement("span");

    statusSpan.className = "status " + conversation.status;
    statusSpan.textContent = conversation.status;

    statusCell.appendChild(statusSpan);

    const actionCell = document.createElement("td");
    const actionButton = document.createElement("button");

    actionButton.className = "table-action";

    actionButton.textContent =
      conversation.status === "Flagged"
        ? "Review"
        : "View review";

    actionButton.addEventListener("click", () => {
      openConversationReview(conversation.id);
    });

    actionCell.appendChild(actionButton);

    row.append(
      idCell,
      reasonCell,
      dateCell,
      reviewerCell,
      statusCell,
      actionCell
    );

    tbody.appendChild(row);
  });

  if (filtered.length === 0) {
    const row = document.createElement("tr");
    const cell = createCell("No matching conversations found.");

    cell.colSpan = 6;
    cell.style.textAlign = "center";
    cell.style.padding = "25px";

    row.appendChild(cell);
    tbody.appendChild(row);
  }

  document.getElementById("reviewTableFooter").textContent =
    `Showing ${filtered.length} of ${conversations.length} conversations`;

  document.getElementById("flaggedCount").textContent =
    conversations.filter(
      item => item.status === "Flagged"
    ).length;
}

document.getElementById("conversationSearch")
  .addEventListener("input", renderConversations);

document.getElementById("reviewStatusFilter")
  .addEventListener("change", renderConversations);


// ===========================================
// CONVERSATION REVIEW MODAL
// ===========================================

const reviewModal =
  document.getElementById("reviewModal");

function openConversationReview(id) {
  const conversation = conversations.find(
    item => item.id === id
  );

  if (!conversation) return;

  selectedConversationId = id;

  const details = document.getElementById("reviewDetails");
  details.innerHTML = "";

  const fields = [
    ["Conversation ID", conversation.id],
    ["Safety reason", conversation.reason],
    ["Assistant action", conversation.description],
    ["Escalated at", conversation.escalatedAt],
    ["Assigned reviewer", conversation.reviewer],
    ["Status", conversation.status]
  ];

  fields.forEach(([label, value]) => {
    const row = document.createElement("div");
    row.className = "detail-row";

    const strong = document.createElement("strong");
    strong.textContent = label;

    const span = document.createElement("span");
    span.textContent = value;

    row.append(strong, span);
    details.appendChild(row);
  });

  document.getElementById("reviewNotes").value =
    conversation.notes || "";

  const resolveButton =
    document.getElementById("resolveConversation");

  // This demo does not authorize clinical review actions.
  // Only show existing status and allow draft notes.

  resolveButton.disabled =
    conversation.status === "Resolved";

  resolveButton.textContent =
    conversation.status === "Resolved"
      ? "Already resolved"
      : "✓ Mark as resolved (demo)";

  document.getElementById("reviewFeedback").textContent = "";

  reviewModal.classList.add("show");
}

function closeReviewModal() {
  reviewModal.classList.remove("show");
  selectedConversationId = null;
}

document.getElementById("closeReviewModal")
  .addEventListener("click", closeReviewModal);

document.getElementById("cancelReview")
  .addEventListener("click", closeReviewModal);


// ===========================================
// RESOLVE CONVERSATION - DEMO
// ===========================================

document.getElementById("resolveConversation")
  .addEventListener("click", () => {

    const conversation = conversations.find(
      item => item.id === selectedConversationId
    );

    if (!conversation) return;

    const notes =
      document.getElementById("reviewNotes").value.trim();

    const feedback =
      document.getElementById("reviewFeedback");

    if (!notes) {
      feedback.textContent =
        "Please enter reviewer notes.";

      feedback.className =
        "feedback-message error";

      return;
    }

    // This is a frontend demonstration only.
    // A production system must verify clinician authorization,
    // record audit information and update the backend.

    conversation.notes = notes;

    feedback.textContent =
      "Demo review notes recorded. Clinical resolution requires authorized backend approval.";

    feedback.className =
      "feedback-message success";
  });


// ===========================================
// MODAL CLOSE
// ===========================================

[reviewModal, knowledgeModal].forEach(modal => {
  modal.addEventListener("click", event => {
    if (event.target === modal) {
      modal.classList.remove("show");
    }
  });
});

// Escape closes sidebar and modals
document.addEventListener("keydown", event => {
  if (event.key === "Escape") {
    closeSidebar();
    closeReviewModal();
    closeKnowledgeModal();
  }
});


// ===========================================
// GLOBAL SEARCH
// ===========================================

document.getElementById("globalSearch")
  .addEventListener("keydown", event => {

    if (event.key === "Enter") {
      event.preventDefault();

      document.getElementById("conversationSearch").value =
        event.target.value;

      document.getElementById("reviewStatusFilter").value =
        "all";

      renderConversations();

      document.querySelector(".review-card")
        .scrollIntoView({
          behavior: "smooth"
        });
    }
  });

// Ctrl + K / Cmd + K
document.addEventListener("keydown", event => {

  if (
    (event.ctrlKey || event.metaKey) &&
    event.key.toLowerCase() === "k"
  ) {
    event.preventDefault();

    document.getElementById("globalSearch").focus();
  }
});


// ===========================================
// NOTIFICATIONS BUTTON
// ===========================================

document.getElementById("notificationButton")
  .addEventListener("click", () => {
    window.location.href = "notifications.html";
  });


// ===========================================
// INITIALIZE PAGE
// ===========================================

function initializePage() {
  applySettings(savedSettings);
  renderKnowledgeSources();
  renderConversations();
  updateSidebarState();
}

initializePage();
