/* MEDICARE CONNECT - AFTER LOGIN DOCTOR PROFILE */

/*
    Shared Navbar and Sidebar are handled
    by components.js.
*/


/* DOCTOR PROFILES ARE LOADED FROM THE CLINIC SERVICE */

const doctors = {};


/* GET SELECTED DOCTOR */

const profileParams = new URLSearchParams(
    window.location.search
);

const selectedDoctor =
    profileParams.get("doctor") ||
    sessionStorage.getItem("selectedDoctor") ||
    "";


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