
document.addEventListener("DOMContentLoaded", function () {

    const toast = document.getElementById("toast");

    // NOTIFICATION MESSAGE

    function showToast(message) {

        toast.textContent = message;
        toast.classList.add("show");

        setTimeout(function () {
            toast.classList.remove("show");
        }, 3000);

    }


    // SAFETY CHECKBOXES

    const safetyCheckboxes = document.querySelectorAll(".safety-checkbox");

    const readinessMessage = document.getElementById("readinessMessage");

    function checkReadiness() {

        const allChecked = Array.from(safetyCheckboxes)
            .every(checkbox => checkbox.checked);

        if (allChecked) {

            readinessMessage.textContent =
                "Patient readiness verified • Study attached • Ready for reporting handoff";

            readinessMessage.style.color = "#00966e";

        } else {

            readinessMessage.textContent =
                "Please complete all pre-examination safety checks.";

            readinessMessage.style.color = "#dc3545";

        }

        return allChecked;

    }

    safetyCheckboxes.forEach(checkbox => {
        checkbox.addEventListener("change", checkReadiness);
    });


    // FILE UPLOAD

    const studyFiles = document.getElementById("studyFiles");

    studyFiles.addEventListener("change", function () {

        const files = Array.from(this.files);

        if (files.length === 0) return;

        const totalSize = files.reduce(
            (total, file) => total + file.size, 0
        );

        const sizeMB = (totalSize / (1024 * 1024)).toFixed(1);

        document.getElementById("fileName").textContent =
            files.map(file => file.name).join(", ");

        document.getElementById("fileInfo").textContent =
            `Selected • ${sizeMB} MB • ${files.length} file(s)`;

        showToast("Study files selected successfully.");

    });


    // SAVE DRAFT

    function saveDraft() {

        const draftData = {

            patient: "Ruwan Jayawardena",

            patientID: "MH-PT-0011",

            orderID: "XR-2026-00241",

            projection: document.getElementById("projection").value,

            equipment: document.getElementById("equipment").value,

            acquisitionTime: document.getElementById("acquisitionTime").value,

            performedBy: document.getElementById("performedBy").value,

            technicalNotes: document.getElementById("technicalNotes").value,

            clinicalFindings: document.getElementById("clinicalFindings").value,

            reportingClinician: document.getElementById("reportingClinician").value,

            safetyChecks: Array.from(safetyCheckboxes).map(
                checkbox => checkbox.checked
            ),

            savedAt: new Date().toISOString()

        };

        try {

            localStorage.setItem(
                "xrayExaminationDraft",
                JSON.stringify(draftData)
            );

            showToast("Draft saved successfully!");

        } catch (error) {

            showToast("Unable to save draft.");

        }

    }


    document.getElementById("saveDraftBtn")
        .addEventListener("click", saveDraft);

    document.getElementById("topSaveBtn")
        .addEventListener("click", saveDraft);


    // LOAD SAVED DRAFT

    function loadDraft() {

        const savedDraft = localStorage.getItem("xrayExaminationDraft");

        if (!savedDraft) return;

        try {

            const data = JSON.parse(savedDraft);

            document.getElementById("projection").value =
                data.projection || "";

            document.getElementById("equipment").value =
                data.equipment || "";

            document.getElementById("acquisitionTime").value =
                data.acquisitionTime || "";

            document.getElementById("performedBy").value =
                data.performedBy || "";

            document.getElementById("technicalNotes").value =
                data.technicalNotes || "";

            document.getElementById("clinicalFindings").value =
                data.clinicalFindings || "";

            document.getElementById("reportingClinician").value =
                data.reportingClinician || "Dr. N. Silva";

            if (Array.isArray(data.safetyChecks)) {

                safetyCheckboxes.forEach((checkbox, index) => {
                    checkbox.checked = data.safetyChecks[index] ?? false;
                });

            }

            checkReadiness();

        } catch (error) {

            console.error("Draft loading error:", error);

        }

    }

    loadDraft();


    // SEND FOR CLINICAL REVIEW

    document.getElementById("sendReviewBtn")
        .addEventListener("click", function () {

            if (!checkReadiness()) {

                showToast("Complete all safety checks first.");

                return;

            }

            const confirmation = confirm(
                "Are you sure you want to send this study for clinical review?"
            );

            if (!confirmation) return;

            const reviewData = {

                patient: "Ruwan Jayawardena",

                orderID: "XR-2026-00241",

                reportingClinician:
                    document.getElementById("reportingClinician").value,

                status: "Pending clinical review",

                submittedAt: new Date().toISOString()

            };

            localStorage.setItem(
                "xrayClinicalReview",
                JSON.stringify(reviewData)
            );

            showToast("Study submitted for clinical review.");

        });


    // VIEW REFERRAL

    document.getElementById("referralBtn")
        .addEventListener("click", function () {

            alert(
                "Clinical Referral\n\n" +
                "Patient: Ruwan Jayawardena\n" +
                "Patient ID: MH-PT-0011\n" +
                "Examination: Chest X-ray PA\n" +
                "Requested by: Dr. Ayesha Fernando\n" +
                "Clinical indication: Persistent cough"
            );

        });


    // BACK TO WORKLIST

    document.getElementById("backWorklistBtn")
        .addEventListener("click", function () {

            window.location.href = "worklist.html";

        });


    // GLOBAL SEARCH

    document.getElementById("globalSearch")
        .addEventListener("keydown", function (event) {

            if (event.key === "Enter") {

                const searchValue = this.value.trim();

                if (searchValue) {
                    showToast("Searching: " + searchValue);
                }

            }

        });


    // SIGN OUT

    document.getElementById("signOut")
        .addEventListener("click", function (event) {

            event.preventDefault();

            if (confirm("Are you sure you want to sign out?")) {

                showToast("Please connect your authentication logout.");

            }

        });


    // INITIAL CHECK

    checkReadiness();

});
