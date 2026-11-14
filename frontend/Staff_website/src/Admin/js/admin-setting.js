
"use strict";

const $ = id => document.getElementById(id);

const form = $("settingsForm");
const feedback = $("settingsFeedback");
const saveInformation = $("saveInformation");
const STORAGE_KEY = "medicareSystemSettingsDemo";

let savedSettings = null;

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

    select.innerHTML = "";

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

      if (
        parsed &&
        typeof parsed === "object" &&
        !Array.isArray(parsed)
      ) {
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

function validateOpeningHours() {
  const days = [
    ["weekdayOpen", "weekdayClose", "Monday–Friday"],
    ["saturdayOpen", "saturdayClose", "Saturday"],
    ["sundayOpen", "sundayClose", "Sunday"]
  ];

  for (const [openId, closeId, dayName] of days) {
    const openingElement = $(openId);
    const closingElement = $(closeId);

    if (!openingElement || !closingElement) {
      showFeedback(
        `Opening hours fields are missing for ${dayName}.`,
        "error"
      );
      return false;
    }

    const opening = openingElement.value;
    const closing = closingElement.value;

    if (!opening || !closing || closing <= opening) {
      showFeedback(
        `${dayName} closing time must be later than opening time.`,
        "error"
      );

      closingElement.focus();
      return false;
    }
  }

  return true;
}

function validateSecuritySettings() {
  const mfa = form.elements.namedItem("requireMFA");
  const timeout = form.elements.namedItem("sessionTimeout");
  const audit = form.elements.namedItem("auditChanges");

  if (!mfa || !timeout || !audit) {
    showFeedback(
      "Required security settings are missing.",
      "error"
    );
    return false;
  }

  if (!mfa.checked || !timeout.checked || !audit.checked) {
    showFeedback(
      "Staff MFA, automatic session timeout and audit logging must remain enabled.",
      "error"
    );
    return false;
  }

  return true;
}

function getColomboDateTime() {
  return new Intl.DateTimeFormat("en-GB", {
    dateStyle: "medium",
    timeStyle: "short",
    timeZone: "Asia/Colombo"
  }).format(new Date());
}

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

    saveInformation.textContent =
      `Saved locally ${getColomboDateTime()} (Asia/Colombo). Backend synchronisation required.`;

    showFeedback(
      "Settings saved in this browser. Connect the backend to apply clinic-wide changes."
    );
  } catch (error) {
    console.error("Unable to save settings:", error);

    showFeedback(
      "Unable to save settings.",
      "error"
    );
  }
});

$("cancelButton").addEventListener("click", () => {
  if (savedSettings) {
    applyFormSettings(savedSettings);
  } else {
    form.reset();
  }

  showFeedback("Unsaved changes cancelled.");
});

const tabs = document.querySelectorAll(".tab");

tabs.forEach(tab => {
  tab.addEventListener("click", () => {
    tabs.forEach(item => item.classList.remove("active"));
    tab.classList.add("active");

    const targetId = tab.dataset.target;
    const target = $(targetId);

    if (target) {
      target.scrollIntoView({
        behavior: "smooth",
        block: "start"
      });
    }
  });
});

function searchSettings(query) {
  const search = query.toLowerCase().trim();

  if (!search) return;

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
    section.keywords.some(keyword => search.includes(keyword))
  );

  if (match) {
    const target = $(match.id);

    if (target) {
      target.scrollIntoView({
        behavior: "smooth",
        block: "start"
      });
    }
  }
}

function setupNavbarEvents() {
  const globalSearch = $("globalSearch");

  const notificationButton =
    $("notificationButton") || $("notificationBtn");

  if (globalSearch && !globalSearch.dataset.settingsReady) {
    globalSearch.dataset.settingsReady = "true";

    globalSearch.addEventListener("keydown", event => {
      if (event.key !== "Enter") return;

      event.preventDefault();
      searchSettings(globalSearch.value);
    });
  }

  if (
    notificationButton &&
    !notificationButton.dataset.settingsReady
  ) {
    notificationButton.dataset.settingsReady = "true";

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
    (event.ctrlKey || event.metaKey) &&
    event.key.toLowerCase() === "k"
  ) {
    event.preventDefault();

    const globalSearch = $("globalSearch");

    if (
      globalSearch &&
      globalSearch.offsetParent !== null
    ) {
      globalSearch.focus();
    } else {
      const fallback = form.querySelector(
        'input[type="text"], input[type="search"]'
      );

      fallback?.focus();
    }
  }
});

function initializeSettings() {
  populateTimeSelectors();

  const stored = loadStoredSettings();

  if (stored) {
    applyFormSettings(stored);
  }

  savedSettings = getFormSettings();
}

initializeSettings();
