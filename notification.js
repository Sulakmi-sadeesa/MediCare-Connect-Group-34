
document.addEventListener("DOMContentLoaded", () => {

    const notifications = document.querySelectorAll(".notification-item");
    const sidebarCount = document.getElementById("sidebarCount");
    const bellDot = document.getElementById("bellDot");
    const markAllBtn = document.getElementById("markAllBtn");

    const menuBtn = document.getElementById("menuBtn");
    const topNav = document.getElementById("topNav");

    // Demo-only persistence for this browser.
    // Real notifications should be loaded from the backend.
    const storageKey = "mediHouseReadNotifications";

    let readIds = [];

    try {
        readIds = JSON.parse(localStorage.getItem(storageKey)) || [];
        if (!Array.isArray(readIds)) readIds = [];
    } catch {
        readIds = [];
    }

    // Restore read status after refreshing the page
    notifications.forEach(notification => {
        const id = notification.dataset.id;

        if (readIds.includes(id)) {
            markNotificationRead(notification, false);
        }

        // Click individual notification to mark it as read
        notification.addEventListener("click", () => {
            markNotificationRead(notification, true);
            updateUnreadCount();
        });
    });

    function markNotificationRead(notification, save) {

        if (!notification.classList.contains("unread")) {
            return;
        }

        notification.classList.remove("unread");

        const dot = notification.querySelector(".unread-dot");

        if (dot) {
            dot.remove();
        }

        if (save) {
            const id = notification.dataset.id;

            if (!readIds.includes(id)) {
                readIds.push(id);
            }

            localStorage.setItem(
                storageKey,
                JSON.stringify(readIds)
            );
        }
    }

    // Update badge and bell
    function updateUnreadCount() {

        const count = document.querySelectorAll(
            ".notification-item.unread"
        ).length;

        sidebarCount.textContent = count;

        sidebarCount.style.display =
            count > 0 ? "flex" : "none";

        bellDot.style.display =
            count > 0 ? "block" : "none";

        markAllBtn.disabled = count === 0;
    }

    // Mark every notification as read
    markAllBtn.addEventListener("click", () => {

        notifications.forEach(notification => {
            markNotificationRead(notification, true);
        });

        updateUnreadCount();
    });

    // Mobile navigation
    menuBtn.addEventListener("click", () => {
        topNav.classList.toggle("open");
    });

    // Initial badge update
    updateUnreadCount();

});
