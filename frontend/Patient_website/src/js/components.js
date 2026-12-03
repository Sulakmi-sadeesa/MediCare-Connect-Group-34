/*  COMPONENT LOADING  */

async function loadComponents() {

    const isBeforeLogin =
        document.body.classList.contains("before-login");

    if (!isBeforeLogin && !(await validatePatientSession())) {
        return;
    }

    const components = [
        ["navbar-container", "components/navbar.html"]
    ];

    /* * After Login pages require the * original sidebar component. * * Before Login pages use the navbar * links as a mobile sidebar. */

    if (!isBeforeLogin) {
        components.push([
            "sidebar-container",
            "components/sidebar.html"
        ]);
    }

    async function validatePatientSession() {
        const token =
            sessionStorage.getItem("medicare_token") ||
            localStorage.getItem("medicare_token");

        if (!token) {
            window.location.replace("login.html");
            return false;
        }

        try {
            const response = await fetch(
                `${window.MEDICARE_API_BASE_URL || "http://localhost:8080"}/api/patients/me`,
                {
                    headers: {
                        Authorization: `Bearer ${token}`,
                        Accept: "application/json"
                    },
                    cache: "no-store"
                }
            );

            if (response.ok) {
                return true;
            }

            if (response.status === 401 || response.status === 403) {
                clearPatientSession();
                window.location.replace("login.html");
                return false;
            }

            throw new Error(`Session validation failed (HTTP ${response.status}).`);
        } catch (error) {
            console.error("Patient session validation failed:", error);
            window.location.replace("login.html");
            return false;
        }
    }

    function clearPatientSession() {
        ["medicare_token", "medicare_user"].forEach(key => {
            sessionStorage.removeItem(key);
            localStorage.removeItem(key);
        });
    }

    try {

        await Promise.all(
            components.map(async function ([id, path]) {

                const container =
                    document.getElementById(id);

                if (!container) {
                    throw new Error(
                        `Container not found: ${id}`
                    );
                }

                const response = await fetch(path);

                if (!response.ok) {
                    throw new Error(
                        `Failed to load: ${path} (HTTP ${response.status})`
                    );
                }

                container.innerHTML =
                    await response.text();

            })
        );

        /* * Initialize navigation only after * all required components are loaded. */

        if (isBeforeLogin) {

            initializeBeforeLoginNavigation();

        } else {

            initializeNavigation();

        }

    } catch (error) {

        console.error(
            "Component loading error:",
            error
        );

    }
}


/*  AFTER LOGIN PAGES - NAVIGATION Existing functionality preserved. Uses the original sidebar.html.  */

function initializeNavigation() {

    const sidebar =
        document.getElementById("sidebar");

    const overlay =
        document.getElementById("sidebarOverlay");

    const mobileMenuToggle =
        document.getElementById("mobileMenuToggle");

    const logoToggle =
        document.getElementById("logoToggle");

    const sidebarClose =
        document.getElementById("sidebarClose");

    if (
        !sidebar ||
        !overlay ||
        !mobileMenuToggle ||
        !sidebarClose
    ) {

        console.error(
            "Navigation elements not found"
        );

        return;
    }

    const logoutLink = document.getElementById("logoutLink");
    logoutLink?.addEventListener("click", event => {
        event.preventDefault();
        clearPatientSession();
        window.location.replace("login.html");
    });

    /*  OPEN SIDEBAR  */

    function openSidebar() {

        sidebar.classList.add("open");

        overlay.classList.add("active");

        document.body.style.overflow = "hidden";

        mobileMenuToggle.setAttribute(
            "aria-expanded",
            "true"
        );
    }


    /*  CLOSE SIDEBAR  */

    function closeSidebar() {

        sidebar.classList.remove("open");

        overlay.classList.remove("active");

        document.body.style.overflow = "";

        mobileMenuToggle.setAttribute(
            "aria-expanded",
            "false"
        );
    }


    /*  HAMBURGER MENU  */

    mobileMenuToggle.addEventListener(
        "click",
        function () {

            if (sidebar.classList.contains("open")) {

                closeSidebar();

            } else {

                openSidebar();

            }

        }
    );


    /*  DESKTOP LOGO BUTTON (OPTIONAL)  */

    if (logoToggle) {

        logoToggle.addEventListener(
            "click",
            function () {

                if (window.innerWidth <= 1050) {

                    openSidebar();

                }

            }
        );
    }


    /*  CLOSE BUTTON  */

    sidebarClose.addEventListener(
        "click",
        closeSidebar
    );


    /*  OVERLAY CLICK  */

    overlay.addEventListener(
        "click",
        closeSidebar
    );


    /*  ESCAPE KEY  */

    document.addEventListener(
        "keydown",
        function (event) {

            if (event.key === "Escape") {

                closeSidebar();

            }

        }
    );


    /*  DESKTOP RESIZE  */

    window.addEventListener(
        "resize",
        function () {

            if (window.innerWidth > 1050) {

                closeSidebar();

            }

        }
    );


    /*  ACTIVE NAVIGATION LINK  */

    const currentPage =
        window.location.pathname.split("/").pop();

    document.querySelectorAll(".sidebar-menu a")
        .forEach(function (link) {

            link.classList.remove("active");

            const href =
                link.getAttribute("href");

            if (
                href === currentPage ||
                (
                    currentPage ===
                    "appointment-details.html" &&
                    href === "appointments.html"
                )
            ) {

                link.classList.add("active");

            }

        });
}


/*  BEFORE LOGIN PAGES - NAVIGATION Shared across: - index.html - about.html - contact.html - services.html - doctors.html Uses navbar.html only. Does not affect After Login pages.  */

function initializeBeforeLoginNavigation() {

    const container =
        document.getElementById("navbar-container");

    if (!container) {
        return;
    }

    const menuButton =
        container.querySelector("#mobileMenuToggle");

    const nav =
        container.querySelector(".navbar-links");

    const loginLink =
        container.querySelector(".navbar-profile a");

    if (!menuButton || !nav) {

        console.error(
            "Before Login navbar elements not found"
        );

        return;
    }


    /*  LOGIN BUTTON  */

    if (loginLink) {

        loginLink.href = "login.html";

        loginLink.setAttribute(
            "aria-label",
            "Log in"
        );

        loginLink.setAttribute(
            "title",
            "Log in"
        );
    }


    /*  PREVENT DUPLICATE INITIALIZATION  */

    if (
        menuButton.dataset.beforeLoginReady === "true"
    ) {
        return;
    }

    menuButton.dataset.beforeLoginReady = "true";


    /*  REMEMBER ORIGINAL NAVBAR POSITION  */

    const originalParent = nav.parentNode;

    const placeholder =
        document.createComment(
            "Before Login Navigation Position"
        );

    originalParent.insertBefore(
        placeholder,
        nav
    );


    /*  CREATE MOBILE OVERLAY  */

    const overlay =
        document.createElement("div");

    overlay.className =
        "doctors-nav-overlay";

    overlay.setAttribute(
        "aria-hidden",
        "true"
    );

    document.body.appendChild(overlay);


    /*  CREATE SIDEBAR CLOSE BUTTON  */

    const closeButton =
        document.createElement("button");

    closeButton.type = "button";

    closeButton.className =
        "doctors-nav-close";

    closeButton.textContent = "×";

    closeButton.setAttribute(
        "aria-label",
        "Close navigation"
    );

    nav.prepend(closeButton);


    /*  CLOSE MOBILE SIDEBAR  */

    function closeBeforeLoginSidebar() {

        nav.classList.remove("mobile-open");

        overlay.classList.remove("show");

        document.body.classList.remove(
            "doctors-menu-open"
        );

        menuButton.setAttribute(
            "aria-expanded",
            "false"
        );

        nav.setAttribute(
            "aria-hidden",
            window.innerWidth <= 1050
                ? "true"
                : "false"
        );
    }


    /*  MOVE NAVIGATION BASED ON SCREEN SIZE Mobile: Navbar links move directly under body. Desktop: Navbar links return to navbar.html.  */

    function updateNavigationPosition() {

        if (window.innerWidth <= 1050) {

            if (nav.parentNode !== document.body) {

                document.body.appendChild(nav);

            }

            if (!nav.classList.contains("mobile-open")) {

                nav.setAttribute(
                    "aria-hidden",
                    "true"
                );

            }

        } else {

            closeBeforeLoginSidebar();

            if (nav.parentNode !== originalParent) {

                originalParent.insertBefore(
                    nav,
                    placeholder.nextSibling
                );

            }

            nav.setAttribute(
                "aria-hidden",
                "false"
            );
        }
    }


    /*  OPEN MOBILE SIDEBAR  */

    function openBeforeLoginSidebar() {

        if (window.innerWidth > 1050) {
            return;
        }

        updateNavigationPosition();

        nav.classList.add("mobile-open");

        overlay.classList.add("show");

        document.body.classList.add(
            "doctors-menu-open"
        );

        menuButton.setAttribute(
            "aria-expanded",
            "true"
        );

        nav.setAttribute(
            "aria-hidden",
            "false"
        );

        closeButton.focus();
    }


    /*  HAMBURGER BUTTON  */

    menuButton.addEventListener(
        "click",
        function (event) {

            event.preventDefault();

            event.stopImmediatePropagation();

            if (
                nav.classList.contains("mobile-open")
            ) {

                closeBeforeLoginSidebar();

            } else {

                openBeforeLoginSidebar();

            }

        },
        true
    );


    /*  CLOSE BUTTON  */

    closeButton.addEventListener(
        "click",
        closeBeforeLoginSidebar
    );


    /*  OVERLAY CLICK  */

    overlay.addEventListener(
        "click",
        closeBeforeLoginSidebar
    );


    /*  NAVIGATION LINKS Native anchor navigation is preserved.  */

    nav.querySelectorAll("a").forEach(
        function (link) {

            link.addEventListener(
                "click",
                function () {

                    closeBeforeLoginSidebar();

                }
            );

        }
    );


    /*  ESCAPE KEY  */

    document.addEventListener(
        "keydown",
        function (event) {

            if (event.key === "Escape") {

                closeBeforeLoginSidebar();

            }

        }
    );


    /*  RESPONSIVE RESIZE  */

    window.addEventListener(
        "resize",
        updateNavigationPosition
    );


    /*  ACTIVE NAVIGATION LINK  */

    const currentPage =
        window.location.pathname.split("/").pop() ||
        "index.html";

    nav.querySelectorAll("a").forEach(
        function (link) {

            link.classList.toggle(
                "active",
                link.getAttribute("href") === currentPage
            );

        }
    );


    /*  INITIAL NAVIGATION POSITION  */

    updateNavigationPosition();
}


/*  INITIALIZE SHARED COMPONENTS Runs once when the DOM is ready.  */

if (document.readyState === "loading") {

    document.addEventListener(
        "DOMContentLoaded",
        loadComponents,
        { once: true }
    );

} else {

    loadComponents();

}

//footer


async function loadComponents() {

    const components = [
        ["navbar-container", "components/navbar.html"],
        ["sidebar-container", "components/sidebar.html"],
        ["footer-container", "components/footer.html"]
    ];

    try {

        await Promise.all(
            components.map(async ([id, path]) => {

                const container =
                    document.getElementById(id);

                // Skip components not used on this page
                if (!container) return;

                const response = await fetch(path);

                if (!response.ok) {
                    throw new Error(
                        `Failed to load ${path}`
                    );
                }

                container.innerHTML =
                    await response.text();

            })
        );

        if (document.body.classList.contains("before-login")) {

            initializeBeforeLoginNavigation();

        } else {

        if (typeof initializeNavigation === "function") {
            initializeNavigation();
        }

        }

        if (typeof setActiveNavigation === "function") {
            setActiveNavigation();
        }

    } catch (error) {

        console.error(
            "Component loading error:",
            error
        );

    }
}
