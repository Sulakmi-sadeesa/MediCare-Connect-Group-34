

/* =====================================
   USER DROPDOWN
===================================== */
document.addEventListener("adminComponentsReady", () => {
    const userMenuBtn = document.getElementById("userMenuBtn");
    const userDropdown = document.getElementById("userDropdown");

    if (!userMenuBtn || !userDropdown) return;

    userMenuBtn.addEventListener("click", event => {
        event.stopPropagation();
        userDropdown.classList.toggle("show");
    });

    document.addEventListener("click", event => {
        if (
            !userMenuBtn.contains(event.target) &&
            !userDropdown.contains(event.target)
        ) {
            userDropdown.classList.remove("show");
        }
    });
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
        days: [],
        values: [],
        summary: "No appointment data available."
    },

    lastWeek: {
        days: [],
        values: [],
        summary: "No appointment data available."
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

    if (!data || !data.values.length) {
        chart.textContent = "No appointment data available.";
        summary.textContent = data?.summary || "No appointment data available.";
        return;
    }

    const maxValue = Math.max(...data.values, 1);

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
   KEYBOARD SHORTCUT
===================================== */
document.addEventListener("keydown", event => {
    if (
        (event.ctrlKey || event.metaKey) &&
        event.key.toLowerCase() === "k"
    ) {
        const globalSearch = document.getElementById("globalSearch");

        if (
            globalSearch &&
            globalSearch.getClientRects().length > 0
        ) {
            event.preventDefault();
            globalSearch.focus();
        }
    }
});

/* =====================================
   INITIAL LOAD
===================================== */

renderChart("week");

document.addEventListener("adminComponentsReady", () => {
    const globalSearch = document.getElementById("globalSearch");

    if (!globalSearch) return;

    globalSearch.addEventListener("keydown", event => {
        if (event.key !== "Enter") return;

        const query = globalSearch.value.trim();

        if (query) {
            alert("Searching for: " + query);
        }
    });
});
