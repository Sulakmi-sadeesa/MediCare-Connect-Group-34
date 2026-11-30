

const sidebar =
    document.getElementById("sidebar");

const sidebarOverlay =
    document.getElementById("sidebarOverlay");

const logoToggle =
    document.getElementById("logoToggle");

const sidebarClose =
    document.getElementById("sidebarClose");









function openSidebar() {

    sidebar.classList.add("open");

    document.body.classList.add("sidebar-open");

    logoToggle.setAttribute("aria-expanded", "true");

    if (window.innerWidth <= 1000) {

        sidebarOverlay.classList.add("show");

    }

}









function closeSidebar() {

    sidebar.classList.remove("open");

    document.body.classList.remove("sidebar-open");

    sidebarOverlay.classList.remove("show");

    logoToggle.setAttribute("aria-expanded", "false");

}









function toggleSidebar() {

    if (sidebar.classList.contains("open")) {

        closeSidebar();

    } else {

        openSidebar();

    }

}









logoToggle.addEventListener("click", function () {

    toggleSidebar();

});









sidebarClose.addEventListener("click", function () {

    closeSidebar();

});









sidebarOverlay.addEventListener("click", function () {

    closeSidebar();

});









document.addEventListener("keydown", function (event) {

    if (event.key === "Escape") {

        closeSidebar();

    }

});









window.addEventListener("resize", function () {

    if (window.innerWidth > 1000) {

        sidebarOverlay.classList.remove("show");

    } else if (sidebar.classList.contains("open")) {

        sidebarOverlay.classList.add("show");

    }

});









const toast =
    document.getElementById("toast");

let toastTimer;


function showToast(message) {

    toast.textContent = message;

    toast.classList.add("show");

    clearTimeout(toastTimer);

    toastTimer = setTimeout(function () {

        toast.classList.remove("show");

    }, 3000);

}










function updateAppointmentStatus() {
    ["queueNumber", "yourNumber", "patientsAhead", "estimatedTime", "completedAppointments"].forEach(function (id) {
        const element = document.getElementById(id);
        if (element) element.textContent = "\u2014";
    });
}

function updateLaboratoryStatus() {
    ["readyReports", "processingReports"].forEach(function (id) {
        const element = document.getElementById(id);
        if (element) element.textContent = "\u2014";
    });
}










const supportBtn =
    document.getElementById("supportBtn");


supportBtn.addEventListener("click", function () {


    window.location.href = "index.html#contact";

});










document.addEventListener("DOMContentLoaded", function () {



    closeSidebar();



    updateAppointmentStatus();



    updateLaboratoryStatus();

});
