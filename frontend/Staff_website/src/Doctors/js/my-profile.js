const profileForm = document.getElementById("profileForm");
const profileFields = document.getElementById("profileFields");
const profileMessage = document.getElementById("profileMessage");
const saveProfileButton = document.getElementById("saveProfile");
let savedProfile = null;

const profileInputs = [
  "fullName",
  "email",
  "phone",
  "specialty",
  "department",
  "room",
  "schedule",
  "availableDays",
  "consultationFee"
];

function showProfileMessage(message, type) {
  profileMessage.textContent = message;
  profileMessage.className = `form-message ${type}`;
  profileMessage.hidden = false;
}

function authHeaders() {
  const token = sessionStorage.getItem("medicare_token") ||
    localStorage.getItem("medicare_token");
  if (!token) throw new Error("Your session has expired. Please sign in again.");
  return {
    Accept: "application/json",
    Authorization: `Bearer ${token}`
  };
}

async function profileRequest(url, options = {}) {
  const response = await fetch(url, {
    ...options,
    headers: {
      ...authHeaders(),
      ...(options.body ? { "Content-Type": "application/json" } : {}),
      ...options.headers
    }
  });
  const data = await response.json().catch(() => ({}));
  if (!response.ok) {
    const message = data.message || data.detail ||
      (response.status === 401
        ? "Your login session is no longer valid. Sign out, sign in again, and reopen My Profile. This can happen after restarting the backend with a new JWT_SECRET."
        : response.status === 400
        ? "The backend is still running an older version without the doctor profile endpoint. Stop and restart the backend from the updated project, then reload this page."
        : `Request failed (${response.status}).`);
    throw new Error(message);
  }
  return data;
}

function fillProfile(profile) {
  savedProfile = { ...profile };
  for (const id of profileInputs) {
    const input = document.getElementById(id);
    input.value = profile[id] ?? "";
  }
  document.getElementById("staffIdLabel").textContent =
    `Staff ID: ${profile.staffId || "Not assigned"}`;
  document.getElementById("profileSummaryName").textContent = profile.fullName;
  document.getElementById("profileAvatar").textContent = profile.fullName
    .trim()
    .split(/\s+/)
    .slice(0, 2)
    .map(part => part[0]?.toUpperCase() || "")
    .join("");
  profileFields.disabled = false;

  window.componentsReady?.then(() => {
    const navbarName = document.querySelector(".doctor-name");
    const avatar = document.querySelector(".topright .avatar");
    if (navbarName) {
      navbarName.firstChild.textContent = profile.fullName;
      const subtitle = navbarName.querySelector("small");
      if (subtitle) subtitle.textContent = `Doctor • ${profile.specialty || "Clinic"}`;
    }
    if (avatar) avatar.textContent = document.getElementById("profileAvatar").textContent;
  });
}

async function loadProfile() {
  profileFields.disabled = true;
  try {
    const profile = await profileRequest(
      `${window.MEDICARE_API_BASE_URL}/api/doctors/me`
    );
    fillProfile(profile);
  } catch (error) {
    showProfileMessage(error.message, "error");
  }
}

profileForm.addEventListener("submit", async event => {
  event.preventDefault();
  profileMessage.hidden = true;
  saveProfileButton.disabled = true;
  saveProfileButton.textContent = "Saving…";

  const payload = Object.fromEntries(
    profileInputs.map(id => [id, document.getElementById(id).value.trim()])
  );
  payload.consultationFee = Number(payload.consultationFee);

  try {
    const updated = await profileRequest(
      `${window.MEDICARE_API_BASE_URL}/api/doctors/me`,
      { method: "PUT", body: JSON.stringify(payload) }
    );
    fillProfile(updated);
    showProfileMessage("Your profile changes have been saved.", "success");
  } catch (error) {
    showProfileMessage(error.message, "error");
  } finally {
    saveProfileButton.disabled = false;
    saveProfileButton.textContent = "Save changes";
  }
});

document.getElementById("resetProfile").addEventListener("click", () => {
  if (savedProfile) fillProfile(savedProfile);
  profileMessage.hidden = true;
});

loadProfile();
