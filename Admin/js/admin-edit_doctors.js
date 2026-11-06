
// =====================================
// MEDICARE CONNECT - EDIT DOCTOR
// =====================================

document.addEventListener("DOMContentLoaded", () => {

    // =====================================
    // SIDEBAR
    // =====================================

    const sidebar = document.getElementById("sidebar");
    const menuToggle = document.getElementById("menuToggle");
    const overlay = document.getElementById("sidebarOverlay");

    function closeSidebar() {
        sidebar.classList.remove("open");
        overlay.classList.remove("show");
    }

    menuToggle.addEventListener("click", () => {
        sidebar.classList.toggle("open");
        overlay.classList.toggle("show");
    });

    overlay.addEventListener("click", closeSidebar);

    document.addEventListener("keydown", (event) => {
        if (event.key === "Escape") {
            closeSidebar();
        }
    });

    // =====================================
    // CURRENT DATE
    // =====================================

    document.getElementById("currentDate").textContent =
        new Intl.DateTimeFormat("en-GB", {
            weekday: "short",
            day: "2-digit",
            month: "short",
            year: "numeric",
            timeZone: "Asia/Colombo"
        }).format(new Date()) + " • Asia/Colombo";

    // =====================================
    // WORKING DAYS
    // =====================================

    const daysSelector = document.getElementById("daysSelector");
    const daysDropdown = document.getElementById("daysDropdown");
    const selectedDaysText = document.getElementById("selectedDays");

    const checkboxes = daysDropdown.querySelectorAll(
        'input[type="checkbox"]'
    );

    const shortNames = {
        Monday: "Mon",
        Tuesday: "Tue",
        Wednesday: "Wed",
        Thursday: "Thu",
        Friday: "Fri",
        Saturday: "Sat",
        Sunday: "Sun"
    };

    function getSelectedDays() {
        return Array.from(checkboxes)
            .filter(box => box.checked)
            .map(box => box.value);
    }

    function updateDays() {
        const selected = getSelectedDays();

        if (selected.length === 0) {
            selectedDaysText.textContent = "Select working days";
        } else if (selected.length === 7) {
            selectedDaysText.textContent = "Every day";
        } else {
            selectedDaysText.textContent =
                selected.map(day => shortNames[day]).join(", ");
        }
    }

    daysSelector.addEventListener("click", () => {
        const open = daysDropdown.classList.toggle("open");
        daysSelector.setAttribute("aria-expanded", String(open));
    });

    checkboxes.forEach(box => {
        box.addEventListener("change", updateDays);
    });

    document.addEventListener("click", (event) => {
        if (
            !daysSelector.contains(event.target) &&
            !daysDropdown.contains(event.target)
        ) {
            daysDropdown.classList.remove("open");
            daysSelector.setAttribute("aria-expanded", "false");
        }
    });

    updateDays();

    // =====================================
    // TOAST MESSAGE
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
    // FORM DATA
    // =====================================

    const form = document.getElementById("editDoctorForm");
    const saveBtn = document.getElementById("saveBtn");

    const getValue = id =>
        document.getElementById(id).value.trim();

    const getMobile = number =>
        number.replace(/[\s()-]/g, "");

    function validMobile(number) {
        return /^(?:0?7\d{8}|\+947\d{8})$/.test(
            getMobile(number)
        );
    }

    // =====================================
    // UPDATE DOCTOR SUMMARY
    // =====================================

    const summaryName = document.getElementById("summaryName");
    const summaryStatus = document.getElementById("summaryStatus");

    document.getElementById("fullName").addEventListener("input", e => {
        summaryName.textContent = e.target.value || "Doctor";
    });

    document.getElementById("doctorStatus").addEventListener("change", e => {
        const status = e.target.value;

        summaryStatus.textContent = "● " + status;

        summaryStatus.className = "status-badge";

        if (status === "Inactive") {
            summaryStatus.classList.add("inactive");
        }

        if (status === "Pending verification") {
            summaryStatus.classList.add("pending");
        }
    });

    // =====================================
    // LOAD SAVED DEMO RECORD
    // =====================================

    const doctorId = "MH-DR-0002";
    const storageKey = "medicare_demo_edited_doctor_" + doctorId;

    const initialData = JSON.parse(
        localStorage.getItem(storageKey) || "null"
    );

    if (initialData) {
        const fieldIds = [
            "fullName", "email", "mobile", "dob",
            "gender", "address", "slmc",
            "qualifications", "specialty", "department",
            "experience", "verification", "sessionStart",
            "sessionEnd", "slotDuration", "capacity",
            "fee", "room", "accountRole", "doctorStatus"
        ];

        fieldIds.forEach(id => {
            if (initialData[id] !== undefined) {
                document.getElementById(id).value = initialData[id];
            }
        });

        if (Array.isArray(initialData.workingDays)) {
            checkboxes.forEach(box => {
                box.checked = initialData.workingDays.includes(box.value);
            });
        }

        document.getElementById("accountAccess").checked =
            initialData.accountAccess !== false;

        updateDays();

        summaryName.textContent = initialData.fullName;

        summaryStatus.textContent = "● " + initialData.doctorStatus;
        summaryStatus.className = "status-badge";

        if (initialData.doctorStatus === "Inactive") {
            summaryStatus.classList.add("inactive");
        }

        if (initialData.doctorStatus === "Pending verification") {
            summaryStatus.classList.add("pending");
        }
    }

    // =====================================
    // SAVE CHANGES
    // =====================================

    form.addEventListener("submit", (event) => {
        event.preventDefault();

        if (!form.reportValidity()) {
            return;
        }

        const mobile = getValue("mobile");
        const workingDays = getSelectedDays();
        const sessionStart = getValue("sessionStart");
        const sessionEnd = getValue("sessionEnd");

        const capacity = Number(getValue("capacity"));
        const slotDuration = Number(getValue("slotDuration"));
        const fee = Number(getValue("fee"));

        if (!validMobile(mobile)) {
            showToast("Please enter a valid Sri Lankan mobile number.", true);
            document.getElementById("mobile").focus();
            return;
        }

        if (workingDays.length === 0) {
            showToast("Select at least one working day.", true);
            daysSelector.focus();
            return;
        }

        if (sessionStart >= sessionEnd) {
            showToast("Session end time must be after start time.", true);
            return;
        }

        if (!Number.isInteger(capacity) || capacity < 1) {
            showToast("Enter a valid session capacity.", true);
            return;
        }

        if (!Number.isFinite(fee) || fee < 0) {
            showToast("Enter a valid consultation fee.", true);
            return;
        }

        const [sh, sm] = sessionStart.split(":").map(Number);
        const [eh, em] = sessionEnd.split(":").map(Number);

        const duration = (eh * 60 + em) - (sh * 60 + sm);
        const maxSlots = Math.floor(duration / slotDuration);

        if (capacity > maxSlots) {
            showToast(
                `Only ${maxSlots} slots fit in this session.`,
                true
            );
            return;
        }

        const verification = getValue("verification");
        const status = getValue("doctorStatus");

        if (status === "Active" && verification !== "Verified") {
            showToast(
                "Registration must be verified before activating a doctor.",
                true
            );
            return;
        }

        const updatedDoctor = {
            doctorId,
            fullName: getValue("fullName"),
            email: getValue("email"),
            mobile,
            dob: getValue("dob"),
            gender: getValue("gender"),
            address: getValue("address"),
            slmc: getValue("slmc"),
            qualifications: getValue("qualifications"),
            specialty: getValue("specialty"),
            department: getValue("department"),
            experience: getValue("experience"),
            verification,
            workingDays,
            sessionStart,
            sessionEnd,
            slotDuration,
            capacity,
            fee,
            room: getValue("room"),
            accountRole: getValue("accountRole"),
            doctorStatus: status,
            accountAccess:
                document.getElementById("accountAccess").checked,
            updatedAt: new Date().toISOString()
        };

        // =====================================
        // DEMO SAVE
        // =====================================
        // Replace this with a Spring Boot PUT API.
        // No real doctor account is modified here.

        saveBtn.disabled = true;
        saveBtn.textContent = "Saving...";

        try {
            localStorage.setItem(
                storageKey,
                JSON.stringify(updatedDoctor)
            );

            showToast("Doctor changes saved successfully (demo mode).");

            window.scrollTo({
                top: 0,
                behavior: "smooth"
            });

        } catch (error) {
            console.error("Save error:", error);
            showToast("Unable to save changes.", true);

        } finally {
            saveBtn.disabled = false;
            saveBtn.innerHTML = "✓ &nbsp; Save changes";
        }
    });

});
