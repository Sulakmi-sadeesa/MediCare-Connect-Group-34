
/* =====================================
   SIDEBAR OPEN / CLOSE
===================================== */

const menuBtn = document.getElementById("menuBtn");
const sidebar = document.getElementById("sidebar");
const sidebarOverlay = document.getElementById("sidebarOverlay");

function toggleSidebar() {
    sidebar.classList.toggle("open");
    sidebarOverlay.classList.toggle("show");
}

menuBtn.addEventListener("click", toggleSidebar);

sidebarOverlay.addEventListener("click", toggleSidebar);


/* =====================================
   USER DROPDOWN
===================================== */

const userMenuBtn = document.getElementById("userMenuBtn");
const userDropdown = document.getElementById("userDropdown");

userMenuBtn.addEventListener("click", function(event) {
    event.stopPropagation();
    userDropdown.classList.toggle("show");
});

document.addEventListener("click", function(event) {
    if (!userDropdown.contains(event.target)) {
        userDropdown.classList.remove("show");
    }
});


/* =====================================
   PAGE NAVIGATION
===================================== */

function openPage(page) {
    window.location.href = page;
}


/* =====================================
   APPOINTMENT CHART DATA
===================================== */

const chartData = {
    week: {
        days: ["Wed", "Thu", "Fri", "Sat", "Sun", "Mon", "Tue"],
        values: [58, 66, 72, 92, 40, 72, 84],
        summary: "484 appointments this week • 92% attendance • +8.4% vs previous week"
    },

    lastWeek: {
        days: ["Wed", "Thu", "Fri", "Sat", "Sun", "Mon", "Tue"],
        values: [48, 59, 65, 80, 36, 75, 83],
        summary: "446 appointments last week • Historical sample data"
    }
};


/* =====================================
   RENDER BAR CHART
===================================== */

function renderChart(period = "week") {

    const chart = document.getElementById("appointmentChart");
    const summary = document.getElementById("chartSummary");

    const data = chartData[period];

    chart.innerHTML = "";

    const maxValue = 110;

    data.values.forEach((value, index) => {

        const column = document.createElement("div");
        column.className = "chart-column";

        const number = document.createElement("span");
        number.className = "bar-value";
        number.textContent = value;

        const bar = document.createElement("div");
        bar.className = "bar";

        if (index === data.values.length - 1) {
            bar.classList.add("highlight");
        }

        bar.style.height = (value / maxValue * 100) + "%";

        const label = document.createElement("span");
        label.className = "bar-label";
        label.textContent = data.days[index];

        column.appendChild(number);
        column.appendChild(bar);
        column.appendChild(label);

        chart.appendChild(column);
    });

    summary.textContent = data.summary;
}

document.getElementById("chartPeriod")
    .addEventListener("change", function() {
        renderChart(this.value);
    });


/* =====================================
   APPOINTMENT DETAILS
===================================== */

function viewAppointment(patientId) {

    // Demo: Show selected patient ID.
    // Replace with actual appointment details page
    // when the backend is connected.

    alert("Selected patient: " + patientId);

}


/* =====================================
   SEARCH
===================================== */

const globalSearch = document.getElementById("globalSearch");

globalSearch.addEventListener("keydown", function(event) {

    if (event.key === "Enter") {

        const query = this.value.trim();

        if (!query) return;

        // Demo search
        alert("Searching for: " + query);
    }
});


/* =====================================
   KEYBOARD SHORTCUT
===================================== */

document.addEventListener("keydown", function(event) {

    if ((event.ctrlKey || event.metaKey) &&
        event.key.toLowerCase() === "k") {

        event.preventDefault();

        if (globalSearch.offsetParent !== null) {
            globalSearch.focus();
        }
    }

    if (event.key === "Escape") {

        sidebar.classList.remove("open");
        sidebarOverlay.classList.remove("show");
        userDropdown.classList.remove("show");
    }
});


/* =====================================
   INITIAL LOAD
===================================== */

renderChart("week");
