"use strict";

document.addEventListener("DOMContentLoaded", async () => {

    const navbarContainer =
        document.getElementById("navbar-container");

    if (!navbarContainer) return;

    try {

        const response = await fetch("navbar.html");

        if (!response.ok) {

            throw new Error("Navbar loading failed");
        }

        navbarContainer.innerHTML =
            await response.text();

        initializeStaffNavbar();

    } catch (error) {

        console.error("Navbar error:", error);
    }
});

// Initialize staff navbar

function initializeStaffNavbar() {

    const profileBtn =
        document.getElementById("staffProfileBtn");

    const profileMenu =
        document.getElementById("staffProfileMenu");

    const logoutBtn =
        document.getElementById("staffLogoutBtn");

    function closeProfileMenu() {

        if (!profileBtn || !profileMenu) return;

        profileMenu.classList.remove("active");

        profileBtn.setAttribute(
            "aria-expanded",
            "false"
        );
    }

    if (profileBtn && profileMenu) {

        profileBtn.addEventListener("click", event => {

            event.stopPropagation();

            const isOpen =
                profileMenu.classList.toggle("active");

            profileBtn.setAttribute(
                "aria-expanded",
                String(isOpen)
            );
        });

        document.addEventListener("click", event => {

            if (
                !event.target.closest(
                    ".staff-profile-wrapper"
                )
            ) {

                closeProfileMenu();
            }
        });

        document.addEventListener("keydown", event => {

            if (event.key === "Escape") {

                closeProfileMenu();
            }
        });
    }

    if (logoutBtn) {

        logoutBtn.addEventListener("click", event => {

            event.preventDefault();

            closeProfileMenu();

            showLogoutConfirmation();
        });
    }

    loadNavbarProfile();

    document.addEventListener(
        "staffProfileUpdated",
        event => {

            updateNavbarAvatar(event.detail);
        }
    );
}

// Get authentication token

function getStaffNavbarToken() {

    return sessionStorage.getItem("medicare_token") ||
        localStorage.getItem("medicare_token");
}

// Load navbar profile

async function loadNavbarProfile() {

    const token = getStaffNavbarToken();

    if (!token) return;

    const API_BASE = (
        window.MEDICARE_API_BASE_URL ||
        "http://localhost:8080"
    ).replace(/\/+$/, "");

    try {

        const storedUser =
            sessionStorage.getItem("medicare_user") ||
            localStorage.getItem("medicare_user");

        if (storedUser) {

            updateNavbarAvatar(
                JSON.parse(storedUser)
            );
        }

    } catch (error) {

        console.warn(
            "Unable to load stored staff information."
        );
    }

    try {

        const response = await fetch(
            `${API_BASE}/api/staff/profile`,
            {
                headers: {
                    "Authorization": `Bearer ${token}`,
                    "Accept": "application/json"
                }
            }
        );

        if (!response.ok) return;

        const profile = await response.json();

        if (getStaffNavbarToken() === token) {

            updateNavbarAvatar(profile);
        }

    } catch (error) {

        console.warn(
            "Unable to load navbar profile."
        );
    }
}

// Display navbar avatar

function updateNavbarAvatar(profile) {

    const avatar =
        document.querySelector(".staff-avatar");

    if (!avatar || !profile) return;

    const name =
        String(profile.fullName || "").trim();

    const initial = name
        ? Array.from(name)[0].toUpperCase()
        : "?";

    avatar.textContent = initial;

    avatar.style.display = "flex";

    avatar.style.alignItems = "center";

    avatar.style.justifyContent = "center";

    avatar.style.borderRadius = "50%";

    avatar.style.overflow = "hidden";

    avatar.style.background = "#dceaff";

    avatar.style.color = "#2862ed";

    avatar.style.fontWeight = "700";

    const photo = profile.profilePhoto;

    if (
        !photo ||
        !/^data:image\/(jpeg|png);base64,/.test(photo)
    ) {

        return;
    }

    const image = document.createElement("img");

    image.alt = "";

    image.style.width = "100%";

    image.style.height = "100%";

    image.style.objectFit = "cover";

    image.style.borderRadius = "50%";

    image.onload = () => {

        avatar.replaceChildren(image);
    };

    image.onerror = () => {

        avatar.textContent = initial;
    };

    image.src = photo;
}

// Add logout popup styles

function addLogoutStyles() {

    if (
        document.getElementById(
            "staffLogoutStyles"
        )
    ) return;

    const style = document.createElement("style");

    style.id = "staffLogoutStyles";

    style.textContent = `

        .staff-logout-overlay {
            position: fixed;
            inset: 0;

            display: flex;
            align-items: center;
            justify-content: center;

            background: rgba(15, 23, 42, 0.5);

            padding: 20px;
            z-index: 10000;

            font-family: Arial, Helvetica, sans-serif;
        }

        .staff-logout-dialog {
            width: 100%;
            max-width: 400px;

            padding: 30px;

            background: #ffffff;
            border-radius: 18px;

            text-align: center;
            box-sizing: border-box;

            box-shadow: 0 15px 45px
                rgba(0, 0, 0, 0.15);
        }

        .staff-logout-icon {
            width: 60px;
            height: 60px;

            display: flex;
            align-items: center;
            justify-content: center;

            margin: 0 auto 18px;

            background: #fef2f2;
            color: #dc2626;

            border-radius: 50%;
            font-size: 24px;
        }

        .staff-logout-dialog h2 {
            margin: 0 0 12px;

            color: #1d293e;
            font-size: 22px;
            font-weight: 700;
        }

        .staff-logout-dialog p {
            margin: 0 0 25px;

            color: #687d9d;
            font-size: 14px;
            line-height: 1.6;
        }

        .staff-logout-actions {
            display: flex;
            gap: 12px;
        }

        .staff-logout-actions button {
            flex: 1;

            padding: 12px 15px;

            border-radius: 9px;

            font-family: inherit;
            font-size: 14px;
            font-weight: 600;

            cursor: pointer;
        }

        .staff-logout-no {
            background: #ffffff;
            color: #50627e;

            border: 1px solid #dce5f1;
        }

        .staff-logout-no:hover {
            background: #f1f5f9;
        }

        .staff-logout-yes {
            background: #dc2626;
            color: #ffffff;

            border: 1px solid #dc2626;
        }

        .staff-logout-yes:hover {
            background: #b91c1c;
        }
    `;

    document.head.appendChild(style);
}

// Show logout confirmation

function showLogoutConfirmation() {

    if (
        document.getElementById(
            "staffLogoutOverlay"
        )
    ) return;

    addLogoutStyles();

    const overlay = document.createElement("div");

    overlay.id = "staffLogoutOverlay";

    overlay.className = "staff-logout-overlay";

    overlay.innerHTML = `

        <div class="staff-logout-dialog"
             role="dialog"
             aria-modal="true"
             aria-labelledby="staffLogoutTitle">

            <div class="staff-logout-icon">

                <i class="fa-solid fa-right-from-bracket"></i>

            </div>

            <h2 id="staffLogoutTitle">
                Confirm Logout
            </h2>

            <p>
                Are you sure you want to log out?
            </p>

            <div class="staff-logout-actions">

                <button
                    type="button"
                    class="staff-logout-no"
                    id="staffLogoutNo"
                >
                    No
                </button>

                <button
                    type="button"
                    class="staff-logout-yes"
                    id="staffLogoutYes"
                >
                    Yes
                </button>

            </div>

        </div>
    `;

    const previousOverflow =
        document.body.style.overflow;

    const previousFocus =
        document.activeElement;

    document.body.appendChild(overlay);

    document.body.style.overflow = "hidden";

    const noBtn =
        document.getElementById("staffLogoutNo");

    const yesBtn =
        document.getElementById("staffLogoutYes");

    function closeConfirmation() {

        overlay.remove();

        document.body.style.overflow =
            previousOverflow;

        document.removeEventListener(
            "keydown",
            handleKeydown
        );

        if (
            previousFocus &&
            typeof previousFocus.focus === "function"
        ) {

            previousFocus.focus();
        }
    }

    function handleKeydown(event) {

        if (event.key === "Escape") {

            closeConfirmation();
        }

        if (event.key === "Tab") {

            event.preventDefault();

            if (document.activeElement === noBtn) {

                yesBtn.focus();

            } else {

                noBtn.focus();
            }
        }
    }

    noBtn.addEventListener(
        "click",
        closeConfirmation
    );

    yesBtn.addEventListener("click", () => {

        closeConfirmation();

        logoutStaff();
    });

    overlay.addEventListener("click", event => {

        if (event.target === overlay) {

            closeConfirmation();
        }
    });

    document.addEventListener(
        "keydown",
        handleKeydown
    );

    noBtn.focus();
}

// Logout staff account

function logoutStaff() {

    const authKeys = [
        "medicare_token",
        "medicare_user",
        "mediHouseDemoStaffProfile"
    ];

    authKeys.forEach(key => {

        sessionStorage.removeItem(key);

        localStorage.removeItem(key);
    });

    window.location.replace("index.html");
}