
document.addEventListener("DOMContentLoaded", async () => {
    const navbarContainer = document.getElementById("navbar-container");
    const sidebarContainer = document.getElementById("sidebar-container");
    const sidebarOverlay = document.getElementById("sidebarOverlay");

    if (!navbarContainer || !sidebarContainer || !sidebarOverlay) {
        console.error("Admin component containers are missing.");
        return;
    }

    try {
        const [navbarResponse, sidebarResponse] = await Promise.all([
            fetch("components/navbar.html"),
            fetch("components/sidebar.html")
        ]);

        if (!navbarResponse.ok || !sidebarResponse.ok) {
            throw new Error("Unable to load admin components.");
        }

        const [navbarHTML, sidebarHTML] = await Promise.all([
            navbarResponse.text(),
            sidebarResponse.text()
        ]);

        navbarContainer.innerHTML = navbarHTML;
        sidebarContainer.innerHTML = sidebarHTML;

        const sidebar = document.getElementById("sidebar");
        const menuToggle = document.getElementById("menuToggle");

        if (!sidebar || !menuToggle) {
            throw new Error("Sidebar or hamburger button is missing.");
        }

        function openSidebar() {
            sidebar.classList.add("open");
            sidebarOverlay.classList.add("show");
            document.body.classList.add("sidebar-open");

            menuToggle.setAttribute("aria-expanded", "true");
            menuToggle.setAttribute("aria-label", "Close sidebar");
        }

        function closeSidebar() {
            sidebar.classList.remove("open");
            sidebarOverlay.classList.remove("show");
            document.body.classList.remove("sidebar-open");

            menuToggle.setAttribute("aria-expanded", "false");
            menuToggle.setAttribute("aria-label", "Open sidebar");
        }

        function toggleSidebar() {
            if (sidebar.classList.contains("open")) {
                closeSidebar();
            } else {
                openSidebar();
            }
        }

        menuToggle.addEventListener("click", toggleSidebar);

        sidebarOverlay.addEventListener("click", closeSidebar);

        document.addEventListener("keydown", (event) => {
            if (event.key === "Escape") {
                closeSidebar();
            }
        });

        const desktopBreakpoint = window.matchMedia("(min-width: 1051px)");

        function handleScreenChange(event) {
            if (event.matches) {
                closeSidebar();
            }
        }

        desktopBreakpoint.addEventListener("change", handleScreenChange);

        const currentPage = window.location.pathname
            .split("/")
            .pop()
            .toLowerCase();

        const pageAliases = {
            "admin_dashboard.html": "dashboard.html",
            "admin-add_doctors.html": "doctors.html",
            "add_doctor.html": "doctors.html",
            "admin-add_staff.html": "staff.html",
            "add_staff.html": "staff.html",
            "reports_analytics.html": "analytics.html",
            "admin-ai_assistant.html": "ai_assistant.html"
        };

        const activePage = pageAliases[currentPage] || currentPage;

        const sidebarLinks = sidebar.querySelectorAll("a[href]");

        sidebarLinks.forEach((link) => {
            const linkPage = new URL(link.getAttribute("href"), window.location.href)
                .pathname
                .split("/")
                .pop()
                .toLowerCase();

            if (linkPage === activePage) {
                link.classList.add("active");
                link.setAttribute("aria-current", "page");
            } else {
                link.classList.remove("active");
                link.removeAttribute("aria-current");
            }

            link.addEventListener("click", () => {
                if (window.innerWidth <= 1050) {
                    closeSidebar();
                }
            });
        });

        const currentDate = document.getElementById("currentDate");

        if (currentDate) {
            currentDate.textContent = new Intl.DateTimeFormat("en-GB", {
                weekday: "short",
                day: "2-digit",
                month: "short",
                year: "numeric",
                timeZone: "Asia/Colombo"
            }).format(new Date()) + " • Asia/Colombo";
        }

        document.dispatchEvent(new CustomEvent("adminComponentsReady"));

    } catch (error) {
        console.error("Admin components error:", error);
    }
});
