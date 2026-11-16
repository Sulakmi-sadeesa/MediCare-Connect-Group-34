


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




contactClinic.addEventListener("click", openContactModal);




modalClose.addEventListener("click", closeContactModal);

modalDone.addEventListener("click", closeContactModal);




contactModal.addEventListener("click", function (event) {

    if (event.target === contactModal) {

        closeContactModal();

    }

});




document.addEventListener("keydown", function (event) {

    if (event.key === "Escape") {

        closeSidebar();

        closeContactModal();

    }

});






closeSidebar();



closeContactModal();
