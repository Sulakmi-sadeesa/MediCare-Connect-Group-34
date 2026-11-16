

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










const channelData = {

    appointmentNumber: "APP-2026-0821-14",

    queueNumber: 7,

    yourNumber: 14,

    completedAppointments: 8,

    estimatedMinutesPerPatient: 6,

    readyReports: 18,

    processingReports: 22

};









function updateAppointmentStatus() {

    const patientsAhead = Math.max(

        0,

        channelData.yourNumber - channelData.queueNumber

    );


    const estimatedTime =

        patientsAhead * channelData.estimatedMinutesPerPatient;


    document.getElementById("queueNumber").textContent =

        String(channelData.queueNumber).padStart(2, "0");


    document.getElementById("yourNumber").textContent =

        String(channelData.yourNumber).padStart(2, "0");


    document.getElementById("patientsAhead").textContent =

        String(patientsAhead).padStart(2, "0");


    document.getElementById("estimatedTime").textContent =

        "~ " + estimatedTime + " mins";


    document.getElementById("completedAppointments").textContent =

        String(channelData.completedAppointments).padStart(2, "0");

}









function updateLaboratoryStatus() {

    document.getElementById("readyReports").textContent =

        channelData.readyReports;


    document.getElementById("processingReports").textContent =

        channelData.processingReports;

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
