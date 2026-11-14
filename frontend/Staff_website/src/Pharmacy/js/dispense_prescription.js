
document.addEventListener("DOMContentLoaded", function () {

    // Elements
    const menuToggle = document.getElementById("menuToggle");
    const sidebar = document.getElementById("sidebar");
    const sidebarOverlay = document.getElementById("sidebarOverlay");

    const currentDate = document.getElementById("currentDate");
    const globalSearch = document.getElementById("globalSearch");

    const medicineRows = document.querySelectorAll(".medicine-row");
    const verificationChecks = document.querySelectorAll(".verification-check");

    const confirmBtn = document.getElementById("confirmBtn");
    const blockingMessage = document.getElementById("blockingMessage");
    const confirmationHint = document.getElementById("confirmationHint");

    const saveDraftBtn = document.getElementById("saveDraftBtn");
    const holdBtn = document.getElementById("holdBtn");
    const cancelBtn = document.getElementById("cancelBtn");

    const stockMessage = document.getElementById("stockMessage");

    let prescriptionIssued = false;

    // Current date
    function updateDate() {

        const today = new Date();

        const formattedDate = today.toLocaleDateString("en-GB", {
            weekday: "short",
            day: "2-digit",
            month: "short",
            year: "numeric"
        });

        currentDate.textContent = formattedDate + " • Asia/Colombo";
    }

    updateDate();

    // Mobile sidebar
    function openSidebar() {

        sidebar.classList.add("open");
        sidebarOverlay.classList.add("show");

        menuToggle.setAttribute("aria-expanded", "true");
        menuToggle.setAttribute("aria-label", "Close navigation");

        menuToggle.innerHTML = '<i class="fa-solid fa-xmark"></i>';

        document.body.style.overflow = "hidden";
    }

    function closeSidebar() {

        sidebar.classList.remove("open");
        sidebarOverlay.classList.remove("show");

        menuToggle.setAttribute("aria-expanded", "false");
        menuToggle.setAttribute("aria-label", "Open navigation");

        menuToggle.innerHTML = '<i class="fa-solid fa-bars"></i>';

        document.body.style.overflow = "";
    }

    menuToggle.addEventListener("click", function () {

        if (sidebar.classList.contains("open")) {
            closeSidebar();
        } else {
            openSidebar();
        }

    });

    sidebarOverlay.addEventListener("click", closeSidebar);

    document.querySelectorAll(".sidebar .nav-link").forEach(function (link) {

        link.addEventListener("click", function () {

            if (window.innerWidth <= 950) {
                closeSidebar();
            }

        });

    });

    document.addEventListener("keydown", function (event) {

        if (event.key === "Escape") {
            closeSidebar();
        }

    });

    window.addEventListener("resize", function () {

        if (window.innerWidth > 950) {
            closeSidebar();
        }

    });

    // Medicine batch selection
    function updateBatch(row) {

        const batchSelect = row.querySelector(".batch-select");
        const availableStock = row.querySelector(".available-stock");
        const expiryText = row.querySelector(".expiry-text");
        const quantityInput = row.querySelector(".issue-quantity");

        const selectedOption = batchSelect.selectedOptions[0];

        const stock = Number(selectedOption.dataset.stock);
        const expiry = selectedOption.dataset.expiry;

        availableStock.textContent = stock + " tablets";
        expiryText.textContent = expiry;

        quantityInput.max = stock;

        if (Number(quantityInput.value) > stock) {
            quantityInput.value = stock;
        }

        updateSummary();
    }

    medicineRows.forEach(function (row) {

        const batchSelect = row.querySelector(".batch-select");
        const quantityInput = row.querySelector(".issue-quantity");

        batchSelect.addEventListener("change", function () {
            updateBatch(row);
        });

        quantityInput.addEventListener("input", function () {
            updateSummary();
        });

    });

    // Calculate issue summary
    function updateSummary() {

        let totalUnits = 0;
        let medicineLines = 0;

        let amlodipineBalance = 0;
        let atorvastatinBalance = 0;

        let hasInvalidQuantity = false;

        medicineRows.forEach(function (row) {

            const quantityInput = row.querySelector(".issue-quantity");
            const batchSelect = row.querySelector(".batch-select");

            const selectedOption = batchSelect.selectedOptions[0];

            const issueQuantity = Number(quantityInput.value);
            const availableStock = Number(selectedOption.dataset.stock);
            const prescribedQuantity = Number(row.dataset.prescribed);

            const medicineName = row.dataset.name;

            const isValid =
                quantityInput.value.trim() !== "" &&
                Number.isInteger(issueQuantity) &&
                issueQuantity > 0 &&
                issueQuantity <= availableStock &&
                issueQuantity <= prescribedQuantity;

            if (!isValid) {

                hasInvalidQuantity = true;
                quantityInput.setCustomValidity(
                    "Enter a valid quantity within the prescribed and available amount."
                );

            } else {

                quantityInput.setCustomValidity("");
                medicineLines++;
                totalUnits += issueQuantity;

            }

            const remainingStock = availableStock -
                (isValid ? issueQuantity : 0);

            if (medicineName === "Amlodipine 5 mg") {
                amlodipineBalance = remainingStock;
            }

            if (medicineName === "Atorvastatin 10 mg") {
                atorvastatinBalance = remainingStock;
            }

        });

        document.getElementById("medicineLines").textContent = medicineLines;

        document.getElementById("totalUnits").textContent = totalUnits;

        document.getElementById("amlodipineBalance").textContent =
            amlodipineBalance;

        document.getElementById("atorvastatinBalance").textContent =
            atorvastatinBalance;

        // Reorder warning
        const warnings = [];

        if (amlodipineBalance < 20) {
            warnings.push("Amlodipine remains below reorder level.");
        }

        if (atorvastatinBalance < 50) {
            warnings.push("Atorvastatin is below reorder level.");
        }

        if (warnings.length > 0) {
            document.getElementById("summaryWarning").textContent =
                warnings.join(" ");
        } else {
            document.getElementById("summaryWarning").textContent =
                "Stock levels are within reorder limits.";
        }

        if (hasInvalidQuantity) {
            stockMessage.classList.add("error");
            stockMessage.innerHTML =
                '<i class="fa-solid fa-circle-exclamation"></i>' +
                'Invalid issue quantity. Check prescribed and available stock.';
        } else {
            stockMessage.classList.remove("error");
            stockMessage.innerHTML =
                '<i class="fa-solid fa-circle-check"></i>' +
                'No substitutions selected • No expired or quarantined batches available for issue';
        }

        validateVerification();
    }

    // Final verification
    function validateVerification() {

        const allChecked = Array.from(verificationChecks).every(function (checkbox) {
            return checkbox.checked;
        });

        const quantitiesValid = Array.from(medicineRows).every(function (row) {

            const quantityInput = row.querySelector(".issue-quantity");
            const selectedOption = row.querySelector(".batch-select").selectedOptions[0];

            const quantity = Number(quantityInput.value);
            const available = Number(selectedOption.dataset.stock);
            const prescribed = Number(row.dataset.prescribed);

            return (
                quantityInput.value.trim() !== "" &&
                Number.isInteger(quantity) &&
                quantity > 0 &&
                quantity <= available &&
                quantity <= prescribed
            );

        });

        const isReady = allChecked && quantitiesValid && !prescriptionIssued;

        confirmBtn.disabled = !isReady;

        if (prescriptionIssued) {

            blockingMessage.textContent = "Prescription has already been issued.";

        } else if (!quantitiesValid) {

            blockingMessage.textContent =
                "Correct medicine quantities before issuing.";

        } else if (!allChecked) {

            blockingMessage.textContent =
                "Issue blocked until all verification checks are complete.";

        } else {

            blockingMessage.textContent =
                "All verification checks completed. Ready to issue.";

        }

    }

    verificationChecks.forEach(function (checkbox) {

        checkbox.addEventListener("change", validateVerification);

    });

    // Save draft
    saveDraftBtn.addEventListener("click", function () {

        if (prescriptionIssued) {
            alert("This prescription has already been issued.");
            return;
        }

        const draftData = {

            prescriptionId: "RX-2026-00186",

            patient: "Sahan Fernando",

            note: document.getElementById("dispensingNote").value,

            verifications: Array.from(verificationChecks).map(function (checkbox) {
                return checkbox.checked;
            }),

            medicines: Array.from(medicineRows).map(function (row) {

                return {
                    name: row.dataset.name,

                    batch: row.querySelector(".batch-select").value,

                    quantity: row.querySelector(".issue-quantity").value
                };

            })

        };

        try {

            localStorage.setItem(
                "pharmacyPrescriptionDraft",
                JSON.stringify(draftData)
            );

            alert("Prescription draft saved successfully.");

        } catch (error) {

            alert("Unable to save draft in this browser.");

        }

    });

    // Restore saved draft
    function restoreDraft() {

        try {

            const savedDraft = localStorage.getItem(
                "pharmacyPrescriptionDraft"
            );

            if (!savedDraft) return;

            const draft = JSON.parse(savedDraft);

            if (draft.prescriptionId !== "RX-2026-00186") return;

            document.getElementById("dispensingNote").value =
                draft.note || "";

            medicineRows.forEach(function (row, index) {

                const savedMedicine = draft.medicines[index];

                if (!savedMedicine) return;

                const batchSelect = row.querySelector(".batch-select");

                const batchExists = Array.from(batchSelect.options).some(
                    option => option.value === savedMedicine.batch
                );

                if (batchExists) {
                    batchSelect.value = savedMedicine.batch;
                    updateBatch(row);
                }

                row.querySelector(".issue-quantity").value =
                    savedMedicine.quantity;

            });

            verificationChecks.forEach(function (checkbox, index) {

                checkbox.checked = Boolean(draft.verifications[index]);

            });

            updateSummary();

        } catch (error) {

            console.error("Unable to restore prescription draft:", error);

        }

    }

    restoreDraft();

    // Confirm and issue
    confirmBtn.addEventListener("click", function () {

        validateVerification();

        if (confirmBtn.disabled) {
            return;
        }

        const confirmed = confirm(
            "Are you sure you want to confirm and issue these medicines?\n\n" +
            "Patient: Sahan Fernando\n" +
            "Prescription: RX-2026-00186\n\n" +
            "Please verify all medicine quantities before continuing."
        );

        if (!confirmed) return;

        // Frontend demonstration only
        medicineRows.forEach(function (row) {

            const quantityInput = row.querySelector(".issue-quantity");
            const batchSelect = row.querySelector(".batch-select");

            const selectedOption = batchSelect.selectedOptions[0];

            const issuedQuantity = Number(quantityInput.value);
            const currentStock = Number(selectedOption.dataset.stock);

            selectedOption.dataset.stock =
                currentStock - issuedQuantity;

        });

        prescriptionIssued = true;

        updateSummary();

        confirmBtn.disabled = true;

        confirmBtn.innerHTML =
            '<i class="fa-solid fa-check"></i> Medicines issued';

        confirmationHint.textContent =
            "Demo issue completed. Stock changes are shown in this page only.";

        blockingMessage.textContent =
            "Prescription dispensing completed successfully.";

        localStorage.removeItem("pharmacyPrescriptionDraft");

        alert(
            "Prescription issued successfully!\n\n" +
            "Patient: Sahan Fernando\n" +
            "Prescription: RX-2026-00186\n\n" +
            "Frontend demonstration completed."
        );

    });

    // Place on hold
    holdBtn.addEventListener("click", function () {

        if (prescriptionIssued) {
            alert("This prescription has already been issued.");
            return;
        }

        const confirmed = confirm(
            "Do you want to place this prescription on hold?"
        );

        if (confirmed) {

            alert(
                "Prescription RX-2026-00186 placed on hold.\n\n" +
                "No stock has been deducted."
            );

        }

    });

    // Cancel prescription
    cancelBtn.addEventListener("click", function () {

        const confirmed = confirm(
            "Are you sure you want to cancel this dispensing process?"
        );

        if (confirmed) {
            window.location.href = "pharmacy_dashboard.html";
        }

    });

    // Global search
    globalSearch.addEventListener("input", function () {

        const searchValue = globalSearch.value.trim().toLowerCase();

        medicineRows.forEach(function (row) {

            const rowText = row.textContent.toLowerCase();

            row.style.display =
                rowText.includes(searchValue) ? "" : "none";

        });

    });

    // Notification
    document.getElementById("notificationBtn").addEventListener("click", function () {

        alert(
            "Pharmacy Notifications\n\n" +
            "• 3 medicines are below reorder level.\n" +
            "• 2 medicine batches expire within 30 days.\n" +
            "• 8 prescriptions are waiting for dispensing."
        );

    });

    // Profile
    document.getElementById("profileBtn").addEventListener("click", function () {

        alert(
            "Pharmacist Profile\n\n" +
            "Name: Nirmala Perera\n" +
            "Role: Pharmacist\n" +
            "Location: Wadduwa"
        );

    });

    // IT Support
    document.getElementById("supportLink").addEventListener("click", function (event) {

        event.preventDefault();

        alert(
            "IT Support\n\n" +
            "Please contact your system administrator for assistance."
        );

    });

    // Initial summary
    updateSummary();

});