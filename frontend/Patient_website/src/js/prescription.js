
/*  SIDEBAR ELEMENTS */

const sidebar = document.getElementById("sidebar");

const overlay = document.getElementById("sidebarOverlay");

const logoToggle = document.getElementById("logoToggle");

const sidebarClose = document.getElementById("sidebarClose");


/* OPEN SIDEBAR */

function openSidebar() {

    sidebar.classList.add("open");

    document.body.classList.add("sidebar-open");

    logoToggle.setAttribute("aria-expanded", "true");

    if (window.innerWidth <= 1000) {
        overlay.classList.add("show");
    }

}


/* CLOSE SIDEBAR */

function closeSidebar() {

    sidebar.classList.remove("open");

    document.body.classList.remove("sidebar-open");

    overlay.classList.remove("show");

    logoToggle.setAttribute("aria-expanded", "false");

}


/*  TOGGLE SIDEBAR */

function toggleSidebar() {

    if (sidebar.classList.contains("open")) {

        closeSidebar();

    } else {

        openSidebar();

    }

}


/*  SIDEBAR EVENTS */

// Click logo to open or close sidebar

logoToggle.addEventListener("click", toggleSidebar);


// Click X button to close sidebar

sidebarClose.addEventListener("click", closeSidebar);


// Click outside sidebar on mobile

overlay.addEventListener("click", closeSidebar);


/*  WINDOW RESIZE */

window.addEventListener("resize", function () {

    if (window.innerWidth > 1000) {

        overlay.classList.remove("show");

    } else if (sidebar.classList.contains("open")) {

        overlay.classList.add("show");

    }

});


/*  CONTACT CLINIC MODAL */

const contactClinic = document.getElementById("contactClinic");

const contactModal = document.getElementById("contactModal");

const modalClose = document.getElementById("modalClose");

const modalDone = document.getElementById("modalDone");


function openContactModal() {

    contactModal.hidden = false;

}


function closeContactModal() {

    contactModal.hidden = true;

}


// Contact clinic button

contactClinic.addEventListener("click", openContactModal);


// Close buttons

modalClose.addEventListener("click", closeContactModal);

modalDone.addEventListener("click", closeContactModal);


// Close by clicking outside modal

contactModal.addEventListener("click", function (event) {

    if (event.target === contactModal) {

        closeContactModal();

    }

});


/* KEYBOARD SUPPORT */

document.addEventListener("keydown", function (event) {

    if (event.key === "Escape") {

        closeSidebar();

        closeContactModal();

    }

});


/* INITIAL PAGE LOAD */

// Sidebar must be hidden when page loads.

closeSidebar();

// Contact modal must also be hidden.

closeContactModal();
