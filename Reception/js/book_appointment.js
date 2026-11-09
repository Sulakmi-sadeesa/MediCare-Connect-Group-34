
/* =========================================
   MEDICARE CONNECT - BOOK APPOINTMENT
   Frontend demonstration
========================================= */

const departments = {
  "Cardiology": {
    services: [
      { name: "Specialist consultation", price: 2500 },
      { name: "ECG Examination", price: 2000 }
    ],
    doctors: [
      { name: "Dr. Ayesha Fernando", room: "04", channel: "C-01" }
    ]
  },
  "General Medicine": {
    services: [
      { name: "General Consultation", price: 2500 },
      { name: "Follow-up Consultation", price: 2000 }
    ],
    doctors: [
      { name: "Dr. Nimesha Perera", room: "02", channel: "GM-01" },
      { name: "Dr. Chamara Silva", room: "03", channel: "GM-02" }
    ]
  },
  "Dental Care": {
    services: [
      { name: "Dental Check-up", price: 3000 }
    ],
    doctors: [
      { name: "Dr. Ruwan Senanayake", room: "06", channel: "DN-01" }
    ]
  },
  "Paediatrics": {
    services: [
      { name: "Child Wellness Visit", price: 3500 }
    ],
    doctors: [
      { name: "Dr. Malithi De Silva", room: "05", channel: "PD-01" }
    ]
  }
};

const patients = {
  "MH-PT-0001": {
    id: "MH-PT-0001",
    name: "Sahan Fernando",
    gender: "Male",
    age: 32,
    phone: "+94 77 234 5601"
  },
  "MH-PT-0002": {
    id: "MH-PT-0002",
    name: "Dilini Perera",
    gender: "Female",
    age: 30,
    phone: "+94 71 234 5602"
  }
};

const departmentSelect = document.getElementById("department");
const serviceSelect = document.getElementById("service");
const doctorSelect = document.getElementById("doctor");

let selectedPatient = patients["MH-PT-0001"];

// Screenshot demonstration date.
// Production should use the clinic's current local date.
const initialDate = new Date(2026, 11, 9);

let selectedDate = new Date(initialDate);
let displayedMonth = new Date(
  initialDate.getFullYear(),
  initialDate.getMonth(),
  1
);

let selectedTime = "10:00 AM";

const timeOptions = [
  "09:00 AM",
  "09:15 AM",
  "09:30 AM",
  "09:45 AM",
  "10:00 AM",
  "10:15 AM",
  "10:30 AM",
  "10:45 AM"
];

// Illustrative unavailable times on the initial screenshot date.
const demoBookedSlots = {
  "2026-12-09|Dr. Ayesha Fernando": [
    "09:00 AM",
    "09:15 AM",
    "10:30 AM"
  ]
};

const savedBookings = JSON.parse(
  localStorage.getItem("medicare_demo_bookings") || "[]"
);

function dateKey(date) {
  const y = date.getFullYear();
  const m = String(date.getMonth() + 1).padStart(2, "0");
  const d = String(date.getDate()).padStart(2, "0");
  return `${y}-${m}-${d}`;
}

function formatDate(date) {
  return date.toLocaleDateString("en-GB", {
    weekday: "long",
    day: "2-digit",
    month: "long",
    year: "numeric"
  });
}

function shortDate(date) {
  return date.toLocaleDateString("en-GB", {
    day: "2-digit",
    month: "short",
    year: "numeric"
  });
}

function formatMoney(amount) {
  return "LKR " + Number(amount).toLocaleString("en-LK", {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2
  });
}

function populateDepartments() {
  departmentSelect.innerHTML = "";

  Object.keys(departments).forEach(name => {
    const option = document.createElement("option");
    option.value = name;
    option.textContent = name;
    departmentSelect.appendChild(option);
  });

  departmentSelect.value = "Cardiology";
  updateDepartment();
}

function updateDepartment() {
  const department = departments[departmentSelect.value];

  serviceSelect.innerHTML = "";
  doctorSelect.innerHTML = "";

  department.services.forEach(service => {
    const option = document.createElement("option");
    option.value = service.name;
    option.textContent = service.name;
    serviceSelect.appendChild(option);
  });

  department.doctors.forEach(doctor => {
    const option = document.createElement("option");
    option.value = doctor.name;
    option.textContent = doctor.name;
    doctorSelect.appendChild(option);
  });

  selectedTime = null;
  updateAll();
}

function getSelectedService() {
  return departments[departmentSelect.value].services.find(
    service => service.name === serviceSelect.value
  );
}

function getSelectedDoctor() {
  return departments[departmentSelect.value].doctors.find(
    doctor => doctor.name === doctorSelect.value
  );
}

function getBookedTimes() {
  const key = dateKey(selectedDate) + "|" + doctorSelect.value;

  const demoTimes = demoBookedSlots[key] || [];

  const storedTimes = savedBookings
    .filter(booking =>
      booking.date === dateKey(selectedDate) &&
      booking.doctor === doctorSelect.value
    )
    .map(booking => booking.time);

  return [...new Set([...demoTimes, ...storedTimes])];
}

/* =========================================
   CALENDAR
========================================= */

function renderCalendar() {
  const year = displayedMonth.getFullYear();
  const month = displayedMonth.getMonth();

  document.getElementById("calendarMonth").textContent =
    displayedMonth.toLocaleDateString("en-GB", {
      month: "long",
      year: "numeric"
    });

  const calendar = document.getElementById("calendarDays");
  calendar.innerHTML = "";

  const firstDay = new Date(year, month, 1);
  const startOffset = (firstDay.getDay() + 6) % 7;

  const daysInMonth = new Date(year, month + 1, 0).getDate();

  const totalCells = Math.ceil(
    (startOffset + daysInMonth) / 7
  ) * 7;

  for (let i = 0; i < totalCells; i++) {
    const date = new Date(year, month, i - startOffset + 1);

    const button = document.createElement("button");
    button.type = "button";
    button.className = "calendar-day";
    button.textContent = date.getDate();

    if (date.getMonth() !== month) {
      button.classList.add("other-month");
    }

    if (dateKey(date) === dateKey(selectedDate)) {
      button.classList.add("selected");
    }

    // Do not allow past dates relative to demo reference date.
    if (date < new Date(initialDate.getFullYear(),
                        initialDate.getMonth(),
                        initialDate.getDate())) {
      button.disabled = true;
    }

    button.addEventListener("click", () => {
      selectedDate = new Date(date);
      selectedTime = null;
      displayedMonth = new Date(
        date.getFullYear(),
        date.getMonth(),
        1
      );
      updateAll();
    });

    calendar.appendChild(button);
  }
}

/* =========================================
   TIME SLOTS
========================================= */

function renderTimeSlots() {
  const container = document.getElementById("timeSlots");
  container.innerHTML = "";

  const bookedTimes = getBookedTimes();

  timeOptions.forEach(time => {
    const booked = bookedTimes.includes(time);

    const button = document.createElement("button");
    button.type = "button";
    button.className = "time-slot";

    const title = document.createElement("strong");
    title.textContent = time;

    const caption = document.createElement("small");
    caption.textContent = booked
      ? "Booked"
      : selectedTime === time
        ? "Selected"
        : "Available";

    button.appendChild(title);
    button.appendChild(caption);

    if (booked) {
      button.classList.add("booked");
      button.disabled = true;
    }

    if (!booked && selectedTime === time) {
      button.classList.add("selected");
    }

    button.addEventListener("click", () => {
      if (booked) return;

      selectedTime = time;
      updateAll();
    });

    container.appendChild(button);
  });

  document.getElementById("selectedDateText").textContent =
    "Selected: " + formatDate(selectedDate);
}

/* =========================================
   FEE SUMMARY AND PREVIEW
========================================= */

function updateFeeSummary() {
  const service = getSelectedService();
  const doctor = getSelectedDoctor();

  if (!service || !doctor) return;

  document.getElementById("feeService").textContent =
    service.name;

  document.getElementById("feeDoctor").textContent =
    doctor.name + " • " + departmentSelect.value;

  document.getElementById("feeAmount").textContent =
    formatMoney(service.price);

  document.getElementById("totalFee").textContent =
    "Total: " + formatMoney(service.price);

  document.getElementById("sessionDetails").textContent =
    `Room ${doctor.room} • ${departmentSelect.value} channel ` +
    `${doctor.channel} • 15-minute appointments`;
}

function updatePreview() {
  const service = getSelectedService();
  const doctor = getSelectedDoctor();

  document.getElementById("previewPatient").textContent =
    selectedPatient.name + " • " + selectedPatient.id;

  document.getElementById("previewDoctor").textContent =
    doctor.name + " • " + departmentSelect.value;

  document.getElementById("previewDate").textContent =
    shortDate(selectedDate) + " • " +
    (selectedTime || "No time selected") +
    " • Room " + doctor.room;

  const sms = selectedTime
    ? `MEDI HOUSE: Your clinic appointment is on ` +
      `${shortDate(selectedDate)} at ${selectedTime}. ` +
      `Please arrive 15 minutes early. ` +
      `Fee ${formatMoney(service.price)}.`
    : "Select an available time to preview the confirmation.";

  document.getElementById("smsPreview").textContent = sms;
}

function updateAll() {
  renderCalendar();
  renderTimeSlots();
  updateFeeSummary();
  updatePreview();
}

/* =========================================
   PATIENT
========================================= */

function updatePatientDisplay() {
  document.getElementById("patientName").textContent =
    selectedPatient.name;

  document.getElementById("patientMeta").textContent =
    `${selectedPatient.id} • ${selectedPatient.gender}, ` +
    `${selectedPatient.age} years • ${selectedPatient.phone}`;

  document.querySelector(".patient-avatar").textContent =
    selectedPatient.name
      .split(" ")
      .map(word => word[0])
      .join("")
      .slice(0, 2);
}

document.getElementById("changePatientBtn")
  .addEventListener("click", () => {
    window.location.href = "patient_search.html";
  });

/* =========================================
   CONFIRM APPOINTMENT
========================================= */

function showMessage(message, success) {
  const box = document.getElementById("bookingMessage");
  box.hidden = false;
  box.textContent = message;
  box.className = "booking-message " +
    (success ? "success" : "error");
}

function confirmAppointment() {
  if (!selectedTime) {
    showMessage("Please select an available appointment time.", false);
    return;
  }

  if (!document.getElementById("patientConsent").checked) {
    showMessage("Please confirm patient consent before booking.", false);
    return;
  }

  if (getBookedTimes().includes(selectedTime)) {
    showMessage("This time slot is no longer available.", false);
    updateAll();
    return;
  }

  const service = getSelectedService();

  const booking = {
    id: "DEMO-APP-" + Date.now(),
    patientId: selectedPatient.id,
    patientName: selectedPatient.name,
    department: departmentSelect.value,
    service: service.name,
    doctor: doctorSelect.value,
    consultationType: document.getElementById("consultationType").value,
    date: dateKey(selectedDate),
    time: selectedTime,
    fee: service.price,
    reason: document.getElementById("reason").value.trim(),
    notes: document.getElementById("notes").value.trim(),
    status: "Confirmed"
  };

  savedBookings.push(booking);

  localStorage.setItem(
    "medicare_demo_bookings",
    JSON.stringify(savedBookings)
  );

  showMessage(
    "Demo appointment saved successfully. Booking ID: " +
    booking.id +
    ". No real clinic booking or SMS has been sent.",
    true
  );

  document.getElementById("previewState").textContent =
    "Demo booking confirmed • " + booking.id;

  selectedTime = null;
  updateAll();
}

document.getElementById("confirmBtn")
  .addEventListener("click", confirmAppointment);

document.getElementById("cancelBtn")
  .addEventListener("click", () => {
    window.location.href = "appointment_management.html";
  });

/* =========================================
   EVENTS
========================================= */

departmentSelect.addEventListener("change", updateDepartment);

serviceSelect.addEventListener("change", () => {
  updateAll();
});

doctorSelect.addEventListener("change", () => {
  selectedTime = null;
  updateAll();
});

document.getElementById("prevMonth")
  .addEventListener("click", () => {
    displayedMonth = new Date(
      displayedMonth.getFullYear(),
      displayedMonth.getMonth() - 1,
      1
    );
    renderCalendar();
  });

document.getElementById("nextMonth")
  .addEventListener("click", () => {
    displayedMonth = new Date(
      displayedMonth.getFullYear(),
      displayedMonth.getMonth() + 1,
      1
    );
    renderCalendar();
  });

/* =========================================
   INITIALIZE
========================================= */

function initializePage() {
  const params = new URLSearchParams(window.location.search);
  const patientId = params.get("patientId");

  if (patientId && patients[patientId]) {
    selectedPatient = patients[patientId];
  }

  updatePatientDisplay();
  populateDepartments();
  selectedTime = "10:00 AM";
  updateAll();

  document.getElementById("currentDateLabel").textContent =
    "08 Dec 2026 • Asia/Colombo";
}

initializePage();
