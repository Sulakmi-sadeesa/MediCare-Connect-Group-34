const patients = [];

const patientsPerPage = 10;

let patientCurrentPage = 1;

function formatDate(value) {

    if (!value) return "—";

    const date = new Date(value);

    if (Number.isNaN(date.getTime())) {
        return "—";
    }

    return date.toLocaleDateString("en-GB", {

        day: "2-digit",

        month: "short",

        year: "numeric"
    });
}

function getFilteredPatients() {

    const search = document
        .getElementById("patientSearch")
        .value
        .trim()
        .toLowerCase();

    const status = document
        .getElementById("statusFilter")
        .value;

    const visit = document
        .getElementById("visitFilter")
        .value;

    return patients.filter(patient => {

        const searchable = [

            patient.id,

            patient.name,

            patient.email,

            patient.phone,

            patient.nationalId

        ].join(" ").toLowerCase();

        const searchMatch =
            searchable.includes(search);

        const statusMatch =
            status === "all" ||
            patient.status === status;

        let visitMatch = true;

        if (visit !== "all") {

            if (!patient.lastVisit) {

                visitMatch = false;

            } else {

                const difference = Math.floor(

                    (Date.now() -
                        new Date(patient.lastVisit).getTime())

                    / 86400000
                );

                if (visit === "week") {

                    visitMatch =
                        difference >= 0 &&
                        difference <= 7;

                } else if (visit === "month") {

                    visitMatch =
                        difference >= 0 &&
                        difference <= 30;
                }
            }
        }

        return searchMatch &&
               statusMatch &&
               visitMatch;
    });
}

function renderPatients() {

    const filtered = getFilteredPatients();

    const tbody =
        document.getElementById("patientTableBody");

    const totalPages = Math.max(

        1,

        Math.ceil(filtered.length / patientsPerPage)
    );

    if (patientCurrentPage > totalPages) {

        patientCurrentPage = totalPages;
    }

    const start =
        (patientCurrentPage - 1) * patientsPerPage;

    const pagePatients = filtered.slice(

        start,

        start + patientsPerPage
    );

    tbody.innerHTML = "";

    if (pagePatients.length === 0) {

        const row = document.createElement("tr");

        const cell = document.createElement("td");

        cell.colSpan = 6;

        cell.textContent = "No patients found.";

        cell.style.textAlign = "center";

        cell.style.padding = "25px";

        row.appendChild(cell);

        tbody.appendChild(row);
    }

    pagePatients.forEach(patient => {

        const row = document.createElement("tr");

        const values = [

            patient.name,

            patient.phone,

            formatDate(patient.lastVisit),

            formatDate(patient.registered)
        ];

        values.forEach((value, index) => {

            const cell = document.createElement("td");

            cell.textContent = value || "—";

            if (index === 0 || index === 1) {

                const small =
                    document.createElement("small");

                small.textContent = index === 0

                    ? patient.id

                    : patient.email;

                cell.appendChild(small);
            }

            row.appendChild(cell);
        });

        const statusCell =
            document.createElement("td");

        const statusSpan =
            document.createElement("span");

        statusSpan.className =
            patient.status === "Active"

                ? "status-active"

                : "status-inactive";

        statusSpan.textContent =
            "● " + patient.status;

        statusCell.appendChild(statusSpan);

        row.appendChild(statusCell);

        const actionCell =
            document.createElement("td");

        const button =
            document.createElement("button");

        button.className = "table-link";

        button.textContent = "View details";

        button.type = "button";

        button.addEventListener("click", () => {

            viewPatient(patient.id);
        });

        actionCell.appendChild(button);

        row.appendChild(actionCell);

        tbody.appendChild(row);
    });

    const first =
        filtered.length === 0 ? 0 : start + 1;

    const last = Math.min(

        start + patientsPerPage,

        filtered.length
    );

    document.getElementById("tableInfo").textContent =

        `Showing ${first}–${last} of ${filtered.length} patients`;

    renderPagination(totalPages);
}

function renderPagination(totalPages) {

    const container =
        document.getElementById("pagination");

    container.innerHTML = "";

    function addButton(
        label,
        page,
        disabled = false,
        active = false
    ) {

        const button =
            document.createElement("button");

        button.type = "button";

        button.textContent = label;

        button.disabled = disabled;

        if (active) {

            button.classList.add("active");
        }

        button.addEventListener("click", () => {

            patientCurrentPage = page;

            renderPatients();
        });

        container.appendChild(button);
    }

    addButton(

        "‹",

        patientCurrentPage - 1,

        patientCurrentPage === 1
    );

    for (let page = 1; page <= totalPages; page++) {

        addButton(

            String(page),

            page,

            false,

            page === patientCurrentPage
        );
    }

    addButton(

        "›",

        patientCurrentPage + 1,

        patientCurrentPage === totalPages
    );
}

const patientModal =
    document.getElementById("patientModal");

function viewPatient(patientId) {

    const patient = patients.find(
        p => p.id === patientId
    );

    if (!patient) return;

    const content =
        document.getElementById("modalContent");

    content.innerHTML = "";

    const details = [

        ["Patient ID", patient.id],

        ["Full Name", patient.name],

        ["Phone", patient.phone],

        ["Email", patient.email],

        ["NIC", patient.nationalId || "—"],

        ["Address", patient.address || "—"],

        ["Date of Birth", formatDate(patient.dateOfBirth)],

        ["Gender", patient.gender || "—"],

        ["Last Visit", formatDate(patient.lastVisit)],

        ["Registered", formatDate(patient.registered)],

        ["Status", patient.status]
    ];

    details.forEach(([label, value]) => {

        const row =
            document.createElement("div");

        row.className = "detail-row";

        const labelSpan =
            document.createElement("span");

        labelSpan.textContent = label;

        const valueStrong =
            document.createElement("strong");

        valueStrong.textContent = value || "—";

        row.appendChild(labelSpan);

        row.appendChild(valueStrong);

        content.appendChild(row);
    });

    patientModal.classList.add("show");
}

function closePatientModal() {

    patientModal.classList.remove("show");
}

document.getElementById("closeModal")

    .addEventListener("click", closePatientModal);

document.getElementById("doneModal")

    .addEventListener("click", closePatientModal);

patientModal.addEventListener("click", event => {

    if (event.target === patientModal) {

        closePatientModal();
    }
});

document.getElementById("exportBtn")

    .addEventListener("click", () => {

        const filtered = getFilteredPatients();

        const headers = [

            "Patient ID",

            "Name",

            "Phone",

            "Email",

            "Last Visit",

            "Registered",

            "Status"
        ];

        const rows = filtered.map(patient => [

            patient.id,

            patient.name,

            patient.phone,

            patient.email,

            patient.lastVisit,

            patient.registered,

            patient.status
        ]);

        function csvCell(value) {

            let text = String(value ?? "");

            if (/^[\s]*[=+\-@\t\r]/.test(text)) {

                text = "'" + text;
            }

            return '"' +
                text.replace(/"/g, '""') +
                '"';
        }

        const csv = [headers, ...rows]

            .map(row => row.map(csvCell).join(","))

            .join("\r\n");

        const blob = new Blob(

            ["\uFEFF" + csv],

            { type: "text/csv;charset=utf-8;" }
        );

        const url = URL.createObjectURL(blob);

        const link = document.createElement("a");

        link.href = url;

        link.download = "patients.csv";

        document.body.appendChild(link);

        link.click();

        link.remove();

        setTimeout(() => {

            URL.revokeObjectURL(url);

        }, 1000);
    });

[
    "patientSearch",

    "statusFilter",

    "visitFilter"

].forEach(id => {

    const element = document.getElementById(id);

    const eventName = id === "patientSearch"

        ? "input"

        : "change";

    element.addEventListener(eventName, () => {

        patientCurrentPage = 1;

        renderPatients();
    });
});

function openPage(page) {

    window.location.href = page;
}

function setupNavbarEvents() {

    const globalSearch =
        document.getElementById("globalSearch");

    if (globalSearch &&
        !globalSearch.dataset.patientReady) {

        globalSearch.dataset.patientReady = "true";

        globalSearch.addEventListener("input", () => {

            document.getElementById("patientSearch").value =
                globalSearch.value;

            patientCurrentPage = 1;

            renderPatients();
        });
    }
}

document.addEventListener(

    "adminComponentsReady",

    setupNavbarEvents
);

setupNavbarEvents();

document.addEventListener("keydown", event => {

    if (event.key === "Escape") {

        closePatientModal();
    }
});

async function loadPatients() {

    try {

        const data = await window.AdminAPI.request(

            "/api/admin/patients"
        );

        if (!Array.isArray(data)) {

            throw new Error("Invalid patient data received.");
        }

        patients.splice(

            0,

            patients.length,

            ...data.map(patient => ({

                ...patient,

                id: patient.patientId,

                name: patient.name || "",

                email: patient.email || "",

                phone: patient.phone || "",

                nationalId: patient.nationalId || ""
            }))
        );

        renderPatients();

        const cards =
            document.querySelectorAll(
                ".stats-grid .stat-card"
            );

        const parts = new Intl.DateTimeFormat(
            "en-GB",
            {
                timeZone: "Asia/Colombo",
                year: "numeric",
                month: "2-digit",
                day: "2-digit"
            }
        ).formatToParts(new Date());

        const getPart = type =>
            parts.find(p => p.type === type).value;

        const today =
            `${getPart("year")}-${getPart("month")}-${getPart("day")}`;

        const counts = [

            patients.length,

            patients.filter(patient =>

                patient.lastVisit &&

                patient.lastVisit.slice(0, 7) ===
                    today.slice(0, 7)

            ).length,

            patients.filter(patient =>

                patient.registered === today

            ).length,

            "—"
        ];

        cards.forEach((card, index) => {

            const heading = card.querySelector("h2");

            if (heading) {

                heading.textContent =
                    counts[index] ?? "—";
            }
        });

    } catch (error) {

        document.getElementById("tableInfo").textContent =

            error.message ||
            "Unable to load patient records.";

        const tbody =
            document.getElementById("patientTableBody");

        tbody.innerHTML = "";

        const row = document.createElement("tr");

        const cell = document.createElement("td");

        cell.colSpan = 6;

        cell.textContent =
            "Unable to load patients. Please check your connection.";

        row.appendChild(cell);

        tbody.appendChild(row);
    }
}

loadPatients();