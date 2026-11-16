
/* ==========================================
   MEDICARE CONNECT - AUTHENTICATION NAVBAR
========================================== */

async function loadNavbar() {

    const container =
        document.getElementById("navbar-container");

    if (!container) return;

    try {

        const response = await fetch("navbar.html");

        if (!response.ok) {
            throw new Error(
                `Navbar loading failed: HTTP ${response.status}`
            );
        }

        container.innerHTML = await response.text();

        initializeMobileNavigation();

        console.log("Navbar loaded successfully");

    } catch (error) {

        console.error("Navbar loading error:", error);

    }
}

/* ==========================================
   MOBILE NAVIGATION
========================================== */

function initializeMobileNavigation() {

    const menuButton =
        document.getElementById("mobileMenuToggle");

    const nav =
        document.querySelector(".top-navbar .navbar-links");

    if (!menuButton || !nav) {
        console.error("Mobile navigation elements missing");
        return;
    }

    /* CREATE OVERLAY */

    const overlay = document.createElement("div");
    overlay.className = "auth-nav-overlay";
    document.body.appendChild(overlay);

    /* CREATE CLOSE BUTTON */

    const closeButton = document.createElement("button");

    closeButton.type = "button";
    closeButton.className = "auth-nav-close";
    closeButton.innerHTML = "&times;";
    closeButton.setAttribute(
        "aria-label",
        "Close navigation"
    );

    nav.prepend(closeButton);

    /* CLOSE MENU */

    function closeMenu() {

        nav.classList.remove("mobile-open");
        overlay.classList.remove("show");

        document.body.classList.remove("auth-menu-open");

        menuButton.setAttribute(
            "aria-expanded",
            "false"
        );
    }

    /* OPEN MENU */

    function openMenu() {

        if (window.innerWidth > 1050) return;

        nav.classList.add("mobile-open");
        overlay.classList.add("show");

        document.body.classList.add("auth-menu-open");

        menuButton.setAttribute(
            "aria-expanded",
            "true"
        );
    }

    /* HAMBURGER CLICK */

    menuButton.addEventListener("click", function () {

        if (nav.classList.contains("mobile-open")) {
            closeMenu();
        } else {
            openMenu();
        }

    });

    /* CLOSE EVENTS */

    closeButton.addEventListener("click", closeMenu);
    overlay.addEventListener("click", closeMenu);

    document.addEventListener("keydown", function (event) {

        if (event.key === "Escape") {
            closeMenu();
        }

    });

    nav.querySelectorAll("a").forEach(function (link) {

        link.addEventListener("click", closeMenu);

    });

    window.addEventListener("resize", function () {

        if (window.innerWidth > 1050) {
            closeMenu();
        }

    });

    /* ACTIVE NAVIGATION */

    const currentPage =
        window.location.pathname.split("/").pop();

    nav.querySelectorAll("a").forEach(function (link) {

        link.classList.toggle(
            "active",
            link.getAttribute("href") === currentPage
        );

    });
}

/* ==========================================
   INITIALIZE
========================================== */

if (document.readyState === "loading") {

    document.addEventListener(
        "DOMContentLoaded",
        loadNavbar,
        { once: true }
    );

} else {

    loadNavbar();

}
