
let cameraStream = null;
let scanning = false;
let animationId = null;
let selectedPatient = null;
let identityVerified = false;
let lastScan = "";

const video = document.getElementById("cameraVideo");
const cameraSelect = document.getElementById("cameraSelect");
const statusText = document.getElementById("scannerStatus");

// Demo records only. Replace with authenticated backend lookup.
const demoPatients = {
  "MH-PT-0001": {
    id: "MH-PT-0001",
    name: "Sahan Fernando",
    gender: "Male",
    age: 32,
    dob: "14 May 1994",
    phone: "+94 77 234 5601"
  },
  "MH-PT-0002": {
    id: "MH-PT-0002",
    name: "Dilini Perera",
    gender: "Female",
    age: 30,
    dob: "11 Feb 1996",
    phone: "+94 71 234 5602"
  }
};

function setStatus(message) {
  statusText.textContent = message;
}

async function loadCameras() {
  try {
    const devices = await navigator.mediaDevices.enumerateDevices();
    const cameras = devices.filter(device => device.kind === "videoinput");

    cameraSelect.innerHTML = "";

    cameras.forEach((camera, index) => {
      const option = document.createElement("option");
      option.value = camera.deviceId;
      option.textContent = camera.label || `Camera ${index + 1}`;
      cameraSelect.appendChild(option);
    });
  } catch (error) {
    console.error("Camera listing error:", error);
  }
}

async function startScanner() {
  if (!navigator.mediaDevices?.getUserMedia) {
    setStatus("Camera requires HTTPS or localhost and a supported browser.");
    return;
  }

  if (typeof jsQR !== "function") {
    setStatus("QR decoder failed to load. Check your internet connection.");
    return;
  }

  stopScanner();

  try {
    const deviceId = cameraSelect.value;

    const constraints = {
      audio: false,
      video: deviceId
        ? { deviceId: { ideal: deviceId } }
        : { facingMode: { ideal: "environment" } }
    };

    cameraStream = await navigator.mediaDevices.getUserMedia(constraints);

    video.srcObject = cameraStream;
    await video.play();

    video.style.display = "block";
    document.getElementById("cameraPlaceholder").style.display = "none";
    document.getElementById("scanTarget").hidden = false;

    scanning = true;
    setStatus("Camera active. Position the patient QR inside the frame.");

    await loadCameras();

    const activeDevice = cameraStream.getVideoTracks()[0]
      .getSettings().deviceId;

    if (activeDevice) cameraSelect.value = activeDevice;

    scanQRCode();
  } catch (error) {
    console.error(error);
    stopScanner();
    setStatus("Cannot open camera: " + error.message);
  }
}

function scanQRCode() {
  const canvas = document.createElement("canvas");
  const context = canvas.getContext("2d", { willReadFrequently: true });

  function scanFrame() {
    if (!scanning) return;

    if (video.readyState >= video.HAVE_CURRENT_DATA &&
        video.videoWidth > 0) {

      canvas.width = video.videoWidth;
      canvas.height = video.videoHeight;

      context.drawImage(video, 0, 0, canvas.width, canvas.height);

      const imageData = context.getImageData(
        0, 0, canvas.width, canvas.height
      );

      const result = jsQR(
        imageData.data,
        canvas.width,
        canvas.height,
        { inversionAttempts: "dontInvert" }
      );

      if (result && result.data !== lastScan) {
        lastScan = result.data;
        handleQRResult(result.data);
        return;
      }
    }

    animationId = requestAnimationFrame(scanFrame);
  }

  animationId = requestAnimationFrame(scanFrame);
}

function handleQRResult(qrData) {
  stopScanner();

  // Demo QR format: MH-PT-0001
  // Production: use an opaque signed/tokenized QR,
  // validated through the authenticated backend.
  const patientId = qrData.trim().toUpperCase();

  if (!/^MH-PT-\d{4,}$/.test(patientId)) {
    setStatus("QR detected, but it is not a recognized clinic patient ID.");
    lastScan = "";
    return;
  }

  lookupPatient(patientId);
}

function lookupPatient(patientId) {
  // Demo-only lookup. No clinical records are exposed.
  const patient = demoPatients[patientId];

  if (!patient) {
    selectedPatient = null;
    identityVerified = false;
    document.getElementById("patientResult").hidden = true;
    document.getElementById("matchStatus").textContent =
      "No matching demo patient";
    setStatus("Patient not found. Verify the ID using patient search.");
    return;
  }

  selectedPatient = patient;
  identityVerified = false;

  document.getElementById("identityCheck").checked = false;
  document.getElementById("patientResult").hidden = false;
  document.getElementById("matchStatus").textContent =
    "Patient record matched • Identity verification required";

  document.getElementById("patientName").textContent = patient.name;
  document.getElementById("patientDetails").textContent =
    `${patient.id} • ${patient.gender}, ${patient.age} years`;

  document.getElementById("patientInitials").textContent =
    patient.name.split(" ").map(part => part[0]).join("").slice(0, 2);

  document.getElementById("patientDOB").textContent =
    "DOB: " + patient.dob;

  document.getElementById("patientID").textContent =
    "Patient ID: " + patient.id;

  setStatus("QR detected. Confirm patient identity before proceeding.");
}

function manualLookup() {
  const patientId = document.getElementById("manualPatientId")
    .value.trim().toUpperCase();

  if (!patientId) {
    alert("Please enter a patient ID.");
    return;
  }

  lastScan = "";
  lookupPatient(patientId);
}

function confirmIdentity() {
  if (!selectedPatient) {
    alert("Please scan or find a patient first.");
    return;
  }

  if (!document.getElementById("identityCheck").checked) {
    alert("Confirm the patient's full name and date of birth first.");
    return;
  }

  identityVerified = true;
  document.getElementById("matchStatus").textContent =
    "Identity confirmed for this session";

  alert("Identity confirmed. You can continue.");
}

function requireVerification() {
  if (!selectedPatient || !identityVerified) {
    alert("Scan a patient and confirm identity first.");
    return false;
  }
  return true;
}

function viewProfile() {
  if (!requireVerification()) return;
  window.location.href =
    "patient_profile.html?id=" + encodeURIComponent(selectedPatient.id);
}

function checkIn() {
  if (!requireVerification()) return;

  // Must call an authenticated check-in API in production.
  alert("Identity verified. Connect the backend check-in API to save arrival.");
}

function bookAppointment() {
  if (!requireVerification()) return;
  window.location.href =
    "book_appointment.html?patientId=" +
    encodeURIComponent(selectedPatient.id);
}

function stopScanner() {
  scanning = false;

  if (animationId !== null) {
    cancelAnimationFrame(animationId);
    animationId = null;
  }

  if (cameraStream) {
    cameraStream.getTracks().forEach(track => track.stop());
    cameraStream = null;
  }

  video.pause();
  video.srcObject = null;
  video.style.display = "none";

  document.getElementById("cameraPlaceholder").style.display = "block";
  document.getElementById("scanTarget").hidden = true;

  setStatus("Camera stopped");
}

async function switchCamera() {
  if (!navigator.mediaDevices?.enumerateDevices) return;

  const devices = await navigator.mediaDevices.enumerateDevices();
  const cameras = devices.filter(d => d.kind === "videoinput");

  if (cameras.length < 2) {
    setStatus("Only one camera is available.");
    return;
  }

  const currentIndex = cameras.findIndex(
    d => d.deviceId === cameraSelect.value
  );

  const nextIndex = (currentIndex + 1) % cameras.length;
  cameraSelect.value = cameras[nextIndex].deviceId;

  lastScan = "";
  await startScanner();
}

cameraSelect.addEventListener("change", () => {
  if (scanning) {
    lastScan = "";
    startScanner();
  }
});

window.addEventListener("beforeunload", stopScanner);
