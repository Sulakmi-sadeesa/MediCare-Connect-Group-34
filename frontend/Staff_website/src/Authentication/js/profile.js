"use strict";

document.addEventListener("DOMContentLoaded", () => {

    const $ = id => document.getElementById(id);

    const API_BASE = (
        window.MEDICARE_API_BASE_URL ||
        "http://localhost:8080"
    ).replace(/\/+$/, "");

    const PROFILE_API =
        `${API_BASE}/api/staff/profile`;

    const editBtn = $("editBtn");
    const modal = $("editModal");
    const form = $("editProfileForm");
    const saveBtn = $("saveProfileBtn");
    const photoInput = $("photoInput");

    let profile = null;
    let selectedPhoto = null;
    let photoChanged = false;
    let saving = false;
    let readingPhoto = false;

    const roleNames = {
        ADMIN: "Administrator",
        DOCTOR: "Doctor",
        RECEPTIONIST: "Receptionist",
        PHARMACIST: "Pharmacist",
        LAB: "Laboratory Technician",
        XRAY: "X-Ray Technician",
        SCAN: "Scan Technician"
    };

    // Get authentication token

    function getToken() {

        return sessionStorage.getItem("medicare_token") ||
            localStorage.getItem("medicare_token");
    }

    // Clear login session

    function redirectToLogin() {

        ["medicare_token", "medicare_user"].forEach(key => {

            sessionStorage.removeItem(key);
            localStorage.removeItem(key);

        });

        window.location.replace("index.html");
    }

    // Send authenticated API request

    async function request(options = {}) {

        const token = getToken();

        if (!token) {

            redirectToLogin();

            throw new Error("Please login again.");
        }

        const response = await fetch(PROFILE_API, {

            ...options,

            headers: {

                "Accept": "application/json",

                "Content-Type": "application/json",

                "Authorization": `Bearer ${token}`,

                ...(options.headers || {})
            }
        });

        if (response.status === 401) {

            redirectToLogin();

            throw new Error("Your session has expired.");
        }

        const data = await response.json()
            .catch(() => ({}));

        if (!response.ok) {

            throw new Error(
                data.message ||
                data.detail ||
                "Unable to complete the request."
            );
        }

        return data;
    }

    // Display status message

    function showMessage(id, message, error = false) {

        const element = $(id);

        element.textContent = message;

        element.classList.toggle("error", error);

        element.classList.toggle(
            "success",
            !error && Boolean(message)
        );
    }

    // Get first letter of staff name

    function getInitial(name) {

        const value = String(name || "").trim();

        return value
            ? Array.from(value)[0].toUpperCase()
            : "?";
    }

    // Format staff role

    function formatRole(role) {

        return roleNames[role] || role || "—";
    }

    // Display text value

    function setText(id, value) {

        $(id).textContent = value || "—";
    }

    // Display profile photo or initial

    function displayAvatar(
        imageId,
        initialId,
        name,
        photo
    ) {

        const image = $(imageId);
        const initial = $(initialId);

        initial.textContent = getInitial(name);

        image.hidden = true;
        initial.hidden = false;

        image.onload = () => {

            image.hidden = false;
            initial.hidden = true;
        };

        image.onerror = () => {

            image.hidden = true;
            initial.hidden = false;
        };

        if (
            photo &&
            /^data:image\/(jpeg|png);base64,/.test(photo)
        ) {

            image.src = photo;

        } else {

            image.removeAttribute("src");
        }
    }

    // Update profile information

    function updateProfileUI() {

        if (!profile) return;

        setText("displayName", profile.fullName);

        setText("fullName", profile.fullName);

        setText("email", profile.email);

        setText("phone", profile.phone);

        setText("department", profile.department);

        setText("staffId", profile.staffId);

        setText("joinedDate", profile.startDate);

        setText(
            "displayRole",
            formatRole(profile.role)
        );

        setText(
            "role",
            formatRole(profile.role)
        );

        setText("headerStatus", profile.status);

        setText("profileStatus", profile.status);

        displayAvatar(
            "profilePhoto",
            "profileInitial",
            profile.fullName,
            profile.profilePhoto
        );

        document.dispatchEvent(
            new CustomEvent("staffProfileUpdated", {
                detail: profile
            })
        );
    }

    // Load staff profile from database

    async function loadProfile() {

        editBtn.disabled = true;

        try {

            profile = await request({
                method: "GET"
            });

            updateProfileUI();

            editBtn.disabled = false;

            showMessage("profileMessage", "");

        } catch (error) {

            setText(
                "displayName",
                "Profile unavailable"
            );

            showMessage(
                "profileMessage",
                error.message,
                true
            );
        }
    }

    // Open edit profile modal

    function openEditModal() {

        if (!profile || saving) return;

        $("editName").value =
            profile.fullName || "";

        $("editEmail").value =
            profile.email || "";

        $("editPhone").value =
            profile.phone || "";

        $("editStaffId").value =
            profile.staffId || "";

        $("editRole").value =
            formatRole(profile.role);

        selectedPhoto =
            profile.profilePhoto || "";

        photoChanged = false;

        photoInput.value = "";

        displayAvatar(
            "editPhotoPreview",
            "editInitial",
            profile.fullName,
            selectedPhoto
        );

        showMessage("editMessage", "");

        modal.classList.add("show");

        modal.setAttribute("aria-hidden", "false");

        document.body.style.overflow = "hidden";

        $("editName").focus();
    }

    // Close edit profile modal

    function closeEditModal() {

        if (saving || readingPhoto) return;

        modal.classList.remove("show");

        modal.setAttribute("aria-hidden", "true");

        document.body.style.overflow = "";

        editBtn.focus();
    }

    editBtn.addEventListener(
        "click",
        openEditModal
    );

    $("closeModal").addEventListener(
        "click",
        closeEditModal
    );

    $("cancelEdit").addEventListener(
        "click",
        closeEditModal
    );

    modal.addEventListener("click", event => {

        if (event.target === modal) {

            closeEditModal();
        }
    });

    document.addEventListener("keydown", event => {

        if (
            event.key === "Escape" &&
            modal.classList.contains("show")
        ) {

            closeEditModal();
        }
    });

    // Update initial while editing name

    $("editName").addEventListener("input", () => {

        $("editInitial").textContent =
            getInitial($("editName").value);
    });

    // Select profile photo

    photoInput.addEventListener("change", () => {

        const file = photoInput.files[0];

        if (!file || saving || readingPhoto) return;

        const allowedTypes = [
            "image/jpeg",
            "image/png"
        ];

        if (!allowedTypes.includes(file.type)) {

            showMessage(
                "editMessage",
                "Please select a JPG or PNG image.",
                true
            );

            photoInput.value = "";

            return;
        }

        if (file.size > 2 * 1024 * 1024) {

            showMessage(
                "editMessage",
                "Photo must be smaller than 2 MB.",
                true
            );

            photoInput.value = "";

            return;
        }

        readingPhoto = true;
        saveBtn.disabled = true;
        $("removePhotoBtn").disabled = true;

        const reader = new FileReader();

        reader.onload = () => {

            const candidate = String(reader.result);

            const testImage = new Image();

            testImage.onload = () => {

                selectedPhoto = candidate;
                photoChanged = true;

                displayAvatar(
                    "editPhotoPreview",
                    "editInitial",
                    $("editName").value,
                    selectedPhoto
                );

                showMessage("editMessage", "");

                finishReading();
            };

            testImage.onerror = () => {

                showMessage(
                    "editMessage",
                    "The selected image is invalid.",
                    true
                );

                finishReading();
            };

            testImage.src = candidate;
        };

        reader.onerror = () => {

            showMessage(
                "editMessage",
                "Unable to read the selected photo.",
                true
            );

            finishReading();
        };

        reader.readAsDataURL(file);
    });

    function finishReading() {

        readingPhoto = false;

        saveBtn.disabled = false;

        $("removePhotoBtn").disabled = false;

        photoInput.value = "";
    }

    // Remove existing profile photo

    $("removePhotoBtn").addEventListener("click", () => {

        if (saving || readingPhoto) return;

        selectedPhoto = "";

        photoChanged = true;

        photoInput.value = "";

        displayAvatar(
            "editPhotoPreview",
            "editInitial",
            $("editName").value,
            ""
        );

        showMessage("editMessage", "");
    });

    // Save profile changes

    form.addEventListener("submit", async event => {

        event.preventDefault();

        if (saving || readingPhoto) return;

        const fullName = $("editName").value.trim();

        const phone = $("editPhone").value.trim();

        if (!fullName || !phone) {

            showMessage(
                "editMessage",
                "Please complete all required fields.",
                true
            );

            return;
        }

        if (!/^[+0-9 ()-]{7,25}$/.test(phone)) {

            showMessage(
                "editMessage",
                "Please enter a valid phone number.",
                true
            );

            return;
        }

        const payload = {
            fullName,
            phone
        };

        if (photoChanged) {

            payload.profilePhoto = selectedPhoto;
        }

        saving = true;

        saveBtn.disabled = true;

        photoInput.disabled = true;

        $("removePhotoBtn").disabled = true;

        saveBtn.textContent = "Saving...";

        showMessage("editMessage", "");

        try {

            profile = await request({

                method: "PUT",

                body: JSON.stringify(payload)
            });

            updateStoredUser();

            updateProfileUI();

            saving = false;

            closeEditModal();

            showMessage(
                "profileMessage",
                "Profile updated successfully."
            );

        } catch (error) {

            showMessage(
                "editMessage",
                error.message,
                true
            );

        } finally {

            saving = false;

            saveBtn.disabled = false;

            photoInput.disabled = false;

            $("removePhotoBtn").disabled = false;

            saveBtn.textContent = "Save Changes";
        }
    });

    // Update stored staff name

    function updateStoredUser() {

        const storage = sessionStorage.getItem(
            "medicare_token"
        )
            ? sessionStorage
            : localStorage;

        try {

            const user = JSON.parse(
                storage.getItem("medicare_user") || "{}"
            );

            user.fullName = profile.fullName;

            user.role = profile.role;

            user.staffId = profile.staffId;

            storage.setItem(
                "medicare_user",
                JSON.stringify(user)
            );

        } catch (error) {

            console.warn(
                "Unable to update stored user information."
            );
        }
    }

    loadProfile();
});