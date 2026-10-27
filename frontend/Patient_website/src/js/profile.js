
/* =========================================
   MY PROFILE PAGE JAVASCRIPT
========================================= */


/* =========================================
   SIDEBAR
========================================= */

const sidebar = document.getElementById("sidebar");

const overlay = document.getElementById("sidebarOverlay");

const logoToggle = document.getElementById("logoToggle");

const sidebarClose = document.getElementById("sidebarClose");


function openSidebar() {

    sidebar.classList.add("open");

    document.body.classList.add("sidebar-open");

    logoToggle.setAttribute("aria-expanded", "true");

    if (window.innerWidth <= 1000) {
        overlay.classList.add("show");
    }

}


function closeSidebar() {

    sidebar.classList.remove("open");

    document.body.classList.remove("sidebar-open");

    overlay.classList.remove("show");

    logoToggle.setAttribute("aria-expanded", "false");

}


function toggleSidebar() {

    if (sidebar.classList.contains("open")) {
        closeSidebar();
    } else {
        openSidebar();
    }

}


logoToggle.addEventListener("click", toggleSidebar);

sidebarClose.addEventListener("click", closeSidebar);

overlay.addEventListener("click", closeSidebar);


window.addEventListener("resize", function () {

    if (window.innerWidth > 1000) {

        overlay.classList.remove("show");

    } else if (sidebar.classList.contains("open")) {

        overlay.classList.add("show");

    }

});


/* =========================================
   PROFILE FORM ELEMENTS
========================================= */

const profileForm = document.getElementById("profileForm");

const editProfile = document.getElementById("editProfile");

const cancelEdit = document.getElementById("cancelEdit");

const formActions = document.getElementById("formActions");

const displayName = document.getElementById("displayName");

const displayEmail = document.getElementById("displayEmail");

const displayPhone = document.getElementById("displayPhone");

const displayLocation = document.getElementById("displayLocation");

const toast = document.getElementById("toast");

let toastTimer;

let isEditing = false;

let savedValues = {};


/* =========================================
   GET ALL PROFILE FIELDS
========================================= */

function getProfileFields() {

    return profileForm.querySelectorAll(
        "input, select"
    );

}


/* =========================================
   SAVE CURRENT FIELD VALUES
========================================= */

function captureCurrentValues() {

    const values = {};

    getProfileFields().forEach(function (field) {

        values[field.id] = field.value;

    });

    return values;

}


/* =========================================
   ENABLE OR DISABLE EDITING
========================================= */

function setEditing(enabled) {

    isEditing = enabled;

    getProfileFields().forEach(function (field) {

        field.disabled = !enabled;

    });

    formActions.hidden = !enabled;

    editProfile.hidden = enabled;

}


/* =========================================
   EDIT PROFILE
========================================= */

editProfile.addEventListener("click", function () {

    savedValues = captureCurrentValues();

    setEditing(true);

    document.getElementById("firstName").focus();

});


/* =========================================
   CANCEL EDIT
========================================= */

cancelEdit.addEventListener("click", function () {

    getProfileFields().forEach(function (field) {

        if (savedValues[field.id] !== undefined) {

            field.value = savedValues[field.id];

        }

    });

    setEditing(false);

    showToast("Changes cancelled.");

});


/* =========================================
   UPDATE PROFILE CARD
========================================= */

function updateProfileCard() {

    const firstName =
        document.getElementById("firstName").value.trim();

    const lastName =
        document.getElementById("lastName").value.trim();

    const email =
        document.getElementById("email").value.trim();

    const phone =
        document.getElementById("phone").value.trim();

    const city =
        document.getElementById("city").value.trim();

    const country =
        document.getElementById("country").value.trim();


    displayName.textContent =
        firstName + " " + lastName;

    displayEmail.textContent = email;

    displayPhone.textContent = phone;

    displayLocation.textContent =
        city + ", " + country;

}


/* =========================================
   SAVE PROFILE CHANGES
========================================= */

profileForm.addEventListener("submit", function (event) {

    event.preventDefault();

    if (!profileForm.reportValidity()) {
        return;
    }

    updateProfileCard();

    savedValues = captureCurrentValues();

    setEditing(false);

    /*
       Demo only:
       The edited profile is stored in the page
       until it is refreshed.

       A real application must send the data
       securely to the authenticated backend.
    */

    showToast(
        "Profile updated in this demo. " +
        "Changes are not saved to the server."
    );

});


/* =========================================
   PROFILE PHOTO
========================================= */

const changePhoto = document.getElementById("changePhoto");

const photoInput = document.getElementById("photoInput");

const profilePhoto = document.getElementById("profilePhoto");

let photoObjectUrl = null;


changePhoto.addEventListener("click", function () {

    photoInput.click();

});


photoInput.addEventListener("change", function () {

    const file = photoInput.files[0];

    if (!file) return;


    if (
        file.type !== "image/jpeg" &&
        file.type !== "image/png"
    ) {

        showToast("Please select a JPG or PNG image.");

        photoInput.value = "";

        return;

    }


    if (file.size > 5 * 1024 * 1024) {

        showToast("Maximum image size is 5 MB.");

        photoInput.value = "";

        return;

    }


    if (photoObjectUrl) {
        URL.revokeObjectURL(photoObjectUrl);
    }

    photoObjectUrl = URL.createObjectURL(file);

    profilePhoto.src = photoObjectUrl;

    const navbarPhoto = document.querySelector(".avatar img");

    if (navbarPhoto) {
        navbarPhoto.src = photoObjectUrl;
    }


    showToast(
        "Photo preview updated. " +
        "Upload to the server is not connected."
    );

});


/* =========================================
   SECURITY SETTINGS
========================================= */

const infoModal = document.getElementById("infoModal");

const modalTitle = document.getElementById("modalTitle");

const modalMessage = document.getElementById("modalMessage");


function openInfoModal(title, message) {

    modalTitle.textContent = title;

    modalMessage.textContent = message;

    infoModal.hidden = false;

}


function closeInfoModal() {

    infoModal.hidden = true;

}


document.getElementById("changePassword")
    .addEventListener("click", function () {

        openInfoModal(
            "Change Password",
            "Password changes require a secure " +
            "authenticated backend. " +
            "This feature is not connected in the demo."
        );

    });


document.getElementById("twoFactorButton")
    .addEventListener("click", function () {

        openInfoModal(
            "Two-Factor Authentication",
            "Two-factor authentication requires " +
            "backend verification and secure setup. " +
            "This feature is not connected in the demo."
        );

    });


document.getElementById("modalClose")
    .addEventListener("click", closeInfoModal);

document.getElementById("modalDone")
    .addEventListener("click", closeInfoModal);


infoModal.addEventListener("click", function (event) {

    if (event.target === infoModal) {
        closeInfoModal();
    }

});


/* =========================================
   TOAST
========================================= */

function showToast(message) {

    toast.textContent = message;

    toast.classList.add("show");

    clearTimeout(toastTimer);

    toastTimer = setTimeout(function () {

        toast.classList.remove("show");

    }, 3000);

}


/* =========================================
   ESCAPE KEY
========================================= */

document.addEventListener("keydown", function (event) {

    if (event.key === "Escape") {

        closeSidebar();

        closeInfoModal();

    }

});


/* =========================================
   INITIAL PAGE LOAD
========================================= */

// Sidebar starts hidden.

closeSidebar();

// Form fields start disabled.

setEditing(false);

// Store initial demo profile values.

savedValues = captureCurrentValues();
