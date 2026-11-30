/* MEDICARE CONNECT - AFTER LOGIN DOCTOR PROFILE */

/*
    Shared Navbar and Sidebar are handled
    by components.js.
*/


/* DOCTOR PROFILE DATA */

const doctors = {

    // DOCTOR 1

    ayesha: {

        name: "Dr. Ayesha Fernando",

        specialty: "Senior General Physician",

        tag: "GENERAL MEDICINE",

        category: "OPD & PREVENTIVE",

        image: "images/doctor_ayesha_fernando.png",

        experience: "12+ Years",

        location: "Colombo",

        patients: "3,500+",

        rating: "4.9",

        reviews: "(280+ reviews)",

        verified: true,

        shortBio:
            "Compassionate physician committed to comprehensive adult health, proactive preventive screenings, and personalized patient-centric treatment plans.",

        about: [

            "Dr. Ayesha Fernando is a highly experienced General Physician committed to providing quality healthcare to patients of all ages. She specializes in the diagnosis, treatment and prevention of general medical conditions.",

            "With a patient-first approach and a focus on preventive medicine, Dr. Fernando conducts thorough consultations and provides evidence-based treatments across a broad spectrum of health concerns, from chronic disease management to acute illness care."

        ],

        qualifications: [

            {
                title: "MBBS",
                institution: "University of Colombo"
            },

            {
                title: "MD in General Medicine",
                institution: "Postgraduate Institute of Medicine"
            },

            {
                title: "Diploma in Family Medicine (DFM)",
                institution: "College of General Practitioners"
            }

        ],

        schedule: [

            ["Monday", "9:00 AM – 1:00 PM"],

            ["Tuesday", "2:00 PM – 6:00 PM"],

            ["Wednesday", "9:00 AM – 1:00 PM"],

            ["Thursday", "2:00 PM – 6:00 PM"],

            ["Friday", "9:00 AM – 1:00 PM"],

            ["Saturday", "9:00 AM – 12:00 PM"]

        ]

    },


    // DOCTOR 2

    kavinda: {

        name: "Dr. Kavinda Perera",

        specialty: "Cardiologist",

        tag: "CARDIOLOGY",

        category: "HEART CARE",

        image: "images/doctor_kavinda_perera.png",

        experience: "18+ Years",

        location: "Colombo",

        patients: "Not provided",

        rating: null,

        reviews: "",

        verified: false,

        shortBio:
            "Specialist in cardiovascular health and heart-related medical care.",

        about: [

            "Dr. Kavinda Perera specializes in cardiovascular assessment, diagnosis and patient-centered cardiac care.",

            "Consultation details and further professional information will be added after confirmation."

        ],

        qualifications: [],

        schedule: []

    },


    // DOCTOR 3

    nethmi: {

        name: "Dr. Nethmi Gunawardana",

        specialty: "Orthopedic Surgeon",

        tag: "ORTHOPEDICS",

        category: "BONE & JOINT CARE",

        image: "images/doctor_nethmi_gunawardana.png",

        experience: "15+ Years",

        location: "Galle",

        patients: "Not provided",

        rating: null,

        reviews: "",

        verified: false,

        shortBio:
            "Orthopedic specialist focused on bone, joint and musculoskeletal healthcare.",

        about: [

            "Dr. Nethmi Gunawardana provides specialist care for orthopedic and musculoskeletal conditions.",

            "Further professional information will be added after confirmation."

        ],

        qualifications: [],

        schedule: []

    },


    // DOCTOR 4

    dineth: {

        name: "Dr. Dineth Silva",

        specialty: "Dermatologist",

        tag: "DERMATOLOGY",

        category: "SKIN CARE",

        image: "images/doctor_dineth_silva.png",

        experience: "10+ Years",

        location: "Kandy",

        patients: "Not provided",

        rating: null,

        reviews: "",

        verified: false,

        shortBio:
            "Dermatology specialist providing skin health consultations and care.",

        about: [

            "Dr. Dineth Silva focuses on the assessment and management of skin-related conditions.",

            "Further professional information will be added after confirmation."

        ],

        qualifications: [],

        schedule: []

    },


    // DOCTOR 5

    chamodi: {

        name: "Dr. Chamodi Weerasinghe",

        specialty: "Pediatrician",

        tag: "PEDIATRICS",

        category: "CHILD HEALTH",

        image: "images/doctor_chamodi_weerasinghe.png",

        experience: "9+ Years",

        location: "Colombo",

        patients: "Not provided",

        rating: null,

        reviews: "",

        verified: false,

        shortBio:
            "Pediatric specialist focused on children's health and well-being.",

        about: [

            "Dr. Chamodi Weerasinghe provides pediatric consultations and healthcare support for children.",

            "Further professional information will be added after confirmation."

        ],

        qualifications: [],

        schedule: []

    },


    // DOCTOR 6

    shalini: {

        name: "Dr. Shalini De Silva",

        specialty: "Gynecologist",

        tag: "GYNECOLOGY",

        category: "WOMEN'S HEALTH",

        image: "images/doctor_shalini_de_silva.png",

        experience: "14+ Years",

        location: "Mount Lavinia",

        patients: "Not provided",

        rating: null,

        reviews: "",

        verified: false,

        shortBio:
            "Gynecology specialist providing women's healthcare and consultation services.",

        about: [

            "Dr. Shalini De Silva focuses on gynecology, women's healthcare and preventive consultations.",

            "Further professional information will be added after confirmation."

        ],

        qualifications: [],

        schedule: []

    }

};


/* GET SELECTED DOCTOR */

const profileParams = new URLSearchParams(
    window.location.search
);

const selectedDoctor =
    profileParams.get("doctor") ||
    sessionStorage.getItem("selectedDoctor") ||
    "ayesha";


/* FIND DOCTOR ID */

function findDoctorId(value) {

    const normalizedValue =
        String(value).trim().toLowerCase();

    if (
        Object.prototype.hasOwnProperty.call(
            doctors,
            normalizedValue
        )
    ) {

        return normalizedValue;

    }

    return Object.keys(doctors).find(
        function (key) {

            return doctors[key].name.toLowerCase() ===
                normalizedValue;

        }
    );

}


const doctorId = findDoctorId(selectedDoctor);

const doctor = doctorId
    ? doctors[doctorId]
    : null;


/* HELPER FUNCTION */

function setText(id, value) {

    const element =
        document.getElementById(id);

    if (element) {

        element.textContent = value;

    }

}


/* CREATE EMPTY MESSAGE */

function showEmptyMessage(container, message) {

    const paragraph =
        document.createElement("p");

    paragraph.className = "empty-message";

    paragraph.textContent = message;

    container.appendChild(paragraph);

}


/* DISPLAY DOCTOR PROFILE */

function displayDoctor() {

    const profileShell =
        document.querySelector(".profile-shell");


    /* DOCTOR NOT FOUND */

    if (!doctor) {

        if (profileShell) {

            profileShell.innerHTML = `

                <div class="not-found">

                    <h2>Doctor Not Found</h2>

                    <p>
                        Please select a doctor
                        from the Doctor Panel.
                    </p>

                    <button
                        type="button"
                        class="book-btn"
                        onclick="goBack()">

                        Back to Doctors

                    </button>

                </div>

            `;

        }

        return;

    }


    /* DOCTOR NAME AND SPECIALTY */

    setText(
        "doctorName",
        doctor.name
    );

    setText(
        "doctorSpecialty",
        doctor.specialty
    );


    /* DOCTOR TAGS */

    const tag =
        document.getElementById("doctorTag");

    const category =
        document.getElementById("doctorCategory");


    if (tag) {

        tag.replaceChildren();

        const tagIcon =
            document.createElement("i");

        tagIcon.className =
            "fa-solid fa-stethoscope";

        tag.append(
            tagIcon,
            " " + doctor.tag
        );

    }


    if (category) {

        category.replaceChildren();

        const categoryIcon =
            document.createElement("i");

        categoryIcon.className =
            "fa-solid fa-hospital";

        category.append(
            categoryIcon,
            " " + doctor.category
        );

    }


    /* DOCTOR IMAGE */

    const image =
        document.getElementById("doctorImage");

    if (image) {

        image.src = doctor.image;

        image.alt = doctor.name;

    }


    /* VERIFIED BADGE */

    const verifiedBadge =
        document.querySelector(".verified-badge");

    if (verifiedBadge) {

        verifiedBadge.hidden =
            !doctor.verified;

    }


    /* DOCTOR RATING */

    const ratingRow =
        document.querySelector(".rating-row");


    if (doctor.rating) {

        setText(
            "doctorRating",
            doctor.rating
        );

        setText(
            "doctorReviews",
            doctor.reviews
        );

        if (ratingRow) {

            ratingRow.hidden = false;

        }

    } else {

        if (ratingRow) {

            ratingRow.hidden = true;

        }

    }


    /* EXPERIENCE, LOCATION AND PATIENTS */

    setText(
        "doctorExperience",
        doctor.experience
    );

    setText(
        "doctorLocation",
        doctor.location
    );

    setText(
        "doctorPatients",
        doctor.patients
    );


    /* SHORT BIO */

    setText(
        "doctorShortBio",
        doctor.shortBio
    );


    /* ABOUT DOCTOR */

    const aboutContainer =
        document.getElementById("doctorAbout");


    if (aboutContainer) {

        aboutContainer.replaceChildren();

        doctor.about.forEach(
            function (paragraph) {

                const p =
                    document.createElement("p");

                p.textContent = paragraph;

                aboutContainer.appendChild(p);

            }
        );

    }


    /* DOCTOR QUALIFICATIONS */

    const qualificationsContainer =
        document.getElementById(
            "doctorQualifications"
        );


    if (qualificationsContainer) {

        qualificationsContainer.replaceChildren();


        if (doctor.qualifications.length === 0) {

            showEmptyMessage(
                qualificationsContainer,
                "Qualification details will be updated after confirmation."
            );

        } else {

            doctor.qualifications.forEach(
                function (item) {

                    const row =
                        document.createElement("div");

                    row.className =
                        "qualification-item";


                    const dot =
                        document.createElement("span");

                    dot.className = "dot";


                    const content =
                        document.createElement("div");


                    const title =
                        document.createElement("h3");

                    title.textContent =
                        item.title;


                    const institution =
                        document.createElement("p");

                    institution.textContent =
                        item.institution;


                    content.append(
                        title,
                        institution
                    );


                    row.append(
                        dot,
                        content
                    );


                    qualificationsContainer.appendChild(
                        row
                    );

                }
            );

        }

    }


    /* DOCTOR AVAILABILITY */

    const scheduleContainer =
        document.getElementById(
            "doctorSchedule"
        );


    if (scheduleContainer) {

        scheduleContainer.replaceChildren();


        if (doctor.schedule.length === 0) {

            showEmptyMessage(
                scheduleContainer,
                "Please contact the clinic to confirm consultation hours."
            );

        } else {

            doctor.schedule.forEach(
                function (item) {

                    const row =
                        document.createElement("div");

                    row.className = "schedule-row";


                    const day =
                        document.createElement("span");

                    day.className = "schedule-day";

                    day.textContent = item[0];


                    const time =
                        document.createElement("p");

                    time.className = "schedule-time";

                    time.textContent = item[1];


                    row.append(
                        day,
                        time
                    );


                    scheduleContainer.appendChild(
                        row
                    );

                }
            );

        }

    }


    /* AVAILABILITY BADGE */

    const availabilityBadge =
        document.getElementById(
            "availabilityBadge"
        );


    if (availabilityBadge) {

        const hasSchedule =
            doctor.schedule.length > 0;

        availabilityBadge.textContent =
            hasSchedule
                ? "● Schedule Listed"
                : "Schedule Unconfirmed";

        availabilityBadge.classList.toggle(
            "unconfirmed",
            !hasSchedule
        );

    }


    /* UPDATE PAGE TITLE */

    document.title =
        doctor.name + " - Medicare Connect";

}


/* BACK TO DOCTORS */

function goBack() {

    window.location.href =
        "doctors_afterlogin.html";

}


/* BOOK APPOINTMENT */

function bookAppointment() {

    if (!doctor) {

        return;

    }

    sessionStorage.setItem(
        "selectedDoctor",
        doctor.name
    );

    window.location.href =
        "appointments.html?doctor=" +
        encodeURIComponent(doctorId);

}


/* INITIALIZE DOCTOR PROFILE */

if (document.readyState === "loading") {

    document.addEventListener(
        "DOMContentLoaded",
        displayDoctor,
        { once: true }
    );

} else {

    displayDoctor();

}