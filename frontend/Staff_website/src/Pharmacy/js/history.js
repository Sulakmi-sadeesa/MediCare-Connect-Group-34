
document.addEventListener("DOMContentLoaded", function () {

    const searchInput = document.getElementById("searchInput");
    const statusFilter = document.getElementById("statusFilter");
    const dateFilter = document.getElementById("dateFilter");

    const recordsBody = document.getElementById("recordsBody");
    const rows = Array.from(recordsBody.querySelectorAll("tr"));

    const receiptTitle = document.getElementById("receiptTitle");
    const receiptPatient = document.getElementById("receiptPatient");
    const receiptMedicine = document.getElementById("receiptMedicine");
    const receiptTime = document.getElementById("receiptTime");

    const recordCount = document.getElementById("recordCount");

    let selectedRow = rows[0];

    // SELECT RECEIPT

    function selectReceipt(row) {

        if (!row) return;

        selectedRow = row;

        rows.forEach(item => item.classList.remove("selected"));

        row.classList.add("selected");

        const data = row.dataset;

        receiptTitle.textContent = "Receipt " + data.receipt;

        receiptPatient.textContent =
            data.patient + " • " +
            data.id + " • " +
            data.prescription;

        receiptMedicine.textContent =
            data.medicine + " • Batch " +
            data.batch + " • " +
            data.quantity;

        receiptTime.textContent =
            "Issued 08 Dec 2026, " +
            data.time +
            " by Nirmala Perera";
    }

    rows.forEach(row => {

        row.addEventListener("click", function () {
            selectReceipt(row);
        });

        const button = row.querySelector(".view-btn");

        button.addEventListener("click", function (event) {
            event.stopPropagation();
            selectReceipt(row);
        });

    });

    // SEARCH AND FILTER

    function filterRecords() {

        const searchValue = searchInput.value.toLowerCase().trim();
        const selectedStatus = statusFilter.value;

        let visibleCount = 0;

        rows.forEach(row => {

            const rowText = row.innerText.toLowerCase();

            const matchesSearch = rowText.includes(searchValue);

            const matchesStatus =
                selectedStatus === "all" ||
                row.dataset.status === selectedStatus;

            const show = matchesSearch && matchesStatus;

            row.style.display = show ? "" : "none";

            if (show) visibleCount++;

        });

        recordCount.textContent =
            "Showing " + visibleCount +
            " of " + visibleCount + " displayed records";
    }

    searchInput.addEventListener("input", filterRecords);
    statusFilter.addEventListener("change", filterRecords);

    dateFilter.addEventListener("change", function () {
        alert("Date filter selected: " + dateFilter.value);
    });

    // EXPORT CSV

    document.getElementById("exportBtn").addEventListener("click", function () {

        const headers = [
            "Receipt",
            "Patient",
            "Patient ID",
            "Prescription",
            "Medicine",
            "Batch",
            "Quantity",
            "Time",
            "Status"
        ];

        const csvRows = [headers.join(",")];

        rows.forEach(row => {

            const d = row.dataset;

            csvRows.push([
                d.receipt,
                d.patient,
                d.id,
                d.prescription,
                d.medicine,
                d.batch,
                d.quantity,
                d.time,
                d.status
            ].map(value => `"${value}"`).join(","));

        });

        const csvContent = csvRows.join("\n");

        const blob = new Blob(
            [csvContent],
            { type: "text/csv;charset=utf-8;" }
        );

        const url = URL.createObjectURL(blob);

        const link = document.createElement("a");

        link.href = url;
        link.download = "dispensing-history.csv";

        link.click();

        URL.revokeObjectURL(url);
    });

    // PRINT RECEIPT

    document.getElementById("printBtn").addEventListener("click", function () {

        if (!selectedRow) return;

        const d = selectedRow.dataset;

        const printWindow = window.open("", "_blank");

        printWindow.document.write(`
            <!DOCTYPE html>
            <html>
            <head>
                <title>Dispensing Receipt</title>
                <style>
                    body {
                        font-family: Arial, sans-serif;
                        padding: 35px;
                        color: #14213d;
                    }

                    h2 {
                        color: #2862ed;
                    }

                    .receipt {
                        border: 1px solid #ddd;
                        padding: 25px;
                        max-width: 500px;
                        margin: auto;
                    }

                    p {
                        line-height: 1.8;
                    }

                    hr {
                        border: 0;
                        border-top: 1px solid #ddd;
                    }
                </style>
            </head>
            <body>
                <div class="receipt">
                    <h2>MEDICARE CONNECT</h2>
                    <h3>Dispensing Receipt</h3>
                    <hr>
                    <p><strong>Receipt:</strong> ${d.receipt}</p>
                    <p><strong>Patient:</strong> ${d.patient}</p>
                    <p><strong>Patient ID:</strong> ${d.id}</p>
                    <p><strong>Prescription:</strong> ${d.prescription}</p>
                    <p><strong>Medicine:</strong> ${d.medicine}</p>
                    <p><strong>Batch:</strong> ${d.batch}</p>
                    <p><strong>Quantity:</strong> ${d.quantity}</p>
                    <p><strong>Time:</strong> ${d.time}</p>
                    <p><strong>Issued by:</strong> Nirmala Perera</p>
                    <hr>
                    <p>Batch and expiry verified.</p>
                    <p>Thank you.</p>
                </div>
                <script>
                    window.onload = function() {
                        window.print();
                    };
                <\/script>
            </body>
            </html>
        `);

        printWindow.document.close();
    });

    // PAGINATION DEMO

    const pageButtons = document.querySelectorAll(".page-number");

    pageButtons.forEach(button => {

        button.addEventListener("click", function () {

            pageButtons.forEach(btn =>
                btn.classList.remove("active")
            );

            button.classList.add("active");

        });

    });

    document.getElementById("prevBtn").addEventListener("click", function () {
        const active = document.querySelector(".page-number.active");
        const previous = active.previousElementSibling;

        if (previous && previous.classList.contains("page-number")) {
            previous.click();
        }
    });

    document.getElementById("nextBtn").addEventListener("click", function () {
        const active = document.querySelector(".page-number.active");
        const next = active.nextElementSibling;

        if (next && next.classList.contains("page-number")) {
            next.click();
        }
    });

    // INITIAL RECEIPT

    selectReceipt(rows[0]);

});
