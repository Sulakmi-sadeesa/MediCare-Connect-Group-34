const PATIENT_PRESCRIPTION_API =
    window.MEDICARE_API_BASE_URL || "http://localhost:8080";

document.addEventListener("DOMContentLoaded", () => {
    const token =
        sessionStorage.getItem("medicare_token") ||
        localStorage.getItem("medicare_token");
    const prescriptionList = document.getElementById("prescriptionList");
    const message = document.getElementById("prescriptionMessage");
    const tableBody = document.getElementById("prescriptionMedicines");
    let prescriptions = [];

    function clearSession() {
        ["medicare_token", "medicare_user"].forEach(key => {
            sessionStorage.removeItem(key);
            localStorage.removeItem(key);
        });
    }

    async function loadPrescriptions() {
        if (!token) {
            window.location.replace("login.html");
            return;
        }

        message.textContent = "Loading your prescriptions...";
        try {
            const response = await fetch(
                `${PATIENT_PRESCRIPTION_API}/api/prescriptions/me`,
                {
                    headers: {
                        Authorization: `Bearer ${token}`,
                        Accept: "application/json"
                    },
                    cache: "no-store"
                }
            );
            if (response.status === 401) {
                clearSession();
                window.location.replace("login.html");
                return;
            }
            if (!response.ok) {
                throw new Error(`Unable to load prescriptions (HTTP ${response.status}).`);
            }
            prescriptions = await response.json();
            renderOptions();
        } catch (error) {
            console.error("Prescription history request failed:", error);
            message.textContent = error.message || "Unable to load prescriptions.";
            prescriptionList.replaceChildren();
            const empty = document.createElement("p");
            empty.className = "prescription-list-state error";
            empty.textContent = "Unable to load your prescriptions. Please try again.";
            prescriptionList.append(empty);
        }
    }

    function formatDate(value) {
        const date = new Date(value);
        return Number.isNaN(date.getTime())
            ? "Date unavailable"
            : date.toLocaleDateString(undefined, {
                year: "numeric",
                month: "long",
                day: "numeric"
            });
    }

    function renderOptions() {
        prescriptionList.replaceChildren();
        if (!prescriptions.length) {
            const empty = document.createElement("p");
            empty.className = "prescription-list-state";
            empty.textContent = "No prescriptions are associated with your account.";
            prescriptionList.append(empty);
            message.textContent = "No prescriptions found.";
            renderPrescription(null);
            return;
        }

        prescriptions.forEach(prescription => {
            const item = document.createElement("button");
            item.type = "button";
            item.className = "prescription-list-item";
            item.dataset.prescriptionId = String(prescription.id);
            item.setAttribute("aria-pressed", "false");

            const icon = document.createElement("span");
            icon.className = "prescription-list-icon";
            icon.innerHTML = '<i class="fa-solid fa-prescription-bottle-medical" aria-hidden="true"></i>';

            const content = document.createElement("span");
            content.className = "prescription-list-content";
            const title = document.createElement("strong");
            title.className = "prescription-list-title";
            title.textContent = prescription.doctorName || "Doctor prescription";
            const details = document.createElement("span");
            details.className = "prescription-list-details";
            details.textContent = `Prescription #${prescription.id} | ${formatDate(prescription.createdAt)}`;
            const medicineCount = (prescription.medicines || []).length;
            const medicines = document.createElement("span");
            medicines.className = "prescription-list-medicines";
            medicines.textContent = `${medicineCount} medicine${medicineCount === 1 ? "" : "s"}`;
            content.append(title, details, medicines);

            const status = document.createElement("span");
            status.className = "prescription-list-status";
            status.textContent = "ISSUED";

            const arrow = document.createElement("span");
            arrow.className = "prescription-list-arrow";
            arrow.innerHTML = '<i class="fa-solid fa-chevron-right" aria-hidden="true"></i>';

            item.append(icon, content, status, arrow);
            item.addEventListener("click", () => renderPrescription(prescription));
            prescriptionList.append(item);
        });

        message.textContent =
            `${prescriptions.length} prescription${prescriptions.length === 1 ? "" : "s"} found.`;

        const requestedId =
            new URLSearchParams(window.location.search).get("prescriptionId");
        const selected = prescriptions.find(item =>
            String(item.id) === requestedId
        ) || prescriptions[0];
        renderPrescription(selected);
    }

    function renderPrescription(prescription) {
        const summary = document.querySelectorAll(".summary-details .detail-box strong");
        prescriptionList.querySelectorAll("[data-prescription-id]").forEach(item => {
            const isSelected = item.dataset.prescriptionId === String(prescription?.id);
            item.classList.toggle("selected", isSelected);
            item.setAttribute("aria-pressed", String(isSelected));
        });
        if (!prescription) {
            summary.forEach(item => item.textContent = "—");
            tableBody.replaceChildren();
            const row = tableBody.insertRow();
            const cell = row.insertCell();
            cell.colSpan = 5;
            cell.textContent = "No prescription details are available.";
            cell.style.textAlign = "center";
            cell.style.padding = "32px";
            document.getElementById("prescriptionBadge").lastChild.textContent =
                " No prescription";
            return;
        }

        summary[0].textContent = `#${prescription.id}`;
        summary[1].textContent = prescription.doctorName || "Unavailable";
        summary[2].textContent = formatDate(prescription.createdAt);
        document.querySelector(".summary-description p").textContent =
            prescription.instructions ||
            "No additional instructions were recorded for this prescription.";
        document.getElementById("prescriptionBadge").lastChild.textContent =
            " Doctor-issued";

        tableBody.replaceChildren();
        (prescription.medicines || []).forEach(medicine => {
            const row = tableBody.insertRow();
            [
                medicine.medicineName,
                medicine.dosage,
                medicine.frequency,
                `${medicine.durationDays} days`,
                [medicine.notes, prescription.instructions]
                    .filter(Boolean)
                    .join(" · ") || "No additional instructions"
            ].forEach(value => {
                const cell = row.insertCell();
                cell.textContent = value || "Unavailable";
            });
        });
        if (!prescription.medicines?.length) {
            const row = tableBody.insertRow();
            const cell = row.insertCell();
            cell.colSpan = 5;
            cell.textContent = "No medicine items were recorded.";
            cell.style.textAlign = "center";
            cell.style.padding = "32px";
        }
    }

    const contactClinic = document.getElementById("contactClinic");
    const contactModal = document.getElementById("contactModal");
    const closeModal = () => {
        if (contactModal) contactModal.hidden = true;
    };
    contactClinic?.addEventListener("click", () => {
        if (contactModal) contactModal.hidden = false;
    });
    document.getElementById("modalClose")?.addEventListener("click", closeModal);
    document.getElementById("modalDone")?.addEventListener("click", closeModal);
    contactModal?.addEventListener("click", event => {
        if (event.target === contactModal) closeModal();
    });
    document.addEventListener("keydown", event => {
        if (event.key === "Escape") closeModal();
    });

    loadPrescriptions();
});
