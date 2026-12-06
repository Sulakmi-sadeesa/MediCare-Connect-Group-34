(() => {

    const $ = id => document.getElementById(id);

    const form = $("profileForm");

    const saveButton = document.querySelector(".save-btn");

    const status = $("profileSaveStatus");

    const API_BASE =
        window.MEDICARE_API_BASE_URL ||
        "http://localhost:8080";

    let savedProfile = null;

    // Get patient authentication token

    function getToken() {

        return sessionStorage.getItem("medicare_token") ||
               localStorage.getItem("medicare_token");

    }

    // Display profile status message

    function showMessage(message, isError = false) {

        status.textContent = message;

        status.style.color = isError
            ? "#dc2626"
            : "#15803d";

    }

    // Send authenticated API requests

    async function request(method, body) {

        const token = getToken();

        if (!token) {

            throw new Error(
                "Please log in to your account."
            );

        }

        const response = await fetch(
            `${API_BASE}/api/patients/me`,
            {
                method: method,

                headers: {
                    "Authorization": `Bearer ${token}`,
                    "Content-Type": "application/json",
                    "Accept": "application/json"
                },

                cache: "no-store",

                ...(body
                    ? { body: JSON.stringify(body) }
                    : {})
            }
        );

        if (response.status === 401) {

            throw new Error(
                "Your session has expired. Please log in again."
            );

        }

        if (response.status === 403) {

            throw new Error(
                "Unable to access your patient profile."
            );

        }

        if (!response.ok) {

            const error = await response.json()
                .catch(() => ({}));

            throw new Error(
                error.message ||
                error.error ||
                `Unable to process your request (HTTP ${response.status}).`
            );

        }

        return response.json();

    }

    // Format dates

    function formatDate(value) {

        if (!value) return "—";

        const date = new Date(value);

        if (Number.isNaN(date.getTime())) {

            return "—";

        }

        return date.toLocaleDateString("en-GB", {

            day: "2-digit",

            month: "short",

            year: "numeric"

        });

    }

    // Display patient information

    function displayProfile(profile) {

        const fullName =
            profile.name ||
            profile.fullName ||
            "";

        $("fullName").value = fullName;

        $("email").value =
            profile.email || "";

        $("phone").value =
            profile.phone || "";

        $("dob").value =
            profile.dateOfBirth
                ? String(profile.dateOfBirth).slice(0, 10)
                : "";

        const genderSelect = $("gender");

        const gender = String(
            profile.gender || ""
        ).toLowerCase();

        const matchingOption =
            Array.from(genderSelect.options).find(
                option =>
                    option.value.toLowerCase() === gender
            );

        genderSelect.value =
            matchingOption
                ? matchingOption.value
                : "";

        $("nationalId").value =
            profile.nationalId || "";

        $("address").value =
            profile.address || "";

        // Display patient summary card

        $("displayName").textContent =
            fullName || "Patient";

        $("displayPatientId").textContent =
            profile.patientId ?? "—";

        $("displayRegisteredDate").textContent =
            formatDate(profile.registeredAt);

        $("twoFactorPhone").textContent =
            profile.phone || "Not provided";

        const bloodBadge =
            document.querySelector(".blood-badge");

        if (bloodBadge) {

            bloodBadge.textContent =
                profile.bloodGroup
                    ? `Blood Group: ${profile.bloodGroup}`
                    : "Blood group unavailable";

        }

    }

    // Enable or disable profile fields

    function setFormEnabled(enabled) {

        form.querySelectorAll(
            "input, select, textarea"
        ).forEach(element => {

            element.disabled = !enabled;

        });

        saveButton.disabled = !enabled;

    }

    // Load patient details from the database

    async function loadProfile() {

        setFormEnabled(false);

        showMessage("Loading your profile...");

        try {

            savedProfile = await request("GET");

            displayProfile(savedProfile);

            showMessage(
                "Your profile is up to date."
            );

            setFormEnabled(true);

        } catch (error) {

            console.error(
                "Patient profile loading failed:",
                error
            );

            if (error instanceof TypeError) {

                showMessage(
                    "Unable to connect to the backend. Please check your connection.",
                    true
                );

            } else {

                showMessage(
                    error.message,
                    true
                );

            }

        }

    }

    // Save updated patient information

    form.addEventListener("submit", async event => {

        event.preventDefault();

        if (!savedProfile) {

            showMessage(
                "Please load your profile before saving changes.",
                true
            );

            return;

        }

        const fullName =
            $("fullName").value.trim();

        const phone =
            $("phone").value.trim();

        const nic =
            $("nationalId").value
                .trim()
                .toUpperCase();

        const dateOfBirth =
            $("dob").value;

        const gender =
            $("gender").value;

        const address =
            $("address").value.trim();

        // Validate required fields

        if (!fullName || !phone) {

            showMessage(
                "Full name and phone number are required.",
                true
            );

            return;

        }

        // Validate phone number

        const validPhone =
            /^\+?[0-9\s()-]{8,20}$/;

        if (!validPhone.test(phone)) {

            showMessage(
                "Please enter a valid phone number.",
                true
            );

            return;

        }

        // Validate Sri Lankan NIC format

        const validNIC =
            /^(?:[0-9]{9}[VX]|[0-9]{12})$/;

        if (nic && !validNIC.test(nic)) {

            showMessage(
                "Please enter a valid Sri Lankan NIC number.",
                true
            );

            return;

        }

        // Validate date of birth

        const today = new Date();

        if (
            dateOfBirth &&
            new Date(dateOfBirth) > today
        ) {

            showMessage(
                "Date of birth cannot be a future date.",
                true
            );

            return;

        }

        // Prepare updated patient data

        const data = {

            fullName: fullName,

            phone: phone,

            dateOfBirth: dateOfBirth || null,

            gender: gender,

            nationalId: nic,

            address: address

        };

        setFormEnabled(false);

        saveButton.textContent = "Saving...";

        showMessage("Saving your profile...");

        try {

            // Update patient details in the database

            await request("PUT", data);

            // Reload updated information

            savedProfile = await request("GET");

            displayProfile(savedProfile);

            // Update stored patient name

            const storage =
                sessionStorage.getItem("medicare_token")
                    ? sessionStorage
                    : localStorage;

            const storedUser =
                storage.getItem("medicare_user");

            if (storedUser) {

                try {

                    const user = JSON.parse(storedUser);

                    user.fullName =
                        savedProfile.name ||
                        savedProfile.fullName ||
                        fullName;

                    storage.setItem(
                        "medicare_user",
                        JSON.stringify(user)
                    );

                } catch (error) {

                    console.warn(
                        "Unable to update stored patient information."
                    );

                }

            }

            showMessage(
                "Profile updated successfully."
            );

        } catch (error) {

            console.error(
                "Patient profile update failed:",
                error
            );

            if (error instanceof TypeError) {

                showMessage(
                    "Unable to connect to the backend. Please try again.",
                    true
                );

            } else {

                showMessage(
                    error.message,
                    true
                );

            }

        } finally {

            setFormEnabled(true);

            saveButton.innerHTML = `
                <i class="fa-solid fa-floppy-disk"></i>
                Save Changes
            `;

        }

    });

    // Discard unsaved changes

    window.discardChanges = function () {

        if (savedProfile) {

            displayProfile(savedProfile);

            showMessage(
                "Unsaved changes discarded."
            );

        }

    };

    // Navigate to change password page

    window.changePassword = function () {

        window.location.href =
            "change_password.html";

    };

    // Two-factor authentication

    window.configure2FA = function () {

        showMessage(
            "Two-factor authentication is not currently available.",
            true
        );

    };

    // Prevent future dates in date of birth field

    const currentDate = new Date();

    const year = currentDate.getFullYear();

    const month = String(
        currentDate.getMonth() + 1
    ).padStart(2, "0");

    const day = String(
        currentDate.getDate()
    ).padStart(2, "0");

    $("dob").max = `${year}-${month}-${day}`;

    // Load patient profile

    loadProfile();

})();