/* =========================================
   MEDICARE CONNECT
   WALK-IN PATIENT MANAGEMENT
========================================= */


/* =========================================
   DEMO DATA
========================================= */

const existingPatients = [
    {
        id: "MH-PT-0001",
        name: "Sahan Fernando"
    },
    {
        id: "MH-PT-0002",
        name: "Dilini Perera"
    },
    {
        id: "MH-PT-0003",
        name: "Nuwan Silva"
    },
    {
        id: "MH-PT-0004",
        name: "Amali Jayasinghe"
    }
];


const services = {

    "General Medicine": {
        doctor: "Dr. Nimesha Perera",
        room: "Room 02",
        fee: 1500,
        capacity: 24,
        assigned: 20,
        tokenPrefix: "G",
        nextToken: 17,
        active: true
    },

    "Cardiology": {
        doctor: "Dr. Ayesha Fernando",
        room: "Room 04",
        fee: 2500,
        capacity: 18,
        assigned: 18,
        tokenPrefix: "C",
        nextToken: 19,
        active: true
    },

    "Laboratory": {
        doctor: "Laboratory Team",
        room: "Room 01",
        fee: 1000,
        capacity: 20,
        assigned: 12,
        tokenPrefix: "L",
        nextToken: 13,
        active: false
    },

    "Dental Care": {
        doctor: "Dr. Chamara Silva",
        room: "Room 03",
        fee: 2000,
        capacity: 15,
        assigned: 8,
        tokenPrefix: "D",
        nextToken: 9,
        active: true
    }

};


/* =========================================
   APPLICATION STATE
========================================= */

let patientType = "new";

let toastTimer = null;

let registeredWalkIns = [];

let demoPatientCounter = 2487;


/* =========================================
   ELEMENTS
========================================= */

const fullNameInput =
    document.getElementById("fullName");

const mobileInput =
    document.getElementById("mobilePhone");

const serviceSelect =
    document.getElementById("service");

const doctorSelect =
    document.getElementById("doctor");

const existingPatientSelect =
    document.getElementById("existingPatientSelect");


/* =========================================
   NOTIFICATION MESSAGE
========================================= */

function showToast(message) {

    const toast =
        document.getElementById("toast");

    toast.textContent = message;

    toast.classList.add("show");

    clearTimeout(toastTimer);

    toastTimer = setTimeout(() => {

        toast.classList.remove("show");

    }, 3500);

}


/* =========================================
   SWITCH PATIENT TYPE
========================================= */

function switchPatientType(type) {

    patientType = type;

    const newTab =
        document.getElementById("newPatientTab");

    const existingTab =
        document.getElementById("existingPatientTab");

    const registrationCard =
        document.getElementById("registrationCard");

    const existingPanel =
        document.getElementById("existingPatientPanel");

    const message =
        document.getElementById("patientTypeMessage");


    newTab.classList.remove("active");

    existingTab.classList.remove("active");


    if (type === "new") {

        newTab.classList.add("active");

        registrationCard.classList.remove("hidden");

        existingPanel.classList.add("hidden");

        message.textContent =
            "Illustrative draft; no exact existing match. Complete the identity record after the visit if required.";

    } else {

        existingTab.classList.add("active");

        registrationCard.classList.add("hidden");

        existingPanel.classList.remove("hidden");

        message.textContent =
            "Select an existing patient record before assigning a walk-in token.";

    }

    updatePatientPreview();

}


/* =========================================
   PATIENT PREVIEW
========================================= */

function updatePatientPreview() {

    const previewName =
        document.getElementById("previewPatient");

    const previewId =
        document.getElementById("previewPatientId");


    if (patientType === "new") {

        previewName.textContent =
            fullNameInput.value.trim() || "New patient";

        previewId.textContent =
            "New ID assigned after save: MH-PT-" +
            demoPatientCounter;

    } else {

        const selectedId =
            existingPatientSelect.value;

        const patient = existingPatients.find(
            item => item.id === selectedId
        );

        if (patient) {

            previewName.textContent =
                patient.name;

            previewId.textContent =
                "Existing patient ID: " + patient.id;

        } else {

            previewName.textContent =
                "Select existing patient";

            previewId.textContent =
                "No patient selected";

        }

    }

}


/* =========================================
   FORMAT CURRENCY
========================================= */

function formatCurrency(amount) {

    return "LKR " + amount.toLocaleString(
        "en-LK",
        {
            minimumFractionDigits: 2,
            maximumFractionDigits: 2
        }
    );

}


/* =========================================
   UPDATE SERVICE INFORMATION
========================================= */

function updateService() {

    const selectedService =
        serviceSelect.value;

    const service =
        services[selectedService];

    if (!service) {
        return;
    }


    // Update doctor dropdown

    doctorSelect.innerHTML = "";

    const doctorOption =
        document.createElement("option");

    doctorOption.value = service.doctor;

    doctorOption.textContent = service.doctor;

    doctorSelect.appendChild(doctorOption);


    // Update session information

    document.getElementById("sessionName").textContent =
        selectedService +
        (service.active ? " • Active" : " • Paused");

    document.getElementById("sessionDoctor").textContent =
        service.doctor +
        " • " +
        service.room;


    const available =
        service.capacity - service.assigned;

    document.getElementById("sessionCapacity").textContent =
        service.assigned +
        " / " +
        service.capacity +
        " assigned • " +
        available +
        " spaces available";


    // Update token preview

    document.getElementById("tokenNumber").textContent =
        service.tokenPrefix +
        "-" +
        service.nextToken;


    // Update room and service

    document.getElementById("previewService").textContent =
        "Walk-in • " +
        selectedService +
        " • " +
        service.room;


    // Update waiting time

    let waitingTime = "35–45 minutes";

    if (selectedService === "Cardiology") {

        waitingTime = "Session full";

    } else if (selectedService === "Laboratory") {

        waitingTime = "Session temporarily paused";

    } else if (selectedService === "Dental Care") {

        waitingTime = "20–30 minutes";

    }

    document.getElementById("estimatedWait").textContent =
        waitingTime;


    // Update fees

    document.getElementById("feeService").textContent =
        selectedService + ":";

    document.getElementById("consultationFee").textContent =
        formatCurrency(service.fee);

    document.getElementById("totalFee").textContent =
        "Total: " + formatCurrency(service.fee);

}


/* =========================================
   VALIDATE PATIENT INFORMATION
========================================= */

function validatePatient() {

    if (patientType === "new") {

        const fullName =
            fullNameInput.value.trim();

        const phone =
            mobileInput.value.trim();

        const dob =
            document.getElementById("dob").value;

        const emergencyContact =
            document.getElementById("emergencyContact")
                .value.trim();

        const consent =
            document.getElementById("registrationConsent")
                .checked;


        if (!fullName) {

            showToast("Please enter the patient's full name.");

            fullNameInput.focus();

            return false;

        }


        if (!phone) {

            showToast("Please enter a mobile phone number.");

            mobileInput.focus();

            return false;

        }


        if (!/^\+?[\d\s-]{9,18}$/.test(phone)) {

            showToast("Please enter a valid phone number.");

            mobileInput.focus();

            return false;

        }


        if (!dob) {

            showToast("Please select the patient's date of birth.");

            return false;

        }


        if (new Date(dob) > new Date()) {

            showToast("Date of birth cannot be in the future.");

            return false;

        }


        if (!emergencyContact) {

            showToast("Please enter an emergency contact.");

            return false;

        }


        if (!consent) {

            showToast("Patient registration consent is required.");

            return false;

        }

    } else {

        if (!existingPatientSelect.value) {

            showToast("Please select an existing patient.");

            return false;

        }

    }

    return true;

}


/* =========================================
   VALIDATE SESSION
========================================= */

function validateSession() {

    const selectedService =
        serviceSelect.value;

    const service =
        services[selectedService];


    if (!service) {

        showToast("Please select a service.");

        return false;

    }


    if (!service.active) {

        showToast(
            "This session is currently paused. Please choose another service."
        );

        return false;

    }


    if (service.assigned >= service.capacity) {

        showToast(
            "This session is full. No walk-in spaces are available."
        );

        return false;

    }

    return true;

}


/* =========================================
   COLLECT FORM DATA
========================================= */

function getFormData() {

    const selectedService =
        serviceSelect.value;

    const service =
        services[selectedService];


    let patientName = "";

    let patientId = "";


    if (patientType === "new") {

        patientName =
            fullNameInput.value.trim();

        patientId =
            "MH-PT-" + demoPatientCounter;

    } else {

        patientId =
            existingPatientSelect.value;

        const patient = existingPatients.find(
            item => item.id === patientId
        );

        patientName =
            patient ? patient.name : "";

    }


    return {

        patientType: patientType,

        patientId: patientId,

        patientName: patientName,

        phone: patientType === "new"
            ? mobileInput.value.trim()
            : "",

        dob: patientType === "new"
            ? document.getElementById("dob").value
            : "",

        gender: patientType === "new"
            ? document.getElementById("gender").value
            : "",

        emergencyContact: patientType === "new"
            ? document.getElementById("emergencyContact").value.trim()
            : "",

        service: selectedService,

        doctor: doctorSelect.value,

        room: service.room,

        visitReason:
            document.getElementById("visitReason").value.trim(),

        receptionNotes:
            document.getElementById("receptionNotes").value.trim(),

        smsConsent:
            document.getElementById("smsConsent").checked,

        fee: service.fee,

        token:
            service.tokenPrefix + "-" + service.nextToken,

        status: "Waiting",

        createdAt: new Date().toISOString()

    };

}


/* =========================================
   SAVE DRAFT
========================================= */

function saveDraft() {

    const data = getFormData();

    localStorage.setItem(
        "medicare_walkin_draft",
        JSON.stringify(data)
    );

    showToast("Walk-in draft saved in this browser.");

}


/* =========================================
   REGISTER WALK-IN
========================================= */

function registerWalkIn() {

    // Step 1: Validate patient information

    if (!validatePatient()) {
        return;
    }


    // Step 2: Validate session capacity

    if (!validateSession()) {
        return;
    }


    // Step 3: Confirm registration

    const confirmed = confirm(
        "Register this patient as a walk-in and assign a queue token?"
    );

    if (!confirmed) {
        return;
    }


    // Step 4: Collect registration data

    const data = getFormData();


    // Step 5: Prevent duplicate demo registration

    const alreadyRegistered = registeredWalkIns.some(
        item =>
            item.patientId === data.patientId &&
            item.service === data.service
    );

    if (alreadyRegistered) {

        showToast(
            "This patient already has a walk-in entry for this service."
        );

        return;

    }


    // Step 6: Save demo registration

    registeredWalkIns.push(data);

    localStorage.setItem(
        "medicare_walkin_records",
        JSON.stringify(registeredWalkIns)
    );


    // Step 7: Update session capacity

    const service =
        services[data.service];

    service.assigned += 1;

    service.nextToken += 1;


    // Step 8: Update new patient ID counter

    if (patientType === "new") {

        demoPatientCounter += 1;

    }


    // Step 9: Clear saved draft

    localStorage.removeItem(
        "medicare_walkin_draft"
    );


    // Step 10: Show confirmation

    document.getElementById("tokenState").textContent =
        "Registered • Queue token assigned";

    showToast(
        "Walk-in registered! Patient: " +
        data.patientName +
        " | Token: " +
        data.token
    );


    alert(
        "Walk-in registration successful (demo)\n\n" +
        "Patient: " + data.patientName + "\n" +
        "Patient ID: " + data.patientId + "\n" +
        "Service: " + data.service + "\n" +
        "Doctor: " + data.doctor + "\n" +
        "Token: " + data.token + "\n" +
        "Fee: " + formatCurrency(data.fee)
    );


    // Step 11: Refresh preview

    updateService();

    updatePatientPreview();

}


/* =========================================
   CANCEL REGISTRATION
========================================= */

function cancelRegistration() {

    const confirmed = confirm(
        "Are you sure you want to cancel this walk-in registration?"
    );

    if (!confirmed) {
        return;
    }

    localStorage.removeItem(
        "medicare_walkin_draft"
    );

    window.location.href = "patient-queue.html";

}


/* =========================================
   SEARCH EXISTING PATIENT
========================================= */

function searchExistingPatient() {

    const searchValue =
        document.getElementById("patientSearch")
            .value.trim().toLowerCase();

    if (!searchValue) {
        return;
    }

    const patient = existingPatients.find(
        item =>
            item.name.toLowerCase().includes(searchValue) ||
            item.id.toLowerCase().includes(searchValue)
    );

    if (patient) {

        switchPatientType("existing");

        existingPatientSelect.value = patient.id;

        updatePatientPreview();

        showToast("Patient found: " + patient.name);

    }

}


/* =========================================
   EVENT LISTENERS
========================================= */

fullNameInput.addEventListener(
    "input",
    updatePatientPreview
);

serviceSelect.addEventListener(
    "change",
    updateService
);

existingPatientSelect.addEventListener(
    "change",
    updatePatientPreview
);

document.getElementById("patientSearch")
    .addEventListener("input", searchExistingPatient);


/* =========================================
   INITIALIZE PAGE
========================================= */

function initializePage() {

    // Restore saved demo registrations

    try {

        const savedRecords =
            localStorage.getItem("medicare_walkin_records");

        if (savedRecords) {

            registeredWalkIns =
                JSON.parse(savedRecords);

        }

    } catch (error) {

        registeredWalkIns = [];

        console.error(
            "Could not load saved walk-in records:",
            error
        );

    }


    // Update next demo patient ID

    registeredWalkIns.forEach(record => {

        if (record.patientType === "new") {

            const number =
                Number(record.patientId.replace("MH-PT-", ""));

            if (number >= demoPatientCounter) {

                demoPatientCounter = number + 1;

            }

        }

    });


    // Recalculate demo session counts

    registeredWalkIns.forEach(record => {

        const service =
            services[record.service];

        if (service) {

            service.assigned += 1;

            service.nextToken += 1;

        }

    });


    updateService();

    updatePatientPreview();

}

document.addEventListener(
    "DOMContentLoaded",
    initializePage
);