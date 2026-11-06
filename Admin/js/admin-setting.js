
// ===========================================
// MEDICARE CONNECT - SYSTEM SETTINGS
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
// GENERATE OPENING HOURS OPTIONS
// ===========================================

function formatTime(hour, minute) {
  const period = hour >= 12 ? "PM" : "AM";
  const displayHour = hour % 12 || 12;

  return (
    String(displayHour).padStart(2, "0") +
    ":" +
    String(minute).padStart(2, "0") +
    " " +
    period
  );
}

function populateTimeSelectors() {
  document.querySelectorAll(".time-select").forEach(select => {
    const defaultValue = select.dataset.default;

    for (let hour = 0; hour < 24; hour++) {
      for (let minute = 0; minute < 60; minute += 30) {
        const value =
          String(hour).padStart(2, "0") +
          ":" +
          String(minute).padStart(2, "0");

        const option = document.createElement("option");
        option.value = value;
        option.textContent = formatTime(hour, minute);

        if (value === defaultValue) {
          option.selected = true;
        }

        select.appendChild(option);
      }
    }
  });
}

// ===========================================
// SETTINGS STORAGE
// ===========================================

const form = document.getElementById("settingsForm");
const feedback = document.getElementById("settingsFeedback");
const saveInformation = document.getElementById("saveInformation");

const STORAGE_KEY = "medicareSystemSettingsDemo";

function getFormSettings() {
  const settings = {};

  form.querySelectorAll("[name]").forEach(element => {
    if (element.type === "checkbox") {
      settings[element.name] = element.checked;
    } else {
      settings[element.name] = element.value;
    }
  });

  return settings;
}

function applyFormSettings(settings) {
  form.querySelectorAll("[name]").forEach(element => {
    if (!Object.prototype.hasOwnProperty.call(settings, element.name)) {
      return;
    }

    if (element.type === "checkbox") {
      element.checked = Boolean(settings[element.name]);
    } else {
      element.value = settings[element.name];
    }
  });
}

function loadStoredSettings() {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (raw) {
      const parsed = JSON.parse(raw);
      if (parsed && typeof parsed === "object") {
        return parsed;
      }
    }
  } catch (error) {
    console.error("Unable to load settings:", error);
  }

  return null;
}

function showFeedback(message, type = "success") {
  feedback.textContent = message;
  feedback.className = "feedback " + type;
}

// ===========================================
// VALIDATION
// ===========================================

function validateOpeningHours() {
  const days = [
    ["weekdayOpen", "weekdayClose", "Monday–Friday"],
    ["saturdayOpen", "saturdayClose", "Saturday"],
    ["sundayOpen", "sundayClose", "Sunday"]
  ];

  for (const [openId, closeId, dayName] of days) {
    const opening = document.getElementById(openId).value;
    const closing = document.getElementById(closeId).value;

    if (closing <= opening) {
      showFeedback(
        `${dayName} closing time must be later than opening time.`,
        "error"
      );

      document.getElementById(closeId).focus();
      return false;
    }
  }

  return true;
}

function validateSecuritySettings() {
  const mfa = form.elements.namedItem("requireMFA");
  const timeout = form.elements.namedItem("sessionTimeout");
  const audit = form.elements.namedItem("auditChanges");

  // These are minimum safeguards for the demonstration.
  if (!mfa.checked || !timeout.checked || !audit.checked) {
    showFeedback(
      "Staff MFA, automatic session timeout and audit logging must remain enabled.",
      "error"
    );
    return false;
  }

  return true;
}

// ===========================================
// SAVE SETTINGS
// ===========================================

let savedSettings = null;

form.addEventListener("submit", event => {
  event.preventDefault();

  if (!form.reportValidity()) {
    return;
  }

  if (!validateOpeningHours()) {
    return;
  }

  if (!validateSecuritySettings()) {
    return;
  }

  const newSettings = getFormSettings();

  try {
    localStorage.setItem(
      STORAGE_KEY,
      JSON.stringify(newSettings)
    );

    savedSettings = { ...newSettings };

    const now = new Date();

    const dateText = new Intl.DateTimeFormat("en-GB", {
      dateStyle: "medium",
      timeStyle: "short",
      timeZone: "Asia/Colombo"
    }).format(now);

    saveInformation.textContent =
      `Saved locally ${dateText} (Asia/Colombo). Backend synchronisation required.`;

    showFeedback(
      "Settings saved in this browser. Connect the backend to apply clinic-wide changes."
    );
  } catch (error) {
    console.error(error);
    showFeedback("Unable to save settings.", "error");
  }
});

// ===========================================
// CANCEL CHANGES
// ===========================================

document.getElementById("cancelButton")
  .addEventListener("click", () => {
    if (savedSettings) {
      applyFormSettings(savedSettings);
    } else {
      form.reset();
    }

    showFeedback("Unsaved changes cancelled.");
  });

// ===========================================
// SETTINGS TABS
// ===========================================

const tabs = document.querySelectorAll(".tab");

tabs.forEach(tab => {
  tab.addEventListener("click", () => {
    tabs.forEach(item => item.classList.remove("active"));
    tab.classList.add("active");

    const targetId = tab.dataset.target;
    const target = document.getElementById(targetId);

    if (target) {
      target.scrollIntoView({
        behavior: "smooth",
        block: "start"
      });
    }
  });
});

// ===========================================
// GLOBAL SEARCH
// ===========================================

const globalSearch = document.getElementById("globalSearch");

globalSearch.addEventListener("keydown", event => {
  if (event.key === "Enter") {
    event.preventDefault();

    const query = globalSearch.value.toLowerCase().trim();

    const sections = [
      {
        keywords: ["clinic", "profile", "address", "email"],
        id: "clinicProfile"
      },
      {
        keywords: ["booking", "channel", "appointment", "walk"],
        id: "bookingRules"
      },
      {
        keywords: ["notification", "reminder", "alert"],
        id: "notificationSecurity"
      },
      {
        keywords: ["security", "mfa", "audit", "timeout"],
        id: "securitySettings"
      }
    ];

    const match = sections.find(section =>
      section.keywords.some(keyword => query.includes(keyword))
    );

    if (match) {
      document.getElementById(match.id).scrollIntoView({
        behavior: "smooth"
      });
    }
  }
});

document.addEventListener("keydown", event => {
  if (
    (event.ctrlKey || event.metaKey) &&
    event.key.toLowerCase() === "k"
  ) {
    event.preventDefault();
    globalSearch.focus();
  }
});

// ===========================================
// NOTIFICATIONS NAVIGATION
// ===========================================

document.getElementById("notificationButton")
  .addEventListener("click", () => {
    window.location.href = "notifications.html";
  });

// ===========================================
// INITIALIZE
// ===========================================

function initializeSettings() {
  populateTimeSelectors();

  const stored = loadStoredSettings();

  if (stored) {
    applyFormSettings(stored);
  }

  savedSettings = getFormSettings();
}

initializeSettings();
