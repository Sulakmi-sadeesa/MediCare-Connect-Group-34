
// SAVE DRAFT

function saveDraft() {

    const notes = document.querySelectorAll("textarea");

    const draft = {
        technicalNotes: notes[0].value,
        clinicalFindings: notes[1].value,
        savedAt: new Date().toLocaleString()
    };

    localStorage.setItem(
        "examinationDraft",
        JSON.stringify(draft)
    );

    alert("Draft saved successfully!");
}


// SEND FOR CLINICAL REVIEW

function sendForReview() {

    const checkboxes = document.querySelectorAll(
        '.preparation input[type="checkbox"]'
    );

    const allChecked = Array.from(checkboxes).every(
        checkbox => checkbox.checked
    );

    if (!allChecked) {

        alert(
            "Please complete all preparation and consent checks before proceeding."
        );

        return;
    }

    const confirmation = confirm(
        "Are you sure you want to send this examination for clinical review?"
    );

    if (confirmation) {

        alert(
            "Examination submitted for clinical review successfully!"
        );

    }

}


// VIEW REFERRAL

function viewReferral() {

    alert(
        "Referral details: Abdominal ultrasound requested by Dr. N. Silva."
    );

}


// BACK TO WORKLIST

function goToWorklist() {

    window.location.href = "worklist.html";

}


// STUDY FILE UPLOAD

const studyFiles = document.getElementById("studyFiles");

studyFiles.addEventListener("change", function () {

    const message = document.getElementById("fileMessage");

    if (this.files.length > 0) {

        message.textContent =
            this.files.length + " file(s) selected successfully.";

    } else {

        message.textContent = "No files selected.";

    }

});


// LOAD SAVED DRAFT

window.addEventListener("DOMContentLoaded", function () {

    const savedDraft = localStorage.getItem(
        "examinationDraft"
    );

    if (savedDraft) {

        const draft = JSON.parse(savedDraft);

        const notes = document.querySelectorAll("textarea");

        notes[0].value = draft.technicalNotes;

        notes[1].value = draft.clinicalFindings;

    }

});