
document.addEventListener("DOMContentLoaded", function () {

    

    const body = document.body;

    const sidebar = document.getElementById("sidebar");
    const openSidebarBtn = document.getElementById("openSidebar");
    const closeSidebarBtn = document.getElementById("closeSidebar");
    const sidebarOverlay = document.getElementById("sidebarOverlay");

    function toggleSidebar(open) {
        body.classList.toggle("sidebar-open", open);

        openSidebarBtn.setAttribute(
            "aria-expanded",
            String(open)
        );

        sidebar.inert = !open;
    }

    
    toggleSidebar(false);

    
    openSidebarBtn.addEventListener("click", function () {
        const isOpen = body.classList.contains("sidebar-open");
        toggleSidebar(!isOpen);
    });

    
    closeSidebarBtn.addEventListener("click", function () {
        toggleSidebar(false);
        openSidebarBtn.focus();
    });

    
    sidebarOverlay.addEventListener("click", function () {
        toggleSidebar(false);
    });


    

    const mobileMenuBtn = document.getElementById("mobileMenuBtn");
    const navLinks = document.getElementById("navLinks");

    function closeMobileMenu() {
        navLinks.classList.remove("show");
        mobileMenuBtn.setAttribute("aria-expanded", "false");

        const icon = mobileMenuBtn.querySelector("i");
        icon.classList.remove("fa-xmark");
        icon.classList.add("fa-bars");
    }

    mobileMenuBtn.addEventListener("click", function () {
        const isOpen = navLinks.classList.toggle("show");

        mobileMenuBtn.setAttribute("aria-expanded", String(isOpen));

        const icon = mobileMenuBtn.querySelector("i");
        icon.classList.toggle("fa-bars", !isOpen);
        icon.classList.toggle("fa-xmark", isOpen);
    });

    navLinks.querySelectorAll("a").forEach(function (link) {
        link.addEventListener("click", closeMobileMenu);
    });

    
    document.addEventListener("keydown", function (event) {
        if (event.key === "Escape") {
            toggleSidebar(false);
            closeMobileMenu();
        }
    });


    

    const sidebarItems = document.querySelectorAll(".sidebar-item");

    const currentPage =
        window.location.pathname.split("/").pop() || "dashboard.html";

    sidebarItems.forEach(function (item) {
        const itemPage = item.getAttribute("href").split("#")[0];
        const isActive = itemPage === currentPage;

        item.classList.toggle("active", isActive);

        if (isActive) {
            item.setAttribute("aria-current", "page");
        } else {
            item.removeAttribute("aria-current");
        }
    });

    const chatForm = document.getElementById("chatForm");

    chatForm?.addEventListener("submit", function (event) {
        event.preventDefault();
    });



    

    const toast = document.getElementById("toast");

    let toastTimeout;

    function showToast(message) {
        clearTimeout(toastTimeout);

        toast.textContent = message;
        toast.classList.add("show");

        toastTimeout = setTimeout(function () {
            toast.classList.remove("show");
        }, 3500);
    }


    

    const logoutBtn = document.getElementById("logoutBtn");

    logoutBtn.addEventListener("click", function () {

        const confirmLogout = confirm(
            "Are you sure you want to log out?"
        );

        if (confirmLogout) {
            
            
            window.location.href = "log_in.html";
        }

    });

});
