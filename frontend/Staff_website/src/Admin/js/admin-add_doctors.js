document.addEventListener("DOMContentLoaded", () => {

const daysSelector = document.getElementById("daysSelector");
const daysDropdown = document.getElementById("daysDropdown");
const selectedDaysText = document.getElementById("selectedDays");

const dayCheckboxes = daysDropdown.querySelectorAll(
    'input[type="checkbox"]'
);

daysSelector.addEventListener("click", () => {
    const isOpen = daysDropdown.classList.toggle("open");
    daysSelector.setAttribute("aria-expanded", String(isOpen));
});

function getSelectedDays() {
    return Array.from(dayCheckboxes)
        .filter(checkbox => checkbox.checked)
        .map(checkbox => checkbox.value);
}

function updateSelectedDays() {
    const selected = getSelectedDays();

    if (selected.length === 0) {
        selectedDaysText.textContent = "Select working days";
    } else if (selected.length === 7) {
        selectedDaysText.textContent = "Every day";
    } else {
        selectedDaysText.textContent = selected.join(", ");
    }
}

dayCheckboxes.forEach(checkbox => {
    checkbox.addEventListener("change", updateSelectedDays);
});

document.addEventListener("click", event => {
    if (
        !daysSelector.contains(event.target) &&
        !daysDropdown.contains(event.target)
    ) {
        daysDropdown.classList.remove("open");
        daysSelector.setAttribute("aria-expanded", "false");
    }
});

updateSelectedDays();

    // =====================================
    // TOAST NOTIFICATIONS
    // =====================================

    const toast = document.getElementById("toast");
    let toastTimeout;

    function showToast(message, isError = false) {
        clearTimeout(toastTimeout);

        toast.textContent = message;
        toast.classList.toggle("error", isError);
        toast.classList.add("show");

        toastTimeout = setTimeout(() => {
            toast.classList.remove("show");
        }, 4000);
    }

    // =====================================
    // FORM ELEMENTS
    // =====================================

    const doctorForm = document.getElementById("doctorForm");
    const createBtn = document.getElementById("createBtn");

    const getValue = (id) => {
        return document.getElementById(id).value.trim();
    };

    // =====================================
    // SRI LANKAN MOBILE VALIDATION
    // =====================================

    function isValidMobile(number) {
        const cleaned = number.replace(/[\s()-]/g, "");

        return /^(?:0?7\d{8}|\+947\d{8})$/.test(cleaned);
    }

    // =====================================
    // FORM SUBMISSION
    // =====================================

    doctorForm.addEventListener("submit", async function (event) {
        event.preventDefault();

        if (!doctorForm.reportValidity()) {
            return;
        }

        const fullName = getValue("fullName");
        const email = getValue("email");
        const mobile = getValue("mobile");
        const dob = getValue("dob");
        const gender = getValue("gender");
        const address = getValue("address");

        const slmc = getValue("slmc");
        const qualifications = getValue("qualifications");
        const specialty = getValue("specialty");
        const department = getValue("department");
        const experience = getValue("experience");
        const verification = getValue("verification");

        const workingDays = getSelectedDays();

        const sessionStart = getValue("sessionStart");
        const sessionEnd = getValue("sessionEnd");
        const slotDuration = Number(getValue("slotDuration"));
        const capacity = Number(getValue("capacity"));
        const fee = Number(getValue("fee"));
        const room = getValue("room");

        const doctorStatus = getValue("doctorStatus");
        if (!isValidMobile(mobile)) {
            showToast("Please enter a valid Sri Lankan mobile number.", true);
            document.getElementById("mobile").focus();
            return;
        }

        // Working days validation
        if (workingDays.length === 0) {
            showToast("Please select at least one working day.", true);
            daysSelector.focus();
            return;
        }

        // Session time validation
        if (sessionStart >= sessionEnd) {
            showToast("Session end time must be after start time.", true);
            document.getElementById("sessionEnd").focus();
            return;
        }

        // Fee validation
        if (!Number.isFinite(fee) || fee < 0) {
            showToast("Please enter a valid consultation fee.", true);
            return;
        }

        // Capacity validation
        if (!Number.isInteger(capacity) || capacity < 1) {
            showToast("Please enter a valid session capacity.", true);
            return;
        }

        // Check if slots fit within session
        const [startHour, startMinute] = sessionStart.split(":").map(Number);
        const [endHour, endMinute] = sessionEnd.split(":").map(Number);

        const totalMinutes =
            (endHour * 60 + endMinute) -
            (startHour * 60 + startMinute);

        const maximumSlots = Math.floor(totalMinutes / slotDuration);

        if (capacity > maximumSlots) {
            showToast(
                `Only ${maximumSlots} slots fit within this session.`,
                true
            );
            return;
        }

        // Require verified credentials before activating
        if (doctorStatus === "Active" && verification !== "Verified") {
            showToast(
                "Doctor registration must be verified before activation.",
                true
            );
            return;
        }

        createBtn.disabled = true;
        createBtn.textContent = "Creating...";

        try {
            const created = await AdminAPI.createDoctor({
                name: fullName,
                email,
                phone: mobile,
                specialty,
                department,
                room,
                schedule: `${sessionStart} - ${sessionEnd}`,
                availableDays: workingDays.join(", "),
                consultationFee: fee,
                active: doctorStatus === "Active" && verification === "Verified"
            });

            showToast("Doctor profile and sign-in account saved to the database.");
            AdminAPI.showGeneratedCredential(created);

            doctorForm.reset();
            updateSelectedDays();

            // Restore initial default values
            document.getElementById("sessionStart").value = "09:00";
            document.getElementById("sessionEnd").value = "13:00";
            document.getElementById("slotDuration").value = "15";
            document.getElementById("capacity").value = "24";

            window.scrollTo({
                top: 0,
                behavior: "smooth"
            });

        } catch (error) {
            console.error("Doctor save error:", error);

            showToast(
                error.message || "Unable to save the doctor to the database.",
                true
            );

        } finally {
            createBtn.disabled = false;
            createBtn.innerHTML = "✓ &nbsp; Create doctor";
        }
    });

});
