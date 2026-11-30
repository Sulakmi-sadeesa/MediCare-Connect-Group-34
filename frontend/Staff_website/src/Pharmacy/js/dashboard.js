
document.addEventListener("DOMContentLoaded", function () {

    const menuToggle = document.getElementById("menuToggle");
    const sidebar = document.getElementById("sidebar");
    const sidebarOverlay = document.getElementById("sidebarOverlay");

    const globalSearch = document.getElementById("globalSearch");
    const prescriptionTable = document.getElementById("prescriptionTable");
    const noResults = document.getElementById("noResults");

    const notificationBtn = document.getElementById("notificationBtn");
    const profileBtn = document.getElementById("profileBtn");
    const supportLink = document.getElementById("supportLink");

    // Current date
    const currentDate = document.getElementById("currentDate");

    function updateDate() {

        const today = new Date();

        const formattedDate = today.toLocaleDateString("en-GB", {
            weekday: "short",
            day: "2-digit",
            month: "short",
            year: "numeric"
        });

        currentDate.textContent = formattedDate + " • Asia/Colombo";
    }

    updateDate();

    // Mobile sidebar
    function openSidebar() {

        sidebar.classList.add("open");
        sidebarOverlay.classList.add("show");

        menuToggle.setAttribute("aria-expanded", "true");
        menuToggle.setAttribute("aria-label", "Close navigation");

        menuToggle.innerHTML = '<i class="fa-solid fa-xmark"></i>';

        document.body.style.overflow = "hidden";
    }

    function closeSidebar() {

        sidebar.classList.remove("open");
        sidebarOverlay.classList.remove("show");

        menuToggle.setAttribute("aria-expanded", "false");
        menuToggle.setAttribute("aria-label", "Open navigation");

        menuToggle.innerHTML = '<i class="fa-solid fa-bars"></i>';

        document.body.style.overflow = "";
    }

    if (menuToggle) {

        menuToggle.addEventListener("click", function () {

            if (sidebar.classList.contains("open")) {
                closeSidebar();
            } else {
                openSidebar();
            }

        });
    }

    if (sidebarOverlay) {
        sidebarOverlay.addEventListener("click", closeSidebar);
    }

    // Close sidebar when clicking a navigation link
    document.querySelectorAll(".sidebar .nav-link").forEach(function (link) {

        link.addEventListener("click", function () {

            if (window.innerWidth <= 950) {
                closeSidebar();
            }

        });

    });

    // Close sidebar with Escape key
    document.addEventListener("keydown", function (event) {

        if (event.key === "Escape") {
            closeSidebar();
        }

    });

    // Reset sidebar when returning to desktop
    window.addEventListener("resize", function () {

        if (window.innerWidth > 950) {
            closeSidebar();
        }

    });

    // Prescription table search
    if (globalSearch && prescriptionTable) {

        const tableRows = prescriptionTable.querySelectorAll("tbody tr");

        globalSearch.addEventListener("input", function () {

            const searchValue = globalSearch.value.trim().toLowerCase();

            let visibleCount = 0;

            tableRows.forEach(function (row) {

                const rowText = row.textContent.toLowerCase();

                const matches = rowText.includes(searchValue);

                row.style.display = matches ? "" : "none";

                if (matches) {
                    visibleCount++;
                }

            });

            noResults.style.display =
                visibleCount === 0 ? "block" : "none";

        });

        // Enter key
        globalSearch.addEventListener("keydown", function (event) {

            if (event.key === "Enter") {

                const firstVisibleRow = Array.from(tableRows).find(function (row) {
                    return row.style.display !== "none";
                });

                if (firstVisibleRow) {

                    firstVisibleRow.scrollIntoView({
                        behavior: "smooth",
                        block: "center"
                    });

                }

            }

        });

    }

    // Notification button
    if (notificationBtn) {

        notificationBtn.addEventListener("click", function () {

            alert(
                "Pharmacy Notifications\n\n" +
                "• 3 medicines are below reorder level.\n" +
                "• 2 medicine batches expire within 30 days.\n" +
                "• 8 prescriptions are waiting for dispensing."
            );

        });

    }

    // Profile menu
    if (profileBtn) {

        profileBtn.addEventListener("click", function () {

            alert(
                "Pharmacist Profile\n\n" +
                "Name: Staff member\n" +
                "Role: Pharmacist\n" +
                "Location: Wadduwa"
            );

        });

    }

    // IT Support
    if (supportLink) {

        supportLink.addEventListener("click", function (event) {

            event.preventDefault();

            alert(
                "IT Support\n\n" +
                "Please contact your system administrator for assistance."
            );

        });

    }

    // Dashboard dispensing progress
    const progressFill = document.getElementById("progressFill");

    if (progressFill) {

        const completed = 0;
        const total = 0;

        const percentage = total > 0 ? (completed / total) * 100 : 0;

        progressFill.style.width = percentage + "%";

    }

});
