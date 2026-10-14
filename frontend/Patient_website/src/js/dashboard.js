
document.addEventListener("DOMContentLoaded", function () {

    /* SIDEBAR OPEN / CLOSE */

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

    // Sidebar is closed when the page loads.
    toggleSidebar(false);

    // Click MEDICARE CONNECT logo to open/close.
    openSidebarBtn.addEventListener("click", function () {
        const isOpen = body.classList.contains("sidebar-open");
        toggleSidebar(!isOpen);
    });

    // Click X to close.
    closeSidebarBtn.addEventListener("click", function () {
        toggleSidebar(false);
        openSidebarBtn.focus();
    });

    // Click outside sidebar to close on mobile.
    sidebarOverlay.addEventListener("click", function () {
        toggleSidebar(false);
    });


    /* MOBILE TOP NAVIGATION */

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

    // Escape closes sidebar and mobile menu.
    document.addEventListener("keydown", function (event) {
        if (event.key === "Escape") {
            toggleSidebar(false);
            closeMobileMenu();
        }
    });


    /* ACTIVE SIDEBAR MENU */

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


    /* CHANNEL STATUS - DEMO */

    const channelData = {
        yourChannel: 14,
        nowChannelling: 7
    };

    function updateChannelStatus() {
        const yourNumber = channelData.yourChannel;
        const currentNumber = channelData.nowChannelling;

        const yourChannel = document.getElementById("yourChannel");
        const nowChannel = document.getElementById("nowChannel");
        const progress = document.getElementById("channelProgress");
        const caption = document.getElementById("channelCaption");

        yourChannel.textContent = String(yourNumber).padStart(2, "0");
        nowChannel.textContent = String(currentNumber).padStart(2, "0");

        const percentage = Math.min(
            100,
            Math.max(0, (currentNumber / yourNumber) * 100)
        );

        progress.style.width = percentage + "%";

        const patientsAhead = Math.max(yourNumber - currentNumber, 0);

        if (currentNumber >= yourNumber) {
            caption.textContent =
                "Your channel number has been reached. Please check with reception.";
        } else {
            caption.textContent =
                "Demo channel status (approx. " +
                patientsAhead +
                " patients ahead)";
        }
    }

    updateChannelStatus();


    /* MEDI AI CHAT - DEMO */

    const chatForm = document.getElementById("chatForm");
    const chatInput = document.getElementById("chatInput");
    const chatMessages = document.getElementById("chatMessages");

    function addMessage(message, sender) {
        const messageElement = document.createElement("div");

        messageElement.className =
            "chat-message " + sender + "-message";

        const paragraph = document.createElement("p");
        paragraph.textContent = message;

        messageElement.appendChild(paragraph);
        chatMessages.appendChild(messageElement);

        // Automatically scroll to the newest message.
        chatMessages.scrollTop = chatMessages.scrollHeight;
    }

    function getDemoResponse(question) {
        const text = question.toLowerCase();

        if (text.includes("appointment")) {
            return (
                "Your sample appointment is with Dr. Ayesha Fernando " +
                "on 24 August 2026 at 4:00 PM. Please confirm the " +
                "details on your appointments page."
            );
        }

        if (
            text.includes("medicine") ||
            text.includes("medication")
        ) {
            return (
                "Your sample medicine reminder is for Vitamin D. " +
                "Please follow your doctor's actual prescription."
            );
        }

        if (
            text.includes("report") ||
            text.includes("test")
        ) {
            return (
                "You can view your sample reports in the " +
                "Medical Reports section."
            );
        }

        if (text.includes("channel")) {
            return (
                "The sample channel number is 14, and the " +
                "current number is 07. Check the Channel Status page."
            );
        }

        return (
            "Hello! This is a demo of Medi AI Chat. " +
            "Connect your AI backend to receive real responses."
        );
    }

    function sendMessage(question) {
        const message = question.trim();

        if (message === "") return;

        addMessage(message, "user");

        chatInput.value = "";

        const response = getDemoResponse(message);

        addMessage(response, "bot");
    }

    chatForm.addEventListener("submit", function (event) {
        event.preventDefault();
        sendMessage(chatInput.value);
    });

    // Suggested question buttons.
    document.querySelectorAll(".chat-suggestions button")
        .forEach(function (button) {
            button.addEventListener("click", function () {
                sendMessage(button.dataset.question);
            });
        });


    /* TOAST NOTIFICATION */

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


    /* REPORT DOWNLOAD BUTTONS */

    document.querySelectorAll(".download-report")
        .forEach(function (button) {

            button.addEventListener("click", function () {
                const reportName = button.dataset.report;

                showToast(
                    reportName +
                    " is sample data. Connect an actual file " +
                    "to enable downloading."
                );
            });

        });


    /* VIEW REMINDERS */

    const viewReminders = document.getElementById("viewReminders");

    viewReminders.addEventListener("click", function () {
        showToast(
            "Connect your reminders page to view all reminders."
        );
    });


    /* LOG OUT */

    const logoutBtn = document.getElementById("logoutBtn");

    logoutBtn.addEventListener("click", function () {

        const confirmLogout = confirm(
            "Are you sure you want to log out?"
        );

        if (confirmLogout) {
            // Front-end demo redirect only.
            // Real logout must invalidate the server session.
            window.location.href = "log_in.html";
        }

    });

});
