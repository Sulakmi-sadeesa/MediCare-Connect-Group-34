
document.addEventListener("DOMContentLoaded", function () {

    const rows = Array.from(
        document.querySelectorAll("#worklistBody tr")
    );

    const searchInput = document.getElementById("patientSearch");
    const priorityFilter = document.getElementById("priorityFilter");
    const filterTabs = document.querySelectorAll(".filter-tab");

    const selectedTitle = document.getElementById("selectedTitle");
    const selectedDetails = document.getElementById("selectedDetails");

    const resultCount = document.getElementById("resultCount");

    let currentStatus = "All";
    let selectedRow = rows[0];

    // SELECT PATIENT ROW

    function selectPatient(row) {

        if (!row) return;

        rows.forEach(item => {
            item.classList.remove("selected-row");
        });

        row.classList.add("selected-row");
        selectedRow = row;

        const cells = row.querySelectorAll("td");

        const patientName = cells[1].querySelector("strong").textContent;
        const patientID = cells[1].querySelectorAll("strong")[1].textContent;
        const orderID = cells[0].innerText.split("\n")[1];
        const examination = cells[2].innerText.replace("\n", " ");

        selectedTitle.textContent = "Selected: " + orderID;

        selectedDetails.innerHTML = `
            ${patientName} • ${examination}<br>
            Patient ID: ${patientID}<br>
            Identity and applicable safety screening verified.
        `;
    }

    // ROW CLICK

    rows.forEach(row => {

        row.addEventListener("click", function (event) {

            if (event.target.closest(".action-link")) {
                event.preventDefault();
            }

            selectPatient(row);

        });

    });


    // FILTER WORKLIST

    function filterWorklist() {

        const searchValue = searchInput.value.toLowerCase().trim();
        const priorityValue = priorityFilter.value;

        let visibleCount = 0;

        rows.forEach(row => {

            const rowText = row.innerText.toLowerCase();
            const status = row.dataset.status;
            const priority = row.dataset.priority;

            const matchesSearch = rowText.includes(searchValue);

            const matchesPriority =
                priorityValue === "all" ||
                priority === priorityValue;

            const matchesStatus =
                currentStatus === "All" ||
                status === currentStatus;

            const visible =
                matchesSearch &&
                matchesPriority &&
                matchesStatus;

            row.style.display = visible ? "" : "none";

            if (visible) {
                visibleCount++;
            }

        });

        resultCount.textContent =
            `Showing ${visibleCount} of ${visibleCount} examinations`;

    }


    // SEARCH

    searchInput.addEventListener("input", filterWorklist);

    // PRIORITY FILTER

    priorityFilter.addEventListener("change", filterWorklist);


    // STATUS TABS

    filterTabs.forEach(tab => {

        tab.addEventListener("click", function () {

            filterTabs.forEach(item => {
                item.classList.remove("active");
            });

            this.classList.add("active");

            currentStatus = this.dataset.filter;

            filterWorklist();

        });

    });


    // RESET BUTTON

    document.getElementById("resetBtn").addEventListener("click", function () {

        searchInput.value = "";
        priorityFilter.value = "all";

        currentStatus = "All";

        filterTabs.forEach(tab => {
            tab.classList.remove("active");
        });

        filterTabs[0].classList.add("active");

        filterWorklist();

    });


    // REFRESH BUTTON

    document.getElementById("refreshBtn").addEventListener("click", function () {

        filterWorklist();

        this.textContent = "Refreshed ✓";

        setTimeout(() => {
            this.textContent = "Refresh worklist";
        }, 1500);

    });


    // ACTION BUTTONS

    document.querySelectorAll(".action-link").forEach(button => {

        button.addEventListener("click", function (event) {

            event.stopPropagation();

            const row = this.closest("tr");

            selectPatient(row);

            const action = this.textContent.trim();

            if (action.includes("Resume")) {
                alert("Resume examination: " +
                    row.querySelectorAll("td")[1].innerText);
            }

            else if (action.includes("Review")) {
                alert("Review patient safety screening.");
            }

            else if (action.includes("Open")) {
                alert("Opening patient examination details.");
            }

            else {
                alert("Viewing patient request details.");
            }

        });

    });


    // RESUME EXAMINATION

    document.getElementById("resumeBtn").addEventListener("click", function () {

        if (selectedRow) {
            alert("Resume examination: " +
                selectedRow.querySelectorAll("td")[1].innerText);
        }

    });


    // VIEW REFERRAL

    document.getElementById("referralBtn").addEventListener("click", function () {

        if (selectedRow) {
            alert("Referral details for: " +
                selectedRow.querySelectorAll("td")[1].innerText);
        }

    });


    // PAGINATION DEMO

    const pageButtons = document.querySelectorAll(".page-number");

    pageButtons.forEach(button => {

        button.addEventListener("click", function () {

            pageButtons.forEach(item => {
                item.classList.remove("active");
            });

            this.classList.add("active");

            alert("Page " + this.textContent + " selected.");

        });

    });


    document.getElementById("prevBtn").addEventListener("click", function () {
        alert("Previous page selected.");
    });

    document.getElementById("nextBtn").addEventListener("click", function () {
        alert("Next page selected.");
    });


    // GLOBAL SEARCH

    document.getElementById("globalSearch").addEventListener("input", function () {

        searchInput.value = this.value;

        filterWorklist();

    });


    // INITIAL SELECTION

    if (rows.length > 0) {
        selectPatient(rows[0]);
    }

});
