
document.addEventListener("DOMContentLoaded", () => {

    // HTML ELEMENTS
    const editBtn = document.getElementById("editBtn");
    const modal = document.getElementById("editModal");
    const closeModal = document.getElementById("closeModal");
    const cancelEdit = document.getElementById("cancelEdit");
    const form = document.getElementById("editProfileForm");

    const displayName = document.getElementById("displayName");
    const fullName = document.getElementById("fullName");
    const email = document.getElementById("email");
    const phone = document.getElementById("phone");

    const editName = document.getElementById("editName");
    const editEmail = document.getElementById("editEmail");
    const editPhone = document.getElementById("editPhone");

    // MOBILE NAVIGATION
    const menuBtn = document.getElementById("menuBtn");
    const topNav = document.getElementById("topNav");

    menuBtn.addEventListener("click", () => {
        topNav.classList.toggle("open");
    });

    // SAMPLE PROFILE DATA
    // Replace with authenticated staff data from backend.
    const defaultProfile = {
        name: "Dr. Nimesha Perera",
        email: "nimesha.perera@medihouse.lk",
        phone: "+94 77 123 4567"
    };

    const storageKey = "mediHouseDemoStaffProfile";

    // LOAD SAVED PROFILE
    let profile = { ...defaultProfile };

    try {
        const savedProfile = JSON.parse(
            localStorage.getItem(storageKey)
        );

        if (savedProfile && typeof savedProfile === "object") {
            profile = { ...profile, ...savedProfile };
        }
    } catch (error) {
        console.warn("Could not load saved profile.");
    }

    function updateProfileUI() {
        displayName.textContent = profile.name;
        fullName.textContent = profile.name;
        email.textContent = profile.email;
        phone.textContent = profile.phone;
    }

    updateProfileUI();

    // OPEN EDIT PROFILE
    editBtn.addEventListener("click", () => {

        editName.value = profile.name;
        editEmail.value = profile.email;
        editPhone.value = profile.phone;

        modal.classList.add("show");
        editName.focus();
    });

    // CLOSE MODAL
    function hideModal() {
        modal.classList.remove("show");
    }

    closeModal.addEventListener("click", hideModal);
    cancelEdit.addEventListener("click", hideModal);

    // CLOSE WHEN CLICKING OUTSIDE
    modal.addEventListener("click", (event) => {
        if (event.target === modal) {
            hideModal();
        }
    });

    // ESC KEY
    document.addEventListener("keydown", (event) => {
        if (event.key === "Escape") {
            hideModal();
        }
    });

    // SAVE PROFILE CHANGES
    form.addEventListener("submit", (event) => {

        event.preventDefault();

        const name = editName.value.trim();
        const newEmail = editEmail.value.trim();
        const newPhone = editPhone.value.trim();

        if (!name || !newEmail || !newPhone) {
            alert("Please complete all fields.");
            return;
        }

        profile = {
            name: name,
            email: newEmail,
            phone: newPhone
        };

        // Demo storage only.
        // In production, save via authenticated backend API.
        localStorage.setItem(
            storageKey,
            JSON.stringify(profile)
        );

        updateProfileUI();
        hideModal();

        alert("Profile updated successfully!");
    });

    // FALLBACK PROFILE IMAGE
    const profilePhoto = document.getElementById("profilePhoto");

    profilePhoto.addEventListener("error", () => {
        profilePhoto.style.background = "#eaf2ff";
        profilePhoto.style.objectFit = "contain";
        profilePhoto.alt = "Profile image unavailable";
    });

});
